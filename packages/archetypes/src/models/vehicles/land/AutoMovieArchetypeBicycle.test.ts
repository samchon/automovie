import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieModelReader, IAutoMovieResolvedRig, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { BICYCLE_INPUTS } from "../../../executable/cases/internal/BICYCLE_INPUTS";
import { measureArchetypeJoin } from "../../../internal/test/archetypes/measureArchetypeJoin";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBicycle } from "./AutoMovieArchetypeBicycle";

/** A bicycle on its stand whose crank goes once round and on. */
function ride(id: string): IAutoMovieStaging {
  const at = (moment: string) => ({ type: "instant", id: moment }) as const;
  return {
    type: "staging", id: "ride", end: at("end"),
    tolerance: { distance: 0.005, angle: 1, time: 0.001 }, gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    bodies: [{
      id: "bicycle", fixed: true, rig: { type: "reference", target: "model", id },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }],
    statements: [
      { type: "instant", id: "begin", at: { type: "second", second: 0 } },
      { type: "instant", id: "end", at: { type: "second", second: 2 } },
      { type: "base", id: "turns", body: "bicycle", during: { type: "interval", from: at("begin"), to: null }, pace: { type: "keyed" }, keys: [
        { at: at("begin"), values: [{ of: "crank", value: 0 }] }, { at: at("end"), values: [{ of: "crank", value: 400 }] },
      ] },
    ],
  };
}

test("a bicycle is staged without its chain, and a drawn frame has every link of it in its place", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const declared = AutoMovieArchetypeBicycle.create({ ...BICYCLE_INPUTS, stem: 0.105 });
    assert.ok(compiler.add(declared).success);
    const publication = requireArchetypeFixture(compiler.model.compile(declared.id));
    const { motion } = requireArchetypeFixture(compiler.staging.compile({ staging: ride(declared.id) }));
    const rig: IAutoMovieResolvedRig = motion.bodies[0]!.rig;
    assert.deepEqual(rig.links.filter(({ id }) => id.startsWith("chain")), []);
    assert.ok(rig.coordinates.length < 20, `${rig.coordinates.length} coordinates`);

    const chain: readonly string[] = publication.model.parts
      .filter(({ name }) => name?.startsWith("chain-link"))
      .map(({ id }) => id);
    assert.ok(chain.length > 60);
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
    const instance = AutoMovieRenderPreparedModel.prepare({
      id: declared.id, name: null, origin: "generated", body: null, asset: null,
      parts: [...publication.model.parts], materials: [...publication.model.materials],
    }).instantiate();
    const binding = instance.bindBody({ rig, joints: reader.joints });
    const { matchRigs, pickRows, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
    const poser = prepareRigPoser({ rig: rig.rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
    const own = matchRigs(poser.rig, rig);
    // A link needs more than one round of the crank to come back, so 400 degrees are not 40.
    for (const crank of [0, 53, 400]) {
      const posed = poser.pose({ root: null, values: [{ coordinate: { of: "crank" }, value: crank }] });
      binding.write({
        type: "present", frames: pickRows(posed.frames, own.links, 7), values: pickRows(posed.values, own.coordinates, 1),
        velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
      });
      binding.object.updateMatrixWorld(true);
      for (const id of chain) {
        const drawn: THREE.Box3 = new THREE.Box3().setFromObject(instance.model.parts.get(id)!, true);
        for (const axis of ["x", "y", "z"] as const) {
          const { min, max } = requireArchetypeFixture(reader.read({
            type: "extent", parts: [id], along: { x: 0, y: 0, z: 0, [axis]: 1 }, state: { crank: [crank] },
          }));
          assert.ok(Math.abs(drawn.min[axis] - min) < 1e-5 && Math.abs(drawn.max[axis] - max) < 1e-5, `${id} at ${crank} along ${axis}`);
        }
      }
    }
  } finally {
    compiler.close();
  }
});

test.each([
  { wide: 0.1, nose: 0.25, thick: 0.025, saddleLength: 0.22, saddleWidth: 0.11 },
  { wide: 0.8, nose: 0.7, thick: 0.05, saddleLength: 0.32, saddleWidth: 0.2 },
])("saddle holds its stated width then tapers without reversing after $wide", ({ wide, nose, thick, saddleLength, saddleWidth }) => {
  const input = { ...BICYCLE_INPUTS, saddleWidth, saddleLength, stem: 0.105, build: { saddle: { wide, nose, thick } } };
  const options = { tables: ["pose", "solids"] } as const;
  const model = (detail: "low" | "high") => prepareArchetype(AutoMovieArchetypeBicycle.create({ ...input, detail }, 7), options);
  const high = model("high");
  const low = model("low");
  const state = { steering: [35], crank: [270] };
  assert.deepEqual(high.reader.read({ type: "solids", state }), low.reader.read({ type: "solids", state }));
  assert.deepEqual(high.site("seat", state), low.site("seat", {}));
  const shape = high.model.parts.find(({ id }) => id === "saddle")!.geometry;
  assert.ok(shape.type === "mesh");
  const { positions } = shape.mesh;
  const sections = new Map<number, number>();
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i + 2]!;
    sections.set(z, Math.max(sections.get(z) ?? 0, 2 * Math.abs(positions[i]!)));
  }
  let previous = saddleWidth;
  let full = 0;
  let tapered = 0;
  for (const [z, width] of [...sections].sort(([a], [b]) => a - b)) {
    const label = JSON.stringify({ z, width, previous, saddleWidth, wide });
    if (z <= (wide - 0.5) * saddleLength) {
      assert.ok(Math.abs(width - saddleWidth) <= 1e-12, label);
      ++full;
    } else ++tapered;
    assert.ok(width <= previous + 1e-12 && width >= saddleWidth * nose - 1e-12, label);
    previous = width;
  }
  assert.ok(full > 0 && tapered > 1);
  assert.ok(Math.abs(previous - saddleWidth * nose) <= 1e-12);
});

