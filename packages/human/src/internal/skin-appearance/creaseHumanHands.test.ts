import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "vitest";

import type { IHumanFingerJoint } from "./IHumanFingerJoint";
import type { IHumanHandCreases } from "./IHumanHandCreases";
import { blanchHumanKnuckles } from "./blanchHumanKnuckles";
import { creaseHumanHands } from "./creaseHumanHands";
import { locateHumanFingerJoints } from "./locateHumanFingerJoints";

describe("creaseHumanHands", (): void => {
  /** A flat right hand with its fingers along +Z, the index finger toward -X, millimetres. */
  const bones: IAutoMovieResolvedBone[] = Object.entries({
    rightHand: [0, 0], rightIndexProximal: [-30, 80], rightIndexIntermediate: [-30, 120], rightIndexDistal: [-30, 145],
    rightLittleProximal: [30, 80], rightLittleIntermediate: [30, 110], rightLittleDistal: [30, 130],
  }).map(([bone, [x, z]]: [string, number[]]): IAutoMovieResolvedBone =>
    ({ bone, worldPosition: { x: x! / 1000, y: 0, z: z! / 1000 } }) as IAutoMovieResolvedBone);
  const joints: readonly IHumanFingerJoint[] = locateHumanFingerJoints(bones);
  const creases: IHumanHandCreases = creaseHumanHands(bones, joints);
  // (index - hand) x (little - index) of this hand points up, so the palm does.
  const read = (x: number, z: number, up: number): number =>
    creases.depth({ x: x / 1000, y: 0.008 * up, z: z / 1000 }, { x: 0, y: up, z: 0 });

  test("folds the skin over a joint on both sides, deeper toward the palm", (): void => {
    assert.closeTo(read(-30, 120, -1), 0.18, 1e-6);
    assert.closeTo(read(-30, 120, 1), 0.4, 1e-6);
    assert.isBelow(read(-30, 126, 1), 1e-6);
    assert.isAbove(read(-30, 120 - 2.65, 1), 0.1);
  });

  test("draws the lines of the palm on the palm alone, within the reach that it names", (): void => {
    assert.closeTo(read(0, 0.68 * 80, 1), 0.4, 1e-6);
    assert.equal(read(0, 0.68 * 80, -1), 0);
    assert.isTrue(creases.near({ x: 0, y: 0.01, z: 0.0544 }, { x: 0, y: 1, z: 0 }));
    assert.isFalse(creases.near({ x: 0, y: 0.01, z: 0.02 }, { x: 0, y: 1, z: 0 }));
  });

  test("pales the crest of the index knuckle more than that of the little one", (): void => {
    const pale: Float32Array = blanchHumanKnuckles(
      joints, [-0.03, -0.01, 0.081, 0.03, -0.01, 0.081, 0, -0.01, 0.081], [0, -1, 0, 0, -1, 0, 0, -1, 0],
    );
    assert.closeTo(pale[0]!, 0.28 / 0.42, 1e-6);
    assert.closeTo(pale[1]!, 0.23 * 0.28 / 0.42, 1e-6);
    assert.isBelow(pale[2]!, 1e-6);
  });

  test("asks the joints of the fingers for the skin of the hand alone", (): void => {
    let asked: number = 0;
    const counted: readonly IHumanFingerJoint[] = joints.map((joint) => ({ ...joint, get at() { return ++asked, joint.at; } }));
    const own: IHumanHandCreases = creaseHumanHands(bones, counted);
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    asked = 0;
    // A knee lies beside the hand, half a metre away.
    assert.isFalse(own.near({ x: 0.5, y: 0, z: 0.12 }, up));
    assert.equal(own.depth({ x: 0.5, y: 0, z: 0.12 }, up), 0);
    assert.equal(asked, 0);
    assert.isTrue(own.near({ x: -0.03, y: 0.008, z: 0.12 }, up));
    assert.isAbove(asked, 0);

    // The knuckles and their skin are asked the same way: one over a knuckle, one on the palm, one on the knee.
    const pale: Float32Array = blanchHumanKnuckles(
      counted, [-0.03, -0.01, 0.081, -0.02, 0.01, 0.07, 0.5, 0, 0.12], [0, -1, 0, 0, 1, 0, 0, 1, 0],
    );
    assert.closeTo(pale[0]!, 0.28 / 0.42, 1e-6);
    assert.deepEqual([...pale.slice(1)], [0, 0]);
  });

  test("measures each joint of the nearer hand once and keeps the same fold", (): void => {
    const left: IHumanFingerJoint[] = joints.map((joint) => ({
      ...joint, side: "left", at: { ...joint.at, x: joint.at.x - 0.4 },
    }));
    const visits: number[] = Array(joints.length + left.length).fill(0);
    const both: IHumanFingerJoint[] = [...joints, ...left].map((joint, index) => ({
      ...joint,
      get at(): IAutoMovieVector3 {
        visits[index] = visits[index]! + 1;
        return joint.at;
      },
    }));
    const folds: IHumanHandCreases = creaseHumanHands(bones, both);
    assert.deepEqual(visits, both.map(({ place }) => Number(place !== "knuckle")));
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    for (const z of [120, 121, 145]) {
      visits.fill(0);
      assert.equal(folds.depth({ x: -0.03, y: 0.008, z: z / 1000 }, up), read(-30, z, 1));
      // Only the nearest joint is read again for the curved line of its fold.
      assert.deepEqual(visits, both.map(({ side, place, finger }) => {
        if (side === "left" || place === "knuckle") return 0;
        return finger === 1 && place === (z === 145 ? "end" : "middle") ? 2 : 1;
      }));
    }
    for (const count of [32, 64]) {
      visits.fill(0);
      const positions: number[] = Array.from({ length: count }, () => [0.5, 0, 0.12]).flat();
      const normals: number[] = Array.from({ length: count }, () => [0, 1, 0]).flat();
      positions.push(-0.03, -0.01, 0.081, -0.02, 0.01, 0.07);
      normals.push(0, -1, 0, 0, 1, 0);
      const pale: Float32Array = blanchHumanKnuckles(both, positions, normals);
      assert.deepEqual(pale, blanchHumanKnuckles(joints, positions, normals));
      assert.closeTo(pale[count]!, 0.28 / 0.42, 1e-6);
      assert.equal(pale[count + 1], 0);
      // One read to box each knuckle, then two nearby points on the right and none on the left.
      assert.deepEqual(visits, both.map(({ side, place }) => place !== "knuckle" ? 0 : side === "right" ? 3 : 1));
    }
  });

  test("leaves a figure without hands bare", (): void => {
    assert.equal(creaseHumanHands([], []).depth({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), 0);
  });
});
