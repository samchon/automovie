import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone as Bone, IAutoMovieResolvedBone, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { ILedGaze } from "./ILedGaze";
import type { IStep } from "./IStep";
import { faceSteps } from "./faceSteps";
import { prepareFaceSeen } from "./prepareFaceSeen";

const still = { x: 0, y: 0, z: 0, w: 1 };

/** A performer who looks straight ahead, with eyes 6 cm apart on the height of the head's joint. */
function person(root: IAutoMovieRigidTransform) {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [bone, x] of [["head", 0], ["leftEye", 0.03], ["rightEye", -0.03]] as readonly [Bone, number][])
    bones[Index[bone]] = { bone, worldPosition: { x, y: 1.6, z: 0 }, worldRotation: still, localRotation: still };
  return { root, bones };
}

describe("prepareFaceSeen", () => {
  const rig: IRig = { parents: new Map(), human: true,
    sites: new Map([["mouth", { bone: "head", frame: { position: { x: 0, y: -0.07, z: 0 }, rotation: still } }]]) };
  const people = new Map([
    ["a", person({ position: { x: 0, y: 0, z: 0 }, rotation: still })],
    ["b", person({ position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 1, z: 0, w: 0 } })],
  ]);
  const seen = prepareFaceSeen(new Map([["a", rig], ["b", rig]]), (id) => people.get(id) ?? null);

  test("the eyes and the mouth of somebody a metre away lie a few degrees off a level look", () => {
    const [left, right, mouth] = seen("a", "b", 3)!;
    const aside: number = Math.atan(0.03) / Q.DEG2RAD;
    // The other faces the performer, so their left eye is on the performer's right.
    assert.ok(nclose(left![0], 0, 1e-9) && nclose(left![1], -aside, 1e-9));
    assert.ok(nclose(right![0], 0, 1e-9) && nclose(right![1], aside, 1e-9));
    assert.ok(nclose(mouth![0], Math.atan(0.07) / Q.DEG2RAD, 1e-9) && nclose(mouth![1], 0, 1e-9));
  });

  test("nobody sees a performer who is absent", () => {
    assert.equal(seen("a", "c", 3), null);
  });
});

describe("faceSteps", () => {
  const seed: string = "0123456789abcdef";
  const FACE = [[0, -2], [0, 2], [4, 0]] as const;
  function scan(led: readonly ILedGaze[], end: number = 30): { down: readonly IStep[]; left: readonly IStep[] } {
    return faceSteps({ start: 0, end, led, seen: () => FACE, random: Random.createRandom(seed) });
  }
  /** The points the gaze arrives at, with the seconds. */
  function points({ down, left }: ReturnType<typeof scan>): { readonly second: number; readonly at: readonly [number, number] }[] {
    let [d, l] = [0, 0];
    return down.map(({ end, change }, i) => ({ second: end, at: [d += change, l += left[i]!.change] }));
  }

  test("goes from one eye to the other to the mouth, and rests on each", () => {
    const found = points(scan([{ start: 2, end: 20, watched: "b" }]));
    assert.ok(found.length > 10 && found[0]!.second > 2.4);
    const order: number[] = found.slice(0, -1).map(({ at }) => FACE.findIndex((face) => face[0] === at[0] && face[1] === at[1]));
    for (const [i, feature] of order.entries()) if (i) assert.equal(feature, (order[i - 1]! + 1) % 3);
    for (const [i, { second }] of found.entries()) if (i && i < found.length - 1)
      assert.ok(second - found[i - 1]!.second > 0.4 && second - found[i - 1]!.second < 1.3);
    // It is back where the action points it as the look ends.
    assert.deepEqual(found.at(-1), { second: found.at(-1)!.second, at: [0, 0] });
    assert.ok(nclose(found.at(-1)!.second, 20, 1e-9));
  });

  test("a target that follows at once carries the eyes home on the way to it", () => {
    const { down } = scan([{ start: 2, end: 20, watched: "b" }, { start: 20, end: 25 }]);
    assert.equal(down.at(-1)!.start, 20);
  });

  test("a gaze on something else, a glance and a window that is over stay where they are", () => {
    assert.deepEqual(scan([{ start: 2, end: 20 }]), { down: [], left: [] });
    assert.deepEqual(scan([{ start: 2, end: 2.4, watched: "b" }]), { down: [], left: [] });
    assert.deepEqual(faceSteps({ start: 21, end: 30, led: [{ start: 2, end: 20, watched: "b" }], seen: () => FACE,
      random: Random.createRandom(seed) }), { down: [], left: [] });
  });
});