test("the seat post meets the underside through both steering locks with no undeclared insertion", () => {
  const missed: string[] = [];
  for (const [saddleWidth, saddleLength, seed, build] of [
    [0.12, 0.26, 5, undefined],
    [0.16, 0.29, 17, undefined],
    [0.18, 0.24, 23, { saddle: { thick: 0.04, wide: 0.48, nose: 0.9 } }],
  ] as const) {
    const input = { ...BICYCLE_INPUTS, saddleWidth, saddleLength, stem: 0.105, ...(build && { build }) };
    for (const detail of ["low", "high"] as const) {
      const model = prepareArchetype(AutoMovieArchetypeBicycle.create({ ...input, detail }, seed), {
        tables: ["pose", "mesh"],
      });
      const contact = measureArchetypeJoin(model.publication);
      const states: readonly IAutoMovieModelReader.IState[] =
        [{}, { steering: [-70], crank: [90] }, { steering: [70], crank: [180] }];
      for (const state of states) {
        const [pose, seat, post] = model.reader.batch([
          { type: "pose", state },
          { type: "mesh", part: "saddle", state },
          { type: "mesh", part: "seat-post", state },
        ]);
        const placed = requireArchetypeFixture(pose);
        const join = contact(placed, "seat-post", "saddle");
        const topOfPost = Math.max(...Array.from(requireArchetypeFixture(post).mesh.positions).filter((_, i) => i % 3 === 1));
        const points = Array.from(requireArchetypeFixture(seat).mesh.positions);
        const heights = points.filter((_, i) => i % 3 === 1);
        const under = Math.min(...heights);
        const front = Math.max(...points.filter((_, i) => i % 3 === 2));
        const origin = placed.affordances.find(({ id }) => id === "seat")!.frame.translation;
        assert.ok(Math.abs(origin.y - Math.max(...heights)) <= 1e-12);
        assert.ok(Math.abs(origin.z - front) <= 1e-12);
        const depth = topOfPost - under;
        if (join.gap > 1e-12 || Math.abs(depth) > 1e-12 || join.inside || join.otherInside)
          missed.push(JSON.stringify({ saddleWidth, state, detail, depth, join }));
      }
    }
  }
  assert.deepEqual(missed, []);
});

