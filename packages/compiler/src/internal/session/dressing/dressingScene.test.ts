import { AutoMovieGeometryRigPoseOperations, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { dressingScene } from "./dressingScene";
import { prepareDressingWearer } from "./prepareDressingWearer";

const FIELD = { x: 0, y: 0, z: 0 };
const STILL = { ...FIELD, w: 1 };

/** A strip along `y` whose upper half an arm carries, which turns about `x` through its middle. */
const skin: IAutoMovieMesh = {
  positions: [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, 2, 0, 1, 2, 0],
  normals: null, uvs: null, indices: [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4],
  skin: {
    influences: 1, joints: ["trunk", "arm"], method: "dual-quaternion",
    boneIndices: [0, 0, 1, 1, 1, 1], weights: [1, 1, 1, 1, 1, 1],
  },
};
const wearer: IAutoMovieModel = {
  id: "person", name: "person", origin: "generated", body: null, asset: null, materials: [],
  parts: [{ id: "body", name: "body", geometry: { type: "mesh", mesh: skin }, material: null, attachedBone: null, transform: null }],
  rig: {
    root: { position: FIELD, rotation: STILL },
    rig: {
      type: "rig", id: "person", links: [{ id: "trunk", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
      joints: [{
        id: "elbow", parent: "trunk", child: "arm", frame: { position: { x: 0, y: 1, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
      }],
    },
  },
};
const bent = { coordinate: { of: "elbow", axis: "bend" }, value: 90 };

/** A patch with a stud, at two places that are given. */
function dressed(positions: number[]): IAutoMovieModelProducts.IDressed {
  return { body: [skin], report: null, coverage: [], layers: [{
    id: "patch", support: { fastened: [] },
    surface: { mesh: { positions, indices: [0, 1, 2], normals: null, uvs: null, skin: null } },
    cut: {
      topology: { particles: [0, 1, 2], sites: [{ type: "face", id: "corner", side: "outer", normal: "z", particles: [0, 1, 2], weights: [1, 0, 0], along: [1, 0] }] },
      solids: [{
        id: "stud", site: "corner", mass: 0.001, radius: 0.01, line: [FIELD, FIELD],
        forms: [{ geometry: { type: "primitive", shape: { type: "sphere", radius: 0.01 } }, transform: { translation: { x: 0, y: 0, z: 0.02 }, rotation: STILL, scale: { x: 1, y: 1, z: 1 } } }],
      }],
    },
  }] } as unknown as IAutoMovieModelProducts.IDressed;
}
const layers = [{ id: "patch", color: "#ff0000" }] as unknown as IAutoMovieDressing["layers"];

/** The places of a part while the arm is bent, or at rest. */
function drawn({ parts, rig }: IAutoMovieModel, id: string, values: readonly (typeof bent)[]): number[] {
  const part: IAutoMovieModelPart = parts.find((one) => one.id === id)!;
  assert.ok(part.geometry.type === "mesh" && part.attachedBone === null && part.transform === null);
  const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig!);
  return AutoMovieGeometrySkinning.prepareSkinMesh(part.geometry.mesh, AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.rest.frames))(
    AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.pose({ root: null, values }).frames),
  );
}

function middleOf(points: readonly number[]): readonly number[] {
  const [low, high] = [Math.min, Math.max].map((pick) => [0, 1, 2].map((axis) => pick(...points.filter((_, i) => i % 3 === axis))));
  return low!.map((one, axis) => (one + high![axis]!) / 2);
}

function close(a: readonly number[], b: readonly number[]): void {
  assert.ok(a.length === b.length && a.every((one, i) => Math.abs(one - b[i]!) < 1e-9), `${a} against ${b}`);
}

test("clothes and their buttons go along with the arm that they lie on", (): void => {
  const worn = prepareDressingWearer(wearer, skin.positions)!;
  const scene = dressingScene("outfit", layers, dressed([0, 1.5, 0.1, 0.5, 1.5, 0.1, 0, 2, 0.1]), worn);
  assert.deepEqual([scene.id, scene.parts.map(({ id }) => id)], ["outfit", ["body", "layer.patch", "layer.patch/stud"]]);
  close(drawn(scene, "layer.patch", []), [0, 1.5, 0.1, 0.5, 1.5, 0.1, 0, 2, 0.1]);
  close(drawn(scene, "layer.patch", [bent]), [0, 0.9, 0.5, 0.5, 0.9, 0.5, 0, 0.9, 1]);
  close(middleOf(drawn(scene, "layer.patch/stud", [bent])), [0, 0.88, 0.5]);
});

test("clothes that were fitted in a stance are drawn there in that stance", (): void => {
  const posed = drawn(wearer, "body", [bent]);
  const places: number[] = [0, 0.9, 0.5, 0.5, 0.9, 0.5, 0, 0.9, 1];
  const scene = dressingScene("outfit", layers, dressed(places), prepareDressingWearer(wearer, posed, [bent]));
  close(drawn(scene, "layer.patch", [bent]), places);
  close(drawn(scene, "layer.patch", []), [0, 1.5, 0.1, 0.5, 1.5, 0.1, 0, 2, 0.1]);
  close(middleOf(drawn(scene, "layer.patch/stud", [])), [0, 1.5, 0.12]);
});

test.each([179.5, 179.9, 170, 90, 0])("reports actual cloth and stud displacement after a %s degree bend", (value) => {
  const strip: IAutoMovieMesh = {
    ...skin, skin: {
      method: "linear", influences: 2, joints: ["trunk", "arm"],
      boneIndices: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
      weights: [1, 0, 1, 0, 0.5, 0.5, 0.5, 0.5, 0, 1, 0, 1],
    },
  };
  const model: IAutoMovieModel = {
    ...wearer, parts: [{ ...wearer.parts[0]!, geometry: { type: "mesh", mesh: strip } }],
  };
  const stance = [{ ...bent, value }];
  const places = [0, 1.1, 0, 0.5, 1.1, 0, 0, 1.05, 0];
  const fitted = dressed(places);
  const reference = dressingScene("outfit", layers, fitted, prepareDressingWearer(model, strip.positions)!);
  const support = prepareDressingWearer(model, drawn(model, "body", stance), stance);
  assert.ok(support);
  const warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const scene = dressingScene("outfit", layers, fitted, support, (warning) => warnings.push(warning));
  const ids = ["layer.patch", "layer.patch/stud"];
  const limited = value > 170;
  assert.deepEqual(warnings.map(({ severity, kind, segments, value }) => [severity, kind, segments, value]),
    limited ? ids.map((id) => ["warning", "undecided", ["layers", 0, "garment"], id]) : []);
  for (const [index, id] of ids.entries()) {
    const wanted = index === 0 ? places : drawn(reference, id, []);
    const actual = drawn(scene, id, stance);
    assert.equal(actual.length, wanted.length);
    let miss = 0;
    for (let i = 0; i < actual.length; i += 3)
      miss = Math.max(miss, Math.hypot(actual[i]! - wanted[i]!, actual[i + 1]! - wanted[i + 1]!, actual[i + 2]! - wanted[i + 2]!));
    if (!limited) {
      close(actual, wanted);
      continue;
    }
    const mm = /is ([0-9.e+-]+) mm/u.exec(warnings[index]!.reason);
    assert.ok(mm && Math.abs(Number(mm[1]) / 1000 - miss) < 1e-9, warnings[index]!.reason);
    if (index === 0) {
      // The two equally weighted links contract the transverse plane by cos(angle/2).
      // Below 1/32 the gain-16 damping envelope peaks at 1/1024.
      const scale = Math.cos(value * Math.PI / 360);
      assert.ok(Math.abs(miss - 0.1 / (1 + 1024 * scale * scale)) < 1e-9, String(miss));
      assert.ok(miss >= 0.1 * (1 - 16 * scale) - 1e-9);
    }
  }
});

test("a limited skin inverse reports the miss separately for cloth and solid", () => {
  const fitted = dressed([0, 1.5, 0.1, 0.5, 1.5, 0.1, 0, 2, 0.1]);
  const worn = prepareDressingWearer(wearer, skin.positions)!;
  const warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const scene = dressingScene("outfit", layers, fitted, {
    ...worn,
    hang: (mesh, anchor) => ({
      ...worn.hang(mesh, anchor), short: anchor ? 0.002 : 0.00125,
    }),
  }, (finding) => warnings.push(finding));
  assert.deepEqual(warnings.map(({ severity, kind, segments, value }) => [severity, kind, segments, value]), [
    ["warning", "undecided", ["layers", 0, "garment"], "layer.patch"],
    ["warning", "undecided", ["layers", 0, "garment"], "layer.patch/stud"],
  ]);
  assert.match(warnings[0]!.reason, /1\.25 mm/u);
  assert.match(warnings[1]!.reason, /2 mm/u);
  const exact = dressingScene("outfit", layers, fitted, worn, (finding) => assert.fail(finding.reason));
  assert.deepEqual(scene, exact);
});

test("a missing site and a collapsed face warn in solid order and leave the cloth drawn", (): void => {
  // Three distinct collinear points give the corner no outward normal.
  const fitted = dressed([0, 1.5, 0.1, 0.25, 1.5, 0.1, 0.5, 1.5, 0.1]);
  const layer = fitted.layers[0]!;
  const stud = layer.cut.solids![0]!;
  const cut = { ...layer.cut, solids: [{ ...stud, id: "pin", site: "absent" }, stud] };
  const warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const scene = dressingScene("outfit", layers, {
    ...fitted, layers: [{ ...layer, cut }],
  }, null, (warning) => warnings.push(warning));
  assert.deepEqual(scene.parts.map(({ id }) => id), ["body.0", "layer.patch"]);
  assert.deepEqual(warnings.map(({ severity, kind, segments, value, expected }) =>
    [severity, kind, segments, value, expected]), [
    ["warning", "reference", ["layers", 0, "garment"], "pin", "the site absent on the sewn cloth"],
    ["warning", "undecided", ["layers", 0, "garment"], "stud", "a fit in which the site corner is not folded to nothing"],
  ]);
});

test("a wearer without a rig is drawn as it stands, with its clothes", (): void => {
  assert.equal(prepareDressingWearer({ ...wearer, rig: undefined }, skin.positions), null);
  const scene = dressingScene("outfit", layers, dressed([0, 1.5, 0.1, 0.5, 1.5, 0.1, 0, 2, 0.1]));
  assert.deepEqual(scene.parts.map(({ id }) => id), ["body.0", "layer.patch", "layer.patch/stud"]);
  assert.equal(scene.rig, undefined);
});
