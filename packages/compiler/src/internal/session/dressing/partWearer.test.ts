import { AutoMovieGeometryGarment, AutoMovieGeometryRigPoseOperations, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieDressing, IAutoMoviePartLeaf, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompilerCore } from "../../../core";
import { createJobTrial } from "../../job/createJobTrial";

const block: IAutoMoviePartLeaf = {
  type: "leaf", element: {
    shape: { type: "box", width: 0.25, height: 0.5, depth: 0.125 },
    weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5,
  },
  ports: {
    base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    top: { frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
};

function mannequin(surface?: string, height = 0.5): IAutoMoviePartModel {
  return {
    type: "part-model", id: "jointed",
    root: { part: {
      type: "assembly", base: "base", ...(surface && { wearerSurface: surface }),
      uses: { base: { part: block }, end: { part: block } },
      joins: { pivot: { type: "hinge", from: { use: "base", name: "top" },
        to: { use: "end", name: "base" }, range: [0, 90] } },
      wearerRings: { waist: {
        points: [
          { x: -0.125, y: height, z: -0.0625 }, { x: 0.125, y: height, z: -0.0625 },
          { x: 0.125, y: height, z: 0.0625 }, { x: -0.125, y: height, z: 0.0625 },
        ],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 }, faces: [0, 1],
      } },
    } },
  };
}

test("one posed carrier keeps its selected rows, original faces and rig in the fitted scene", () => {
  using compiler = new AutoMovieCompilerCore();
  const body = mannequin("end");
  const joints = compiler.model.product(body, { type: "joints" });
  assert.ok(joints.success && joints.value.length === 1);
  const stance = [{ coordinate: { of: joints.value[0]!.id, axis: joints.value[0]!.axes[0]!.channel }, value: 90 }];
  const dressing: IAutoMovieDressing = { type: "dressing", id: "case", wearer: body, stance, layers: [] };
  const skin = compiler.model.product(dressing, { type: "wearerSkin", deviation: 0 });
  const posed = compiler.model.product(dressing, { type: "wearer" });
  const fitted = compiler.model.product(dressing, { type: "fittedLayers" });
  assert.ok(skin.success && posed.success && fitted.success);
  assert.equal(skin.value.deviation, 0);
  assert.deepEqual(posed.value.rings?.waist?.faces, [0, 1]);
  assert.deepEqual(Array.from(posed.value.indices), Array.from(skin.value.mesh.indices!));
  assert.notDeepEqual(Array.from(posed.value.positions), Array.from(skin.value.mesh.positions));
  const { scene, fit } = fitted.value;
  assert.equal(fit.wearer?.skin, posed.value.skin);
  assert.ok(scene.rig);
  const surface = scene.parts.find(({ id }) => id === fit.wearer?.skin)?.geometry;
  assert.ok(surface?.type === "mesh");
  assert.deepEqual(surface.mesh.skin, skin.value.mesh.skin);
  const both = compiler.model.product(mannequin(), { type: "wearer", draw: true });
  assert.ok(both.success && both.value.drawing);
  assert.equal(both.value.drawing.model.parts.length, 2);
  const combined = both.value.drawing.model.parts.find(({ id }) => id === both.value.skin);
  assert.ok(combined?.geometry.type === "mesh");
  assert.equal(combined.geometry.mesh.positions.length, both.value.positions.length);
  assert.equal(combined.geometry.mesh.indices?.length, posed.value.indices.length);
  assert.equal(both.value.indices.length, 2 * posed.value.indices.length);
});

test("an articulated scene omits the independent body rows until the dressed product requests them", () => {
  const trial = createJobTrial();
  using compiler = new AutoMovieCompilerCore({ trial: () => trial });
  using ordinary = new AutoMovieCompilerCore();
  const dressing: IAutoMovieDressing = { type: "dressing", id: "jointed-case", wearer: mannequin("end"), layers: [] };
  const carrier = compiler.model.product(dressing, { type: "wearer" });
  assert.ok(carrier.success && carrier.value.skin);
  const size = 8 * (carrier.value.positions.length + carrier.value.indices.length);
  using reservations = vi.spyOn(trial, "reserve");
  const scene = compiler.model.product(dressing, { type: "scene" });
  assert.ok(scene.success && scene.value.rig);
  assert.deepEqual(scene, ordinary.model.product(dressing, { type: "scene" }));
  assert.equal(reservations.mock.calls.some(([bytes]) => bytes === size), false);
  reservations.mockClear();
  const drawn = compiler.model.product(dressing, { type: "dressed" });
  assert.ok(drawn.success);
  assert.deepEqual(drawn.value.body[0]!.positions, Array.from(carrier.value.positions));
  assert.deepEqual(drawn.value.body[0]!.indices, Array.from(carrier.value.indices));
  assert.equal(reservations.mock.calls.filter(([bytes]) => bytes === size).length, 1);
  assert.equal(trial.usage().live, 0);
});

test("a named section reads its own ring and a missing carrier stays a located failure", () => {
  using compiler = new AutoMovieCompilerCore();
  const body = mannequin("end");
  const section = compiler.model.product(body, { type: "section", name: "waist" });
  assert.ok(section.success);
  assert.deepEqual(section.value.shape, { width: 0.25, depth: 0.125 });
  assert.equal(section.value.frontLeft, 0.1875);
  const missing = compiler.model.product(body, { type: "section", name: "missing" });
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors[0]!.segments.slice(-2), ["wearerRings", "missing"]);
  const absent = compiler.model.product(mannequin("absent"), { type: "wearer" });
  assert.ok(!absent.success);
  assert.equal(absent.errors[0]!.segments.at(-1), "wearerSurface");
});