test.each([
  { wide: 0, nose: 0.35 },
  { wide: 1, nose: 1 },
])("keeps the saddle when a constant or tapering region has zero length at $wide", ({ wide, nose }) => {
  const saddle = { ...AutoMovieArchetypeBicycle.BUILD.saddle, wide, nose };
  const input = { ...BICYCLE_INPUTS, stem: 0.105, build: { saddle } };
  const compiler = new AutoMovieCompiler();
  try {
    const missed: string[] = [];
    for (const detail of ["low", "high"] as const) {
      const declaration = AutoMovieArchetypeBicycle.create({ ...input, detail }, 7);
      const result = compiler.model.compile(declaration);
      const errors = result.success ? [] : result.errors;
      const geometry = result.value?.model.parts.find(({ id }) => id === "saddle")?.geometry;
      if (!geometry || errors.length || (detail === "high" && geometry.type !== "mesh"))
        missed.push(JSON.stringify({ detail, errors, kind: geometry?.type }));
    }
    const control = AutoMovieArchetypeBicycle.create({ ...BICYCLE_INPUTS, stem: 0.105, detail: "high" }, 7);
    assert.ok(compiler.model.compile(control).success);
    assert.deepEqual(missed, []);
  } finally {
    compiler.close();
  }
});

for (const [saddleWidth, saddleLength, seed, saddle] of [
  [0.12, 0.26, 5, undefined],
  [0.16, 0.29, 17, undefined],
  [0.18, 0.24, 23, { thick: 0.04, wide: 0.48, nose: 0.9 }],
] as const)
  test(`saddle spans the post through steering lock and crank travel (${saddleWidth})`, () => {
    const params = { ...BICYCLE_INPUTS, saddleWidth, saddleLength, stem: 0.105, ...(saddle && { build: { saddle } }) } as const;
    const low = AutoMovieArchetypeBicycle.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeBicycle.create(params, seed));
    const high = AutoMovieArchetypeBicycle.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ steering: [-70], crank: [90] }, { steering: [70], crank: [180] }]);
    const { dimensions, parts, friction, kineticFriction } = prepareArchetype(high).model;
    assert.equal(friction, null);
    assert.equal(kineticFriction, null);
    const geometry = parts.find(({ id }) => id === "saddle")!.geometry;
    assert.ok(geometry.type === "mesh");
    const span = (axis: number): number => {
      const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === axis);
      return Math.max(...values) - Math.min(...values);
    };
    const width = span(0);
    const length = span(2);
    const { thick, wide, nose } = saddle ?? AutoMovieArchetypeBicycle.BUILD.saddle;
    const section = (z: number): number => {
      const p = geometry.mesh.positions;
      const xs = Array.from(p).filter((_, i) => i % 3 === 0 && Math.abs(p[i + 2]! - z) <= 1e-12);
      assert.ok(xs.length > 0, `No saddle section at ${z}`);
      return Math.max(...xs) - Math.min(...xs);
    };
    const rear = section(-0.5 * saddleLength);
    const shoulder = section((wide - 0.5) * saddleLength);
    const tip = section(0.5 * saddleLength);
    const measured = JSON.stringify({ width, length, rear, shoulder, tip });
    assert.ok(Math.abs(width - dimensions.saddleWidth!) <= 1e-12, measured);
    assert.ok(Math.abs(length - dimensions.saddleLength!) <= 1e-12, measured);
    assert.ok(Math.abs(span(1) - thick) <= 1e-12, measured);
    assert.ok(Math.abs(rear - saddleWidth) <= 1e-12, measured);
    assert.ok(Math.abs(shoulder - saddleWidth) <= 1e-12, measured);
    assert.ok(Math.abs(tip - saddleWidth * nose) <= 1e-12, measured);
  });
