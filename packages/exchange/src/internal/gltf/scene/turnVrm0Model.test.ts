import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieClip, IAutoMovieQuaternion, IAutoMovieTrack, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { ITurnedModel } from "./ITurnedModel";
import { turnVrm0Model } from "./turnVrm0Model";

/** A quarter turn about (1, 2, 2)/3, so that no axis stays in place. */
const HALF: number = Math.SQRT1_2;
const ATTITUDE: IAutoMovieQuaternion = { x: HALF / 3, y: (2 * HALF) / 3, z: (2 * HALF) / 3, w: HALF };

function node(index: number, parent: string | null, matrix: number[] | null = null): IAutoMovieGltfInspection.INode {
  return { id: `node_${index}`, index, name: null, parent, matrix,
    transform: { translation: { x: 1, y: 2, z: 3 }, rotation: ATTITUDE, scale: { x: 2, y: 3, z: 4 } } };
}

function track(target: string, path: "translation" | "rotation" | "scale", values: number[], interpolation: IAutoMovieTrack["interpolation"] = "linear"): IAutoMovieTrack {
  return { channel: { kind: "node", node: target, path }, times: [0], values, interpolation };
}

test("only roots and their tracks turn, and what faced -Z then faces +Z", (): void => {
  const { x, y, z, w }: IAutoMovieQuaternion = ATTITUDE;
  const shear: number[] = [1, 2, 3, 0, 4, 5, 6, 0, 7, 8, 9, 0, 10, 11, 12, 1];
  const spline: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const clip: IAutoMovieClip = { id: "clip_0", name: null, duration: 0, loop: "none", tracks: [
    track("node_0", "translation", spline, "cubicspline"),
    track("node_0", "rotation", [x, y, z, w]),
    track("node_0", "scale", [2, 3, 4]),
    track("node_1", "translation", [1, 2, 3]),
  ] };
  const model: ITurnedModel = { nodes: [node(0, null), node(1, "node_0"), node(2, null, shear)], takes: [clip] };
  const kept: ITurnedModel = structuredClone(model);
  const turned: ITurnedModel = turnVrm0Model({ extensions: { VRM: { specVersion: "0.0" } } }, model, []);
  assert.deepEqual(model, kept);

  /** Half a circle about Y takes (x, y, z) to (-x, y, -z). */
  function opposite(before: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: -before.x, y: before.y, z: -before.z };
  }
  const [root, child, sheared]: IAutoMovieGltfInspection.INode[] = turned.nodes;
  assert.ok(vclose(root!.transform.translation, { x: -1, y: 2, z: -3 }, 1e-15));
  assert.deepEqual(root!.transform.scale, { x: 2, y: 3, z: 4 });
  const [moved, rolled, scaled, below]: IAutoMovieTrack[] = turned.takes[0]!.tracks;
  const key: IAutoMovieQuaternion = { x: rolled!.values[0]!, y: rolled!.values[1]!, z: rolled!.values[2]!, w: rolled!.values[3]! };
  for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }])
    for (const rotation of [root!.transform.rotation, key])
      assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(rotation, axis),
        opposite(AutoMovieGeometryQuaternion.rotateVector(ATTITUDE, axis)), 1e-14));
  assert.deepEqual(child, kept.nodes[1]);
  assert.deepEqual(sheared!.matrix, [-1, 2, -3, 0, -4, 5, -6, 0, -7, 8, -9, 0, -10, 11, -12, 1]);
  // Tangents turn as the places do.
  assert.deepEqual(moved!.values, [-1, 2, -3, -4, 5, -6, -7, 8, -9]);
  assert.deepEqual([scaled, below], [kept.takes[0]!.tracks[2], kept.takes[0]!.tracks[3]]);
});

test("a file without a VRM extension keeps its parts", (): void => {
  const model: ITurnedModel = { nodes: [node(0, null)], takes: [] };
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  assert.deepEqual(turnVrm0Model({ extensions: { VRMC_vrm_animation: {} } }, model, findings), model);
  assert.deepEqual(findings, []);
});