function panel(id: string, offset: number): IAutoMovieDressing.ILayer {
  const corners = [
    { x: -1 / 8, y: -1 / 8 }, { x: 1 / 8, y: -1 / 8 },
    { x: 1 / 8, y: 1 / 8 }, { x: -1 / 8, y: 1 / 8 },
  ];
  return {
    id, color: "#123456", clearance: 0.01, stretch: 1,
    at: { type: "section", name: "waist" },
    fabric: { id: "cloth", density: 1, thickness: 0.01, warp: 1, weft: 1,
      shear: 1, bending: 1, damping: 0, friction: 0.5 },
    garment: {
      type: "garment", id: "strip-" + id, name: id, density: 1, spacing: 1 / 16, seams: [],
      figures: [{ id: "height", value: { type: "section-height", section: "waist" } }],
      pieces: [{
        id: "front", grain: { x: 0, y: 1 },
        placement: { translation: { x: 0, y: 0, z: { at: offset, plus: { height: 1 } } } },
        runs: corners.map((from, i) => ({ id: "edge" + i, from, allowance: 0, opening: "rim" })),
      }],
      sites: [
        { type: "ledge", id: "lip", at: { type: "run", piece: "front", run: "edge0" } },
        { type: "socket", id: "mouth", depth: 1 / 16, at: { type: "run", piece: "front", run: "edge2" } },
        { type: "surface", id: "face", at: { type: "line", piece: "front", points: corners } },
      ],
      solids: [{ id: "pin", site: "lip", mass: 0.001, shape: { type: "sphere", radius: 0.01 } }],
    },
  };
}

test("two layers share a measured section through a ring edit and undo", () => {
  let builds = 0;
  using compiler = new AutoMovieCompilerCore({
    observe({ type, name }) {
      if (type === "execute" && name === "partModel.section") ++builds;
    },
  });
  for (const height of [0.5, 0.625, 0.5]) {
    const dressing: IAutoMovieDressing = {
      type: "dressing", id: "stack", wearer: mannequin("end", height),
      layers: [panel("near", 0), panel("far", 1)],
    };
    const placed = compiler.model.product(dressing, { type: "layers" });
    assert.ok(placed.success, JSON.stringify(placed.success ? [] : placed.errors));
    assert.deepEqual(placed.value.map(({ origin }) => origin.y), [height, height]);
    assert.deepEqual(placed.value.map(({ cut }) => cut.placements.front!.translation.z), [height, height + 1]);
  }
  assert.equal(builds, 2);
});

test("the fitted panel, its three site frames and its pin share a posed carrier", () => {
  using compiler = new AutoMovieCompilerCore();
  const body = mannequin("end");
  const joints = compiler.model.product(body, { type: "joints" });
  assert.ok(joints.success);
  const stance = [{ coordinate: { of: joints.value[0]!.id, axis: joints.value[0]!.axes[0]!.channel }, value: 90 }];
  const dressing: IAutoMovieDressing = {
    type: "dressing", id: "worn", wearer: body, stance, layers: [panel("patch", 1)],
  };
  const fitted = compiler.model.product(dressing, { type: "fittedLayers" });
  assert.ok(fitted.success, JSON.stringify(fitted.success ? [] : fitted.errors));
  const { scene, layers, fit } = fitted.value;
  const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(scene.rig!);
  const rest = AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.rest.frames);
  const bones = AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.pose({ root: null, values: stance }).frames);
  function draw(id: string): number[] {
    const geometry = scene.parts.find((part) => part.id === id)?.geometry;
    assert.ok(geometry?.type === "mesh");
    return AutoMovieGeometrySkinning.prepareSkinMesh(geometry.mesh, rest)(bones);
  }
  const buffer = new Float32Array(fit.layers[0]!.positions.length);
  assert.equal(fit.layers[0]!.name, "patch");
  const report = fit.update(draw(fit.wearer!.skin), [buffer]);
  assert.ok(report.success);
  const cloth = draw("layer.patch");
  assert.deepEqual(Float32Array.from(cloth), buffer);
  const topology = layers[0]!.cut.topology!;
  const rows = new Map(topology.particles.map((particle, row) => [particle, row]));
  const sites = topology.sites!.map((site) => AutoMovieGeometryGarment.readSite(site, (particle) => {
    const i = 3 * rows.get(particle)!;
    return { x: buffer[i]!, y: buffer[i + 1]!, z: buffer[i + 2]! };
  }));
  assert.equal(sites.length, 3);
  const pin = draw("layer.patch/pin");
  for (const frame of sites) {
    assert.ok(frame);
    assert.equal(frame.position.z, 1.5);
  }
  for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
    const values = pin.filter((_, index) => index % 3 === i);
    const center = (Math.min(...values) + Math.max(...values)) / 2;
    assert.ok(Math.abs(center - sites[0]!.position[axis]) <= 32 * Number.EPSILON);
  }
});
