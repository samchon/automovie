import { AutoMovieGeometryRigPoseOperations as RigPose, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieDressing, IAutoMovieMesh, IAutoMovieModel, IAutoMovieModelPart, IAutoMovieModelProducts } from "@automovie/interface";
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
  const poser = RigPose.prepareRigPoser(rig!);
  return AutoMovieGeometrySkinning.prepareSkinMesh(part.geometry.mesh, RigPose.linkBones(poser.rig, poser.rest.frames))(
    RigPose.linkBones(poser.rig, poser.pose({ root: null, values }).frames),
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

test("a wearer without a rig is drawn as it stands, with its clothes", (): void => {
  assert.equal(prepareDressingWearer({ ...wearer, rig: undefined }, skin.positions), null);
  const scene = dressingScene("outfit", layers, dressed([0, 1.5, 0.1, 0.5, 1.5, 0.1, 0, 2, 0.1]));
  assert.deepEqual(scene.parts.map(({ id }) => id), ["body.0", "layer.patch", "layer.patch/stud"]);
  assert.equal(scene.rig, undefined);
});
