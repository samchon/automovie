import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRequest, IAutoMovieDressing, IAutoMovieGarmentCut, IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric, IAutoMovieGarmentStretchFit, IAutoMovieGarmentTopology, IAutoMovieModel, IAutoMovieModelProducts,
  IAutoMovieStagedSample, IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { registerPasses } from "../staging-compilation/registerPasses";
import { registerStaging } from "../staging-compilation/registerStaging";
import { createAdult } from "../test/createAdult";
import { sequence } from "../test/sequence";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import type { IMadeRig } from "./IMadeRig";

const dressingRig = AutoMovieKinematicsRigMaking.dressing;

const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0.03, friction: 0,
};

/** A tube 0.2 m high, sewn from two panels 0.3 m wide whose warp runs upright. */
const garment: IAutoMovieGarmentDeclaration = {
  type: "garment", id: "tube", name: "tube", density: fabric.density, spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 3 },
    placement: { translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 }, turn: { y: id === "front" ? 0 : 180 } },
    runs: [
      { id: "waist", from: { x: 0.15, y: 0 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: -0.15, y: 0 }, allowance: 0 },
      { id: "hem", from: { x: -0.15, y: -0.2 }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: 0.15, y: -0.2 }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
  holds: [{ opening: "waist", level: -0.25 }],
  sites: [
    { type: "socket", id: "mouth", depth: 0.1, at: { type: "opening", opening: "hem" } },
    { type: "ledge", id: "edge", at: { type: "run", piece: "front", run: "hem", from: 0.4, to: 0.6 } },
  ],
};

/** The faces of an upright prism of twelve sides. */
function post(): Pick<IAutoMovieModelProducts.IPolygonModule, "indices" | "positions"> {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0.7, 1.2])
    for (let side: number = 0; side < 12; ++side)
      positions.push(0.06 * Math.cos((Math.PI * side) / 6), y, -0.06 * Math.sin((Math.PI * side) / 6));
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  for (let side: number = 0; side < 12; ++side) {
    const next: number = (side + 1) % 12;
    indices.push(side, next, next + 12, side, next + 12, side + 12, 24, next, side, 25, side + 12, next + 12);
  }
  return { positions, indices };
}

/** Bound the largest singular value of each material-to-draw map, including diagonal directions. */
function checkStretch(topology: IAutoMovieGarmentTopology, draw: Float32Array, extension: number): void {
  const { indices, flat } = topology;
  assert.ok(indices.length > 0);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    const x = flat[b]!.x - flat[a]!.x;
    const y = flat[b]!.y - flat[a]!.y;
    const u = flat[c]!.x - flat[a]!.x;
    const v = flat[c]!.y - flat[a]!.y;
    const det = x * v - y * u;
    assert.ok(det > 0);
    let xx = 0;
    let xy = 0;
    let yy = 0;
    for (let axis = 0; axis < 3; ++axis) {
      const p = draw[3 * b + axis]! - draw[3 * a + axis]!;
      const q = draw[3 * c + axis]! - draw[3 * a + axis]!;
      const dx = (p * v - q * y) / det;
      const dy = (q * x - p * u) / det;
      xx += dx * dx;
      xy += dx * dy;
      yy += dy * dy;
    }
    const spread = Math.hypot(xx - yy, 2 * xy);
    assert.ok(xx + yy > spread, `Collapsed face ${i / 3}`);
    const stretch = Math.sqrt((xx + yy + spread) / 2);
    assert.ok(stretch <= 1 + extension, `Stretch ${stretch} at face ${i / 3}`);
  }
}

const dressing: IAutoMovieDressing = {
  type: "dressing", id: "stand", wearer: { type: "surface", ...post(), joints: {} },
  layers: [{ id: "tube", garment, at: { x: 0, y: 1.25, z: 0 }, fabric, clearance: 0.002, stretch: 0.05 }],
};

test("one neutral wearer request constructs its surface once and never places the declared garment", () => {
  const work: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }, complete) {
      if (type !== "service" && type !== "execute") return;
      if (!["human.skinSurface", "human.skinWearer", "human.layers"].includes(name)) return;
      work.push(name);
      complete?.(() => work.push(`done ${name}`));
    },
  });
  const wearer = createAdult("wearer");
  const declared: IAutoMovieDressing = {
    ...dressing, wearer: { type: "reference", target: "human", id: wearer.id },
  };
  assert.ok(compiler.replace([wearer, declared]).success);
  const result = compiler.model.product({ type: "reference", target: "dressing", id: declared.id }, { type: "wearer" });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.ok(result.value.positions.length > 0 && result.value.indices.length > 0);
  assert.deepEqual(work, ["human.skinSurface", "done human.skinSurface", "human.skinWearer", "done human.skinWearer"]);
});

