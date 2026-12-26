import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { BICYCLE_INPUTS } from "../../../executable/cases/internal/BICYCLE_INPUTS";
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

for (const [saddleWidth, saddleLength, seed] of [
  [0.12, 0.26, 5],
  [0.16, 0.29, 17],
] as const)
  test(`saddle spans the post through steering lock and crank travel (${saddleWidth})`, () => {
    const params = { ...BICYCLE_INPUTS, saddleWidth, saddleLength, stem: 0.105 } as const;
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
    assert.ok(Math.abs(span(0) - dimensions.saddleWidth!) <= 1e-12);
    assert.ok(Math.abs(span(2) - dimensions.saddleLength!) <= 1e-12);
  });
