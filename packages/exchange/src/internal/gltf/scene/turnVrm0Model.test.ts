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

test("uses closed-form Y half-turn with bit-exact signed zero parity and single-pass reads", (): void => {
  const halfTurnY: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  for (const keys of [8, 16]) {
    const transValues: number[] = [];
    const rotValues: number[] = [];
    for (let i: number = 0; i < keys; ++i) {
      const sign: number = i % 2 === 0 ? 1 : -1;
      transValues.push(i === 0 ? -0 : sign * (i + 0.25), i === 1 ? -0 : sign * 0.5, i === 2 ? -0 : -sign * (i + 1));
      rotValues.push(
        i === 0 ? -0 : sign * 0.1 * (i + 1),
        i === 1 ? -0 : -sign * 0.2,
        i === 2 ? -0 : sign * 0.3,
        i === 3 ? -0 : 0.9,
      );
    }

    let rootTransReads: number = 0;
    let rootRotReads: number = 0;
    let childTransformReads: number = 0;
    let trackTransReads: number = 0;
    let trackRotReads: number = 0;
    let childTrackReads: number = 0;

    const trackedRoot: IAutoMovieGltfInspection.INode = {
      id: "node_0",
      index: 0,
      name: null,
      parent: null,
      matrix: null,
      transform: {
        translation: new Proxy({ x: -0, y: -0, z: 3 }, {
          get(target: IAutoMovieVector3, prop: string | symbol): unknown {
            if (prop === "x" || prop === "y" || prop === "z") ++rootTransReads;
            return Reflect.get(target, prop, target);
          },
        }),
        rotation: new Proxy({ x: -0, y: 0.25, z: -0, w: -0 }, {
          get(target: IAutoMovieQuaternion, prop: string | symbol): unknown {
            if (prop === "x" || prop === "y" || prop === "z" || prop === "w") ++rootRotReads;
            return Reflect.get(target, prop, target);
          },
        }),
        scale: { x: 2, y: 3, z: 4 },
      },
    };
    const trackedChild: IAutoMovieGltfInspection.INode = {
      ...node(1, "node_0"),
      transform: new Proxy(node(1, "node_0").transform, {
        get(target: IAutoMovieGltfInspection.INode["transform"], prop: string | symbol): unknown {
          ++childTransformReads;
          return Reflect.get(target, prop, target);
        },
      }),
    };
    const trackedTransValues: number[] = new Proxy(transValues, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++trackTransReads;
        return Reflect.get(target, prop, target);
      },
    });
    const trackedRotValues: number[] = new Proxy(rotValues, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++trackRotReads;
        return Reflect.get(target, prop, target);
      },
    });
    const trackedChildValues: number[] = new Proxy([1, 2, 3], {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++childTrackReads;
        return Reflect.get(target, prop, target);
      },
    });

    const model: ITurnedModel = {
      nodes: [trackedRoot, trackedChild],
      takes: [
        {
          id: "clip_0",
          name: null,
          duration: keys - 1,
          loop: "none",
          tracks: [
            { channel: { kind: "node", node: "node_0", path: "translation" }, times: Array.from({ length: keys }, (_, i: number): number => i), values: trackedTransValues, interpolation: "linear" },
            { channel: { kind: "node", node: "node_0", path: "rotation" }, times: Array.from({ length: keys }, (_, i: number): number => i), values: trackedRotValues, interpolation: "linear" },
            { channel: { kind: "node", node: "node_1", path: "translation" }, times: [0], values: trackedChildValues, interpolation: "linear" },
          ],
        },
      ],
    };

    const turned: ITurnedModel = turnVrm0Model({ extensions: { VRM: { specVersion: "0.0" } } }, model, []);

    // Each component of the root transform and root tracks is read once; non-root transforms/tracks are untouched.
    assert.deepEqual(
      [rootTransReads, rootRotReads, childTransformReads, trackTransReads, trackRotReads, childTrackReads],
      [3, 4, 0, keys * 3, keys * 4, 0],
    );

    // Exact IEEE-754 value parity (0 ULP) against general quaternion product/rotation reference, with canonical +0.
    const exact = (got: number | undefined, expected: number): void => {
      assert.ok(got === expected);
      assert.ok(expected === 0 ? Object.is(got, 0) : Object.is(got, expected));
    };
    const expectedRootTrans: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(halfTurnY, { x: -0, y: -0, z: 3 });
    const expectedRootRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(halfTurnY, { x: -0, y: 0.25, z: -0, w: -0 });
    const gotRoot: IAutoMovieGltfInspection.INode = turned.nodes[0]!;
    exact(gotRoot.transform.translation.x, expectedRootTrans.x);
    exact(gotRoot.transform.translation.y, expectedRootTrans.y);
    exact(gotRoot.transform.translation.z, expectedRootTrans.z);
    exact(gotRoot.transform.rotation.x, expectedRootRot.x);
    exact(gotRoot.transform.rotation.y, expectedRootRot.y);
    exact(gotRoot.transform.rotation.z, expectedRootRot.z);
    exact(gotRoot.transform.rotation.w, expectedRootRot.w);

    const gotTransTrack: readonly number[] = turned.takes[0]!.tracks[0]!.values;
    const gotRotTrack: readonly number[] = turned.takes[0]!.tracks[1]!.values;
    for (let i: number = 0; i < keys; ++i) {
      const refV: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(halfTurnY, {
        x: transValues[i * 3]!,
        y: transValues[i * 3 + 1]!,
        z: transValues[i * 3 + 2]!,
      });
      exact(gotTransTrack[i * 3], refV.x);
      exact(gotTransTrack[i * 3 + 1], refV.y);
      exact(gotTransTrack[i * 3 + 2], refV.z);

      const refQ: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(halfTurnY, {
          x: rotValues[i * 4]!,
          y: rotValues[i * 4 + 1]!,
          z: rotValues[i * 4 + 2]!,
          w: rotValues[i * 4 + 3]!,
        }),
        identity,
      );
      exact(gotRotTrack[i * 4], refQ.x);
      exact(gotRotTrack[i * 4 + 1], refQ.y);
      exact(gotRotTrack[i * 4 + 2], refQ.z);
      exact(gotRotTrack[i * 4 + 3], refQ.w);
    }
  }
});