describe("The rig of a dressing", (): void => {
  let layer: IAutoMovieModelProducts.ILayer;
  beforeAll((): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const layers = compiler.model.product(dressing, { type: "layers" });
      if (!layers.success) assert.fail(JSON.stringify(layers.errors));
      layer = layers.value[0]!;
    } finally {
      compiler.close();
    }
  });

  function rigOf(...layers: readonly IAutoMovieModelProducts.ILayer[]): IMadeRig {
    const result = dressingRig("stand", layers);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }

  test("one fitted projection preserves the cut, scene, contact and stretch on both sewn panels", () => {
    const declared = { ...dressing.layers[0]!, color: "#43698a" };
    const source: IAutoMovieDressing = { ...dressing, layers: [declared] };
    let placements = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "human.layers") ++placements;
      },
    });
    const joined = compiler.model.product(source, { type: "fittedLayers" });
    if (!joined.success) assert.fail(JSON.stringify(joined.errors));
    assert.equal(placements, 1);
    using other = new AutoMovieCompiler();
    const layers = other.model.product(source, { type: "layers" });
    const scene = other.model.product(source, { type: "scene" });
    const fit = other.model.product(source, { type: "fit" });
    assert.ok(layers.success && scene.success && fit.success);
    assert.deepEqual(joined.value.layers, layers.value);
    assert.deepEqual(joined.value.scene, scene.value);
    assert.deepEqual(joined.value.fit.layers, fit.value.layers);
    const topology = layers.value[0]!.cut.topology!;
    assert.deepEqual(new Set(topology.panels), new Set(["front", "back"]));
    const positions = post().positions;
    let first: Float32Array | undefined;
    for (const offset of [0, 0.03125, 0]) {
      const moved = Float64Array.from(positions, (value, k) => k % 3 === 0 ? value + offset : value);
      const buffer = new Float32Array(topology.particles.length * 3);
      const control = new Float32Array(buffer.length);
      const report = joined.value.fit.update(moved, [buffer], true);
      assert.deepEqual(report, fit.value.update(moved, [control], true));
      assert.deepEqual(buffer, control);
      assert.ok(report.success, JSON.stringify(report));
      assert.equal(report.contacts?.length, 1);
      const contact = report.contacts![0]!;
      assert.deepEqual([contact.inner, contact.outer], [null, declared.id]);
      assert.ok(contact.gap >= declared.clearance - declared.fabric.thickness / 2, JSON.stringify(contact));
      checkStretch(topology, buffer, declared.stretch);
      if (!first) first = buffer;
      else if (offset === 0) assert.deepEqual(buffer, first);
      else assert.notDeepEqual(buffer, first);
    }
  });

  test("is the sewn cloth of each layer with its mass, in the place in which it was fitted", (): void => {
    const [sheet] = rigOf(layer).loose!;
    assert.ok(sheet?.type === "sheet");
    assert.equal(sheet.flat!.length, 2 * sheet.triangles.length);
    let area: number = 0;
    for (let first: number = 0; first < sheet.triangles.length; first += 3) {
      const [ax, ay, bx, by, cx, cy] = [...sheet.flat!.slice(2 * first, 2 * first + 6)] as [number, number, number, number, number, number];
      area += Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
      // The warp runs along the height of each flat panel.
      assert.deepEqual([...sheet.thread!.slice(first, first + 3)], [0, 1, 0]);
    }
    // 0.2 kg for each square metre of two panels of 0.3 m by 0.2 m.
    assert.ok(nclose(area * sheet.density, 0.2 * 2 * 0.3 * 0.2, 0.00002));
    assert.deepEqual([sheet.fixed, sheet.stretch, sheet.across, sheet.shear, sheet.bend, sheet.retardation], [[], 800, 400, 50, 0.0001, 0.03]);
    const heights = Array.from({ length: sheet.rest.length / 3 }, (_, point) => sheet.rest[3 * point + 1]!);
    assert.ok(nclose(Math.max(...heights), 1, 0.005) && nclose(Math.min(...heights), 0.8, 0.005));
  });

  function postScene(): IAutoMovieModel {
    return {
      id: "stand", name: "stand", origin: "generated", materials: [], asset: null, body: null,
      rig: {
        rig: { type: "rig", id: "post", links: [{ id: "root", mass: null, solids: [] }] },
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      parts: [{
        id: "body", name: "post", attachedBone: null, transform: null, material: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2],
            skin: { influences: 1, joints: ["root"], boneIndices: [0, 0, 0], weights: [1, 1, 1] },
          },
        },
      }],
    };
  }

  test("a missing draw colour reaches the fitting once and follows repair and undo", () => {
    const session = createSession({}, productionServices);
    try {
      const bind = registerPasses(AutoMovieCompilerRecording.create({ registry: session.database }));
      const request = session.open("");
      const key = { type: "reference", target: "dressing", id: dressing.id } as const;
      for (const color of [undefined, "#43698a", undefined]) {
        const declared = color ? { ...dressing, layers: [{ ...dressing.layers[0]!, color }] } : dressing;
        assert.ok(session.database.submit("", [declared]).success);
        const result = request.run({}, (context) => ({
          success: true, value: bind(context).fitLayer!(key, "tube"),
        }));
        assert.ok(result.success);
        const fit = result.value;
        assert.ok(!fit.success && fit.value === null);
        if (color) {
          // The fixed stand is a valid surface, but has no motion rig.
          assert.deepEqual(fit.errors.map(({ reason }) => reason), ["The dressing has no rigged wearer."]);
        } else {
          assert.deepEqual(fit.errors.map(({ producer, segments }) => [producer, segments]), [
            ["human.fit", ["layers", 0, "color"]],
          ]);
        }
      }
    } finally {
      session.database.close();
    }
  });

  test("fitted sheet reads preserve scope, posed findings and the sewn surface order", () => {
    const scene = postScene();
    const pose = AutoMovieGeometrySkinKeys.prepareModel(scene).poser!.rest;
    const positions = Float64Array.from(layer.surface.mesh.positions);
    const reads: string[] = [];
    const projections: string[] = [];
    const bytes = positions.length * Float32Array.BYTES_PER_ELEMENT;
    // This scene has a single root, a bare triangle and no posed layer mesh.
    // Geometry reads the neutral binary64 panel. Compiler owns the binary32 output.
    const skinBytes = 9 * Float64Array.BYTES_PER_ELEMENT;
    const allocated = bytes + skinBytes;
    const traversed = bytes + positions.byteLength + 7 * Float64Array.BYTES_PER_ELEMENT + skinBytes;
    const first = AutoMovieCompiler.createJobTrial({ traversed: 4 * bytes });
    const next = AutoMovieCompiler.createJobTrial({ traversed: bytes - 1 });
    let selected = first;
    const db = createDatabase();
    try {
      const bind = registerPasses(AutoMovieCompilerRecording.create({ registry: db }), () => selected);
      const run = db.bind("", []);
      run.setOwner({
        model: {
          product(key: { scope: readonly { id: string }[] }, { type }: { type: string }) {
            assert.equal(type, "fittedLayers");
            const owner = key.scope[0]!.id;
            projections.push(owner);
            const fit: IAutoMovieGarmentStretchFit = {
              wearer: owner === "static" ? undefined : { skin: "body", obstacles: [] },
              layers: [{
                name: layer.id, positions, indices: Array.from(layer.surface.mesh.indices!),
                color: { r: 1, g: 1, b: 1, a: 1, hex: null },
              }],
              update(skin, rows, contacts, obstacles, work) {
                assert.equal(work, selected);
                assert.equal(obstacles?.size, 0);
                assert.equal(contacts, true);
                assert.equal(skin.length, 9);
                assert.equal(selected.usage().live, allocated);
                reads.push(owner);
                if (owner === "throws") throw new Error("pose failed");
                if (owner === "broken")
                  return { success: false, findings: ["lost anchor"], warnings: ["fold"], regions: [] };
                rows[0]!.set(positions);
                rows[0]![0] = Number(owner);
                return { success: true, warnings: ["sewn"], regions: [] };
              },
            };
            return { success: true, value: { layers: [layer], scene, fit } };
          },
        },
      } as unknown as IAutoMovieCompilerRequest);
      const result = run({}, (context) => {
        const passes = bind(context);
        const select = (id: string, name = layer.id) => passes.fitLayer!({
          type: "reference", target: "dressing", id: "stand", scope: [{ type: "scene", id }],
        }, name);
        assert.equal(select("static").value, null);
        assert.equal(select("1", "missing").value, null);
        for (const owner of ["1", "2", "broken", "1"]) {
          const fit = select(owner);
          assert.ok(fit.success);
          assert.deepEqual(fit.value.layer.cut.topology!.particles, layer.cut.topology!.particles);
          assert.ok(fit.value.release);
          try {
            const posed = fit.value.read(pose);
            assert.equal(selected.usage().live, bytes);
            if (owner === "broken") {
              assert.ok(!posed.success && posed.value === null);
              assert.deepEqual(posed.errors.map(({ reason }) => reason), ["lost anchor"]);
              assert.deepEqual(posed.warnings?.map(({ reason }) => reason), ["fold"]);
            } else {
              assert.ok(posed.success);
              const expected = Float32Array.from(positions);
              expected[0] = Number(owner);
              assert.deepEqual(posed.value, expected);
              assert.deepEqual(posed.warnings?.map(({ reason }) => reason), ["sewn"]);
            }
          } finally {
            fit.value.release();
          }
          assert.equal(selected.usage().live, 0);
        }
        return { success: true, value: reads };
      });
      assert.ok(result.success);
      const before = first.usage();
      assert.deepEqual([before.live, before.peak.live, before.allocated, before.spent.traversed, before.exceeded],
        [0, allocated, 4 * allocated, 4 * traversed, "traversed"]);
      assert.equal(before.spent.operations, 4 * (positions.length + 7 + 9));
      assert.deepEqual(reads, ["1", "2", "broken", "1"]);
      selected = next;
      const again = run({}, (context) => {
        const passes = bind(context);
        const readLayer = (id: string) => {
          const prepared = passes.fitLayer!({
            type: "reference", target: "dressing", id: "stand", scope: [{ type: "scene", id }],
          }, layer.id);
          assert.ok(prepared.success);
          try {
            return prepared.value.read(pose);
          } finally {
            assert.equal(selected.usage().live, bytes);
            prepared.value.release?.();
          }
        };
        const returned = readLayer("1");
        assert.ok(returned.success);
        const expected = Float32Array.from(positions);
        expected[0] = 1;
        assert.deepEqual(returned.value, expected);
        assert.deepEqual(returned.warnings?.map(({ reason }) => reason), ["sewn"]);
        assert.throws(() => readLayer("throws"), /pose failed/u);
        return { success: true, value: reads };
      });
      assert.ok(again.success);
      assert.deepEqual(first.usage(), before);
      const after = next.usage();
      assert.deepEqual([after.live, after.peak.live, after.allocated, after.spent.traversed, after.exceeded],
        [0, allocated, 2 * allocated, 2 * traversed, "traversed"]);
      assert.equal(after.spent.operations, 2 * (positions.length + 7 + 9));
      assert.deepEqual(reads, ["1", "2", "broken", "1", "1", "throws"]);
      assert.deepEqual(projections, ["static", "1", "2", "broken", "throws"]);
    } finally {
      db.close();
    }
  });

  test("a failed pose leaves one placement with its fitting until the last owner retires", () => {
    const post = postScene();
    const mesh = layer.surface.mesh;
    const positions = Float64Array.from(mesh.positions);
    const count = positions.length / 3;
    const scene: IAutoMovieModel = {
      ...post,
      parts: [...post.parts, {
        ...post.parts[0]!, id: `layer.${layer.id}`,
        geometry: {
          type: "mesh",
          mesh: {
            ...mesh,
            skin: { influences: 1, joints: ["root"], boneIndices: Array(count).fill(0), weights: Array(count).fill(1) },
          },
        },
      }],
    };
    const pose = AutoMovieGeometrySkinKeys.prepareModel(scene).poser!.rest;
    const cold = AutoMovieCompiler.createJobTrial();
    const warm = AutoMovieCompiler.createJobTrial();
    let selected = cold;
    const db = createDatabase({ trial: () => selected });
    let builds = 0;
    try {
      const bind = registerPasses(AutoMovieCompilerRecording.create({ registry: db }), () => selected);
      const run = db.bind("", []);
      const fit: IAutoMovieGarmentStretchFit = {
        wearer: { skin: "body", obstacles: [] },
        layers: [{
          name: layer.id, positions, indices: Array.from(mesh.indices!),
          color: { r: 1, g: 1, b: 1, a: 1, hex: null },
        }],
        update() {
          if (selected === cold) throw new Error("failed pose");
          return { success: true, regions: [] };
        },
      };
      run.setOwner({
        model: {
          product() {
            ++builds;
            return { success: true, value: { layers: [layer], scene, fit } };
          },
        },
      } as unknown as IAutoMovieCompilerRequest);
      const draw = () => run({}, (context) => {
        const result = bind(context).fitLayer!({ type: "reference", target: "dressing", id: "stand" }, layer.id);
        assert.ok(result.success);
        const before = selected.usage().allocated;
        try {
          const posed = result.value.read(pose);
          assert.ok(posed.success);
          assert.deepEqual(posed.value, Float32Array.from(positions));
        } finally {
          result.value.release?.();
          const written = positions.length * Float32Array.BYTES_PER_ELEMENT + 9 * Float64Array.BYTES_PER_ELEMENT;
          assert.equal(selected.usage().allocated - before, written + (selected === cold ? positions.byteLength : 0));
        }
        return { success: true, value: true };
      });
      assert.throws(draw, /failed pose/u);
      assert.equal(cold.usage().live, 0);
      assert.equal(cold.usage().peak.retained, db.memory().retained + positions.byteLength);
      selected = warm;
      assert.ok(draw().success);
      assert.ok(draw().success);
      assert.equal(builds, 1);
      assert.equal(warm.usage().live, 0);
      assert.equal(warm.usage().peak.retained, db.memory().retained + positions.byteLength);
    } finally {
      db.close();
    }
    const after = warm.usage().peak.live + 1;
    const release = warm.reserve(after);
    assert.equal(warm.usage().peak.live, after);
    release();
  });

  test("a bounded fitting observer refuses inner pose work on cold and warm reads", () => {
    const post = postScene();
    const mesh = layer.surface.mesh;
    const positions = Float64Array.from(mesh.positions);
    const count = positions.length / 3;
    const scene: IAutoMovieModel = {
      ...post,
      parts: [...post.parts, {
        ...post.parts[0]!, id: `layer.${layer.id}`,
        geometry: {
          type: "mesh",
          mesh: {
            ...mesh,
            skin: { influences: 1, joints: ["root"], boneIndices: Array(count).fill(0), weights: Array(count).fill(1) },
          },
        },
      }],
    };
    const pose = AutoMovieGeometrySkinKeys.prepareModel(scene).poser!.rest;
    const coordinates = positions.length;
    const values = 7 * AutoMovieGeometrySkinKeys.prepareModel(scene).poser!.rig.links.length;
    for (const warm of [false, true]) {
      let selected: ReturnType<typeof AutoMovieCompiler.createJobTrial> | undefined;
      const trial = AutoMovieCompiler.createJobTrial({ operations: coordinates + values - 1 }, "bounded");
      const dbTrial = AutoMovieCompiler.createJobTrial();
      const db = createDatabase({ trial: () => dbTrial });
      try {
        const bind = registerPasses(AutoMovieCompilerRecording.create({ registry: db }), () => selected);
        const run = db.bind("", []);
        const fit: IAutoMovieGarmentStretchFit = {
          wearer: { skin: "body", obstacles: [] },
          layers: [{
            name: layer.id, positions, indices: Array.from(mesh.indices!),
            color: { r: 1, g: 1, b: 1, a: 1, hex: null },
          }],
          update: () => ({ success: true, regions: [] }),
        };
        run.setOwner({
          model: { product: () => ({ success: true, value: { layers: [layer], scene, fit } }) },
        } as unknown as IAutoMovieCompilerRequest);
        const draw = (): Float32Array => {
          const answer = run({}, (context) => {
            const result = bind(context).fitLayer!({ type: "reference", target: "dressing", id: "stand" }, layer.id);
            assert.ok(result.success);
            try {
              const posed = result.value.read(pose);
              assert.ok(posed.success);
              return { success: true as const, value: posed.value };
            } finally {
              result.value.release?.();
            }
          });
          assert.ok(answer.success);
          return answer.value;
        };
        const plain = Float32Array.from(positions);
        if (warm) {
          const plainTrial = AutoMovieCompiler.createJobTrial();
          selected = plainTrial;
          assert.deepEqual(draw(), plain);
          assert.ok(dbTrial.usage().peak.retained >= db.memory().retained + positions.byteLength);
        }
        selected = trial;
        assert.throws(draw, (error: unknown) =>
          error instanceof Error && error.name === "TrialExhausted" &&
          error.message === "The compiler trial stopped at operations. Unresolved work includes fitting a layer.");
        assert.equal(trial.usage().exceeded, "operations");
        assert.ok(trial.usage().spent.operations >= coordinates);
        assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
        selected = undefined;
        assert.deepEqual(draw(), plain);
      } finally {
        db.close();
      }
    }
  });

  test("a fit-only edit moves one sewn sheet through closure, release and undo", () => {
    const scene = postScene();
    const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
    const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const indices = [0, 1, 2];
    const panel: IAutoMovieModelProducts.ILayer = {
      ...layer,
      cut: {
        ...layer.cut, seams: [], closures: [], holds: [], sites: [],
        topology: { flat, indices, panels: ["front", "front", "front"], particles: indices,
          masses: [1 / 30, 1 / 30, 1 / 30], seams: [], rims: [] },
      },
      surface: { ...layer.surface, mesh: { positions, indices, normals: null, uvs: null, skin: null } },
    };
    const rig = rigOf(panel);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "release", end: atMoment("end"), gravity: { x: 0, y: 0, z: 0 },
      statements: [momentAt("on", 0.02), momentAt("off", 0.1), momentAt("end", 0.12)],
      bodies: [
        {
          ...placeBody("sheet", rig, {}, true),
          rig: { type: "reference", target: "dressing", id: "stand" },
          fittings: [{ part: panel.id, layer: panel.id, carrier: "support",
            during: spanOf(atMoment("on"), atMoment("off")), closes: 0.04 }],
        },
        placeBody("support", scene.rig!.rig, {}, true),
      ],
    };
    const trial = AutoMovieCompiler.createJobTrial();
    const db = createDatabase({ trial: () => trial });
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      const passes = registerPasses(records, () => db.store.activeTrial);
      const service = registerStaging({ records, rig: () => ({ success: true, value: rig }) }, passes);
      const run = db.bind("", []);
      let fits = 0;
      run.setOwner({ model: {
        product(_key: unknown, { type }: { type: string }) {
          assert.equal(type, "fittedLayers");
          const offset = run({}, (context) => ({
            success: true, value: Number(context.member("sequence", "target")!.field("name")!.value),
          }));
          assert.ok(offset.success);
          const fit: IAutoMovieGarmentStretchFit = {
            wearer: { skin: "body", obstacles: [] },
            layers: [{ name: panel.id, positions: Float64Array.from(positions), indices,
              color: { r: 1, g: 1, b: 1, a: 1, hex: null } }],
            update(_skin, rows) {
              ++fits;
              rows[0]!.set(positions);
              for (let k = 2; k < positions.length; k += 3) rows[0]![k] = offset.value;
              return { success: true, regions: [] };
            },
          };
          return { success: true, value: { layers: [panel], scene, fit } };
        },
      } } as unknown as IAutoMovieCompilerRequest);
      const ask = () => run({}, (context) => service.motion(context, { staging }));
      for (const offset of [0.01, -0.02, 0.01]) {
        assert.ok(db.submit("", [sequence("target", String(offset))]).success);
        const answer = ask();
        if (!answer.success) assert.fail(JSON.stringify(answer.errors));
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: answer.value });
        assert.ok(player.success);
        const before = fits;
        assert.ok(before > 0);
        assert.deepEqual(ask(), answer);
        let incoming: Float32Array | undefined;
        for (const second of [0.12, 0.02, 0.1, 0.08, 0]) {
          for (const side of ["left", "right"] as const) {
            const body: IAutoMovieStagedSample["bodies"][number] | undefined =
              player.value.read({ second, side, rates: true }).bodies[0];
            assert.ok(body?.type === "present");
            assert.equal(body.loose.length, 1);
            const points: Float32Array = body.loose[0]!;
            assert.equal(points.length, 9);
            for (let k = 0; k < points.length; ++k) {
              const expected: number = k % 3 === 2 && second > 0.02 ? offset : positions[k]!;
              assert.ok(nclose(points[k]!, expected, staging.tolerance.distance),
                JSON.stringify({ second, side, offset, k, points }));
            }
            if (second === 0.1) {
              const speeds: Float32Array | undefined = body.looseSpeeds?.[0];
              assert.ok(speeds && speeds.length === points.length);
              if (side === "left") incoming = speeds.slice();
              else assert.deepEqual(speeds, incoming);
            }
          }
        }
        assert.equal(fits, before);
        assert.equal(trial.usage().live, 0);
      }
      assert.ok(trial.usage().spent.traversed >= positions.length * Float64Array.BYTES_PER_ELEMENT);
    } finally {
      db.close();
    }
  });

  test("has the named places of the garment on the points that carry them", (): void => {
    const rig = rigOf(layer);
    const [sheet] = rig.loose!;
    assert.ok(sheet?.type === "sheet");
    assert.deepEqual(rig.sites!.map((site) => site.id), ["tube/mouth", "tube/edge"]);
    for (const { on } of rig.sites!) {
      assert.ok(on.type === "loose" && on.id === "tube");
      assert.ok(nclose(on.points.reduce((sum, { weight }) => sum + weight, 0), 1, 0.001));
      const height: number = on.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + 1]!, 0);
      assert.ok(nclose(height, 0.8, 0.005));
    }
    // Something that goes in at the lower opening comes from below, and the edge ends the cloth downwards.
    const mouth = rig.sites![0]!.on;
    assert.ok(mouth.type === "loose");
    const middle = [0, 2].map((axis) => mouth.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + axis]!, 0));
    assert.ok(Math.hypot(...middle) < 0.01);
    const edge = rig.sites![1]!.on;
    assert.ok(edge.type === "loose");
    assert.ok(AutoMovieGeometryQuaternion.rotateVector(edge.rotation!, { x: 0, y: 1, z: 0 }).y < -0.9);
  });

  test("carries a solid on the points of its site and lets a hand take it there", (): void => {
    const solid = { id: "stud", site: "edge", mass: 0.002, radius: 0.003, line: [{ x: -0.004, y: 0, z: 0.003 }, { x: 0.004, y: 0, z: 0.003 }] } as const;
    const form: IAutoMovieGarmentCut.ISolidForm = {
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.003 } },
      transform: { translation: { x: 0, y: 0, z: 0.003 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    };
    const rig = rigOf({ ...layer, cut: { ...layer.cut, solids: [{ ...solid, forms: [form, form] }] } });
    const [sheet] = rig.loose!;
    assert.ok(sheet?.type === "sheet");
    const [mouth, edge] = rig.sites!;
    assert.ok(edge!.on.type === "loose");
    const { points } = edge!.on;
    // The whole mass lies on its first form.
    assert.deepEqual(sheet.carries, [
      { part: "layer.tube/stud", points, mass: 0.002, reach: 0.003 },
      { part: "layer.tube/stud.1", points, reach: 0.003 },
    ]);
    assert.deepEqual(sheet.parts, ["layer.tube"]);
    assert.deepEqual(edge!.surface, { type: "line", points: solid.line, closed: false, radius: 0.003 });
    assert.deepEqual(mouth!.surface, { type: "point" });
    assert.equal(rigOf(layer).loose!.every((part) => !("carries" in part)), true);
  });

  test("moves a site and its solid to the last shut stop when closures are fastened", (): void => {
    const topology = layer.cut.topology!;
    const baseSite = topology.sites!.find((site) => site.id === "edge")!;
    assert.ok(baseSite.type === "face");
    // Pick a triangle near the waist (y = 0 in flat panel) as the closed stop.
    const topFace: number = Array.from({ length: topology.indices.length / 3 }, (_, f) => 3 * f)
      .find((f) => topology.panels[topology.indices[f]!] === "front" && topology.flat[topology.indices[f]!]!.y > -0.05)!;
    const stopParticles = [0, 1, 2].map((k) => topology.particles[topology.indices[topFace + k]!]!) as [number, number, number];
    const solid = { id: "slider", site: "edge", mass: 0.004, radius: 0.003, line: [{ x: 0, y: 0, z: 0 }, { x: 0.01, y: 0, z: 0 }] } as const;
    const form: IAutoMovieGarmentCut.ISolidForm = {
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.003 } },
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    };
    const withStops: IAutoMovieModelProducts.ILayer = {
      ...layer,
      cut: {
        ...layer.cut,
        solids: [{ ...solid, forms: [form] }],
        topology: {
          ...topology,
          sites: topology.sites!.map((site) =>
            site.id === "edge" && site.type === "face"
              ? { ...site, stops: [{ closure: "zip.top", particles: stopParticles, weights: [1 / 3, 1 / 3, 1 / 3], along: baseSite.along }] }
              : site,
          ),
        },
      },
    };
    const heightOf = (rig: IMadeRig): number => {
      const [sheet] = rig.loose!;
      assert.ok(sheet?.type === "sheet");
      const site = rig.sites!.find((one) => one.id === "tube/edge")!;
      assert.ok(site.on.type === "loose");
      assert.deepEqual(sheet.carries![0]!.points, site.on.points);
      return site.on.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + 1]!, 0);
    };
    const open = heightOf(rigOf({ ...withStops, support: { ...withStops.support, fastened: [] } }));
    const closed = heightOf(rigOf({ ...withStops, support: { ...withStops.support, fastened: ["zip.top"] } }));
    assert.ok(closed > open + 0.1, `${closed} not above ${open}`);
  });

  test("lays each layer over all that are inside of it", (): void => {
    const rig = rigOf(layer, { ...layer, id: "coat" }, { ...layer, id: "root" });
    assert.deepEqual(rig.loose!.map((part) => part.type === "sheet" ? [part.id, part.over] : []), [
      ["tube", undefined], ["coat", ["tube"]], ["root#loose", ["tube", "coat"]],
    ]);
    assert.deepEqual(rig.materials, [{ id: "sheet" }]);
  });

  test("carries plain cloth without a loss, and states no damping that nobody measured", (): void => {
    const result = dressingRig("stand", [layer, { ...layer, id: "coat" }]);
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    assert.ok(result.value.loose!.every((part) => !("damping" in part)));
  });

  test("keeps separate fitted faces and the solid on its own face at a fastening", (): void => {
    // The outer triangle has been stretched to twice its cut width. Draw order
    // is the reverse of particle order, and the layers lie 2 mm apart.
    const chart = [{ x: 0, y: 0 }, { x: 0.05, y: 0 }, { x: 0, y: 0.05 }];
    const particles = [3, 4, 5, 0, 1, 2];
    const indices = [0, 1, 2, 3, 4, 5];
    const positions = [0, 0, 0.002, 0.1, 0, 0.002, 0, 0.05, 0.002, 0, 0, 0, 0.05, 0, 0, 0, 0.05, 0];
    const form: IAutoMovieGarmentCut.ISolidForm = {
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.003 } },
      transform: { translation: { x: 0, y: 0, z: 0.003 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    };
    const worn: IAutoMovieModelProducts.ILayer = {
      ...layer,
      surface: { ...layer.surface, mesh: { positions, indices, normals: null, uvs: null, skin: null } },
      cut: {
        ...layer.cut,
        closures: [{ id: "stud", left: { panel: "front", point: chart[0]! }, right: { panel: "back", point: chart[0]! } }],
        overlays: [{
          id: "patch", panel: "back", side: "outer", runs: [{ panel: "front", edge: "hem", from: 0, to: 1 }],
          points: [chart[2]!, chart[0]!],
        }],
        topology: {
          indices, particles, flat: [...chart, ...chart], panels: ["front", "front", "front", "back", "back", "back"],
          masses: Array.from({ length: 6 }, () => 0.0005 / 6), seams: [], rims: [],
          closures: [{ id: "stud", left: 0, right: 3 }],
          overlays: [{ id: "patch", side: "outer", above: [2], below: [5] }],
          sites: [{
            type: "face", id: "edge", side: "outer", normal: "y", along: [1, 0],
            weights: [0.5, 0.25, 0.25], particles: [3, 4, 5],
          }],
        },
        solids: [{
          id: "cap", site: "edge", mass: 0.002, radius: 0.003, forms: [form],
          line: [{ x: -0.004, y: 0, z: 0.003 }, { x: 0.004, y: 0, z: 0.003 }],
        }],
      },
    };
    for (const fastened of [[], ["stud"]]) {
      const rig = rigOf({ ...worn, support: { ...worn.support, fastened } });
      const [sheet] = rig.loose!;
      assert.ok(sheet?.type === "sheet");
      const at = (corner: number, axis: number): number => sheet.rest[3 * sheet.triangles[corner]! + axis]!;
      assert.deepEqual(sheet.ties, Uint32Array.from(fastened.length ? [5, 2, 3, 0] : [5, 2]));
      for (const corner of [0, 2])
        assert.ok(nclose(at(corner, 2) - at(corner + 3, 2), 0.002, 1e-6), `gap at ${corner} is ${at(corner, 2) - at(corner + 3, 2)} m`);
      assert.ok(nclose(at(1, 0), 0.1, 1e-6) && nclose(sheet.flat![2]!, 0.05, 1e-6));
      const on = rig.sites![0]!.on;
      assert.ok(on.type === "loose");
      const cap = sheet.carries![0]!;
      assert.deepEqual(cap.points, on.points);
      const height = cap.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + 2]!, 0);
      assert.ok(nclose(height, 0.002, 1e-6));
      assert.ok(nclose(AutoMovieGeometryQuaternion.rotateVector(on.rotation!, { x: 0, y: 1, z: 0 }).z, 1, 1e-6));
    }
  });

  test("keeps separate fitted points at a cut pocket, leaving the tube seams sewn", (): void => {
    const edge = [{ x: -0.05, y: -0.05 }, { x: -0.05, y: -0.15 }, { x: 0.05, y: -0.15 }, { x: 0.05, y: -0.05 }];
    const stud = { x: 0, y: -0.05 };
    const pocket: IAutoMovieGarmentDeclaration = {
      ...garment,
      pieces: [...garment.pieces, {
        id: "pocket", grain: { x: 0, y: 1 },
        runs: ["left", "floor", "right", "lip"].map((id, index) => ({
          id, from: edge[index]!, allowance: 0, ...(id === "lip" && { opening: "lip" }),
        })),
      }],
      overlays: [{
        id: "patch", runs: ["left", "floor", "right"].map((run) => ({ panel: "pocket", edge: run, from: 0, to: 1 })),
        onto: { piece: "front", points: edge },
      }],
      closures: [{ id: "stud", left: { panel: "pocket", point: stud }, right: { panel: "front", point: stud } }],
      sites: [{ type: "ledge", id: "lip", at: { type: "run", piece: "pocket", run: "lip" } }],
      solids: [{ id: "cap", site: "lip", shape: { type: "sphere", radius: 0.003 }, mass: 0.002 }],
    };
    const compiler = new AutoMovieCompiler();
    try {
      const cut = compiler.model.product(pocket, { type: "cut" });
      if (!cut.success) assert.fail(JSON.stringify(cut.errors));
      const { flat, panels, indices, particles, masses, closures, overlays } = cut.value.topology!;
      assert.equal(closures!.length, 1);
      assert.ok(overlays![0]!.above.length >= 4 && masses.length < particles.length);
      // Lay both sides of the tube flat with a known 2 mm gap at the pocket.
      const positions = flat.flatMap(({ x, y }, row) => [panels[row] === "back" ? -x : x, y, panels[row] === "pocket" ? 0.002 : 0]);
      for (const fastened of [[], ["stud"]]) {
        const rig = rigOf({
          ...layer, cut: cut.value, support: { ...layer.support, fastened },
          surface: { ...layer.surface, mesh: { positions, indices: [...indices], normals: null, uvs: null, skin: null } },
        });
        const [sheet] = rig.loose!;
        assert.ok(sheet?.type === "sheet");
        assert.equal(sheet.rest.length, 3 * masses.length);
        const patch = overlays![0]!;
        const pairs = patch.above.flatMap((row, i) => [particles[row]!, particles[patch.below[i]!]!]);
        if (fastened.length) pairs.push(particles[closures![0]!.left]!, particles[closures![0]!.right]!);
        assert.deepEqual(sheet.ties, Uint32Array.from(pairs));
        assert.deepEqual([...sheet.triangles], indices.map((row) => particles[row]!));
        assert.deepEqual([...sheet.flat!], indices.flatMap((row) => [flat[row]!.x, flat[row]!.y]));
        const cap = sheet.carries![0]!;
        const height = cap.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + 2]!, 0);
        assert.ok(nclose(height, 0.002, 1e-6));
      }
    } finally {
      compiler.close();
    }
  });

  test("joins what is sewn onto another piece and what is shut in one point, in the middle of both", (): void => {
    const topology = layer.cut.topology!;
    const { particles } = topology;
    // Two rows that show different particles of the two panels, as a patch or a button would join them.
    const [left, right] = [0, topology.panels.findIndex((panel, row) => panel !== topology.panels[0] && particles[row] !== particles[0])] as const;
    const joined = (extra: Partial<typeof topology>, fastened: readonly string[]) => {
      const [sheet] = rigOf({ ...layer, cut: { ...layer.cut, topology: { ...topology, ...extra } }, support: { ...layer.support, fastened } }).loose!;
      assert.ok(sheet?.type === "sheet");
      return sheet;
    };
    const closures = [{ id: "button", left, right }];
    const open = joined({ closures }, []);
    assert.equal(open.rest.length, 3 * topology.masses.length);
    const placeOf = (row: number): number[] => [0, 1, 2].map((axis) => open.rest[3 * particles[row]! + axis]!);
    const middle: readonly number[] = placeOf(left).map((value, axis) => (value + placeOf(right)[axis]!) / 2);
    const corner = (row: number): number => topology.indices.indexOf(row);
    for (const sheet of [
      joined({ closures }, ["button"]),
      joined({ overlays: [{ id: "patch", side: "outer", above: [left], below: [right] }] }, []),
    ]) {
      assert.equal(sheet.rest.length, open.rest.length - 3);
      const point: number = sheet.triangles[corner(left)]!;
      assert.equal(sheet.triangles[corner(right)], point);
      assert.ok(middle.every((value, axis) => nclose(value, sheet.rest[3 * point + axis]!, 0.000001)));
      assert.deepEqual([sheet.flat, sheet.density], [open.flat, open.density]);
    }
  });

  test("states cloth of several plies in runs of its own, and keeps the mass of the garment", (): void => {
    const topology = layer.cut.topology!;
    const [plain] = rigOf(layer).loose!;
    // The front of three plies, with its share of the mass.
    const plies: readonly number[] = topology.panels.map((panel) => (panel === "front" ? 3 : 1));
    const [sheet] = rigOf({ ...layer, cut: { ...layer.cut, topology: { ...topology, plies } } }).loose!;
    assert.ok(sheet?.type === "sheet" && plain?.type === "sheet");
    const front: readonly number[] = Array.from({ length: topology.indices.length / 3 }, (_, cell) => cell).filter((cell) => topology.panels[topology.indices[3 * cell]!] === "front");
    assert.deepEqual(sheet.panels!.flatMap(({ from, count }) => Array.from({ length: count }, (_, k) => from + k)), front);
    for (const run of sheet.panels!) {
      assert.ok(nclose(run.thickness!, 0.003, 0.000001) && nclose(run.density! / sheet.density, 3, 0.001));
      assert.deepEqual([run.stretch, run.across, run.shear], [2400, 1200, 150]);
      assert.ok(nclose(run.bend!, 0.0009, 0.0000001));
    }
    // Both pieces are alike, so the same mass lies on twice as much cloth as before.
    assert.ok(nclose(sheet.density / plain.density, 1 / 2, 0.001));
    assert.equal(plain.panels, undefined);
  });

  test("names what one sheet does not carry, and leaves out pieces that are not sewn with an error", (): void => {
    const shut = dressingRig("stand", [{ ...layer, support: { ...layer.support, fastened: ["zipper"] } }]);
    assert.ok(shut.success);
    assert.deepEqual(shut.warnings?.map(({ severity, value }) => [severity, value]), [["warning", "tube"]]);
    const cut = dressingRig("stand", [{ ...layer, id: "loose", cut: { ...layer.cut, topology: null } }, layer]);
    assert.ok(!cut.success);
    assert.deepEqual(cut.errors.map(({ kind, segments }) => [kind, segments]), [["missing", ["layers", 0, "garment"]]]);
    assert.deepEqual(cut.value, rigOf(layer));
  });
});
