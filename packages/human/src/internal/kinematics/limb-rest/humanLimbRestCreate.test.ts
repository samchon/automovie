import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanBodySources } from "../../body-anatomy/IHumanBodySources";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import { resolveHumanPosture } from "../../body-anatomy/posture/resolveHumanPosture";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanLimbRest } from "../IHumanLimbRest";
import { humanLimbRestCreate } from "./humanLimbRestCreate";

function lengthOf(v: readonly number[]): number {
  return AutoMovieGeometryMath.hypot(v[0]!, v[1]!, v[2]!);
}

const mirrored = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean =>
  a[0] === b[0] && a[1] === b[1] && a[2] === -b[2];

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanLimbRestCreate of the %s", (_name, { params }) => {
  const ORIGINAL: IHumanBodySources.IOriginal = humanBodyLawPrepareSources(params);
  const INPUT: IHumanLimbRest.IInput = {
    arms: ORIGINAL.limbs.arms,
    feet: ORIGINAL.limbs.feet,
    legs: ORIGINAL.limbs.legs,
    sex: ORIGINAL.measures.sex,
    shoulder: ORIGINAL.shoulder,
    hipForward: ORIGINAL.measures.hipForward,
    posture: HUMAN_POSTURE_A,
  };
  const rest: IHumanLimbRest.IOutput = humanLimbRestCreate(INPUT);

  test("returns the same record for a side again", () => {
    assert.strictEqual(rest.arm("left"), rest.arm("left"));
    assert.strictEqual(rest.leg("right"), rest.leg("right"));
  });

  test("hangs the arm from the given shoulder joint", () => {
    assert.deepEqual(rest.arm("left").bones.shoulder, INPUT.shoulder.glenohumeral);
  });

  test("reflects the right side's joints across the median plane", () => {
    const [left, right] = [rest.arm("left"), rest.arm("right")];
    assert.ok(mirrored(left.bones.shoulder, right.bones.shoulder));
    assert.ok(mirrored(left.bones.elbow, right.bones.elbow));
    assert.ok(mirrored(left.bones.wrist, right.bones.wrist));
    // The legs of a person with unequal ankles stand apart unequally.
    const even: IHumanLimbRest.IOutput =
      humanLimbRestCreate({ ...INPUT, feet: { ...INPUT.feet, right: INPUT.feet.left } });
    const [hip, other] = [even.leg("left"), even.leg("right")];
    assert.ok(mirrored(hip.hip, other.hip));
    assert.ok(mirrored(hip.knee, other.knee));
    assert.ok(mirrored(hip.ankle, other.ankle));
  });

  test("hangs the elbow below the shoulder and the wrist below the elbow", () => {
    const { shoulder, elbow, wrist } = rest.arm("left").bones;
    assert.ok(elbow[1] < shoulder[1] && wrist[1] < elbow[1]);
  });

  test("both elbow planes face forward with clearance below and outside the shoulder", () => {
    for (const side of ["left", "right"] as const) {
      const { bones: { shoulder, elbow, wrist }, hand } = rest.arm(side);
      const upper = elbow.map((v, i) => v - shoulder[i]!);
      const lower = wrist.map((v, i) => v - elbow[i]!);
      const dot = upper.reduce((s, v, i) => s + v * lower[i]!, 0);
      const projection = dot / upper.reduce((sum, n) => sum + n * n, 0);
      const flexion = lower.map((v, i) => v - projection * upper[i]!);
      assert.ok(upper[1]! < 0 && (side === "left" ? upper[2]! > 0 : upper[2]! < 0));
      assert.ok(dot > 0 && flexion[0]! > 0);
      // Roundoff when subtracting projected vectors in millimetres.
      assert.ok(AutoMovieGeometryMath.hypot(flexion[1]!, flexion[2]!) <= 1e-10);
      // A straight wrist keeps metacarpal III on the elbow-to-wrist line
      // and the radial side forward, with the palms facing each other.
      const { Index, Middle, Little } = hand.fingers;
      const metacarpal = Middle.centres[0]!.map((v, i) => v - wrist[i]!);
      const length = lengthOf(metacarpal);
      assert.ok(length > 0 && Index.centres[0]![0] > Little.centres[0]![0]);
      // The bent finger leaves the line of the hand toward the palm.
      const finger = Middle.centres[3]!.map((v, i) => v - Middle.centres[0]![i]!);
      const along = finger.reduce((s, v, i) => s + v * metacarpal[i]!, 0) / (length * length);
      const palmar = finger[2]! - along * metacarpal[2]!;
      assert.ok(side === "left" ? palmar < 0 : palmar > 0);
      assert.ok(lengthOf(metacarpal.map((v, i) =>
        v - length * lower[i]! / lengthOf(lower),
      )) <= 1e-10);
    }
  });

  test("stands the leg's hip above its knee and its knee above its ankle", () => {
    const leg = rest.leg("left");
    assert.ok(leg.hip[1] > leg.knee[1] && leg.knee[1] > leg.ankle[1]);
  });

  test("stands the hip and the knee of each leg at the given heights", () => {
    const legs = {
      left: { hip: 1.05 * INPUT.legs.left.hip, knee: 0.95 * INPUT.legs.left.knee },
      right: { hip: 1.02 * INPUT.legs.right.hip, knee: 0.98 * INPUT.legs.right.knee },
    };
    const other: IHumanLimbRest.IOutput = humanLimbRestCreate({ ...INPUT, legs });
    for (const side of ["left", "right"] as const)
      assert.deepEqual([other.leg(side).hip[1], other.leg(side).knee[1]], [legs[side].hip, legs[side].knee]);
  });

  test("turns the same bones in every posture and leaves the shoulders and hips where they are", () => {
    const lengths = (limbs: IHumanLimbRest.IOutput): number[] => (["left", "right"] as const).flatMap((side) => {
      const { bones: { shoulder, elbow, wrist }, hand } = limbs.arm(side);
      const { hip, knee, ankle } = limbs.leg(side);
      return [
        [shoulder, elbow, wrist], [hip, knee, ankle],
        ...[hand.thumb, ...Object.values(hand.fingers)].map(({ centres }) => centres),
      ].flatMap((chain) => chain.slice(1).map((p, i) => lengthOf(p.map((v, k) => v - chain[i]![k]!))));
    });
    const drawn: number[] = lengths(rest);
    for (const base of ["t", "anatomical"] as const) {
      const other: IHumanLimbRest.IOutput = humanLimbRestCreate({ ...INPUT, posture: resolveHumanPosture({ base }) });
      // A nanometre in millimetres.
      lengths(other).forEach((value, i) => assert.ok(Math.abs(value - drawn[i]!) <= 1e-6, `${base} ${i}`));
      assert.deepEqual(other.arm("left").bones.shoulder, rest.arm("left").bones.shoulder);
      assert.deepEqual(other.leg("right").hip, rest.leg("right").hip);
      assert.ok(Math.abs(other.leg("left").ankle[2] - other.leg("left").hip[2]) <= 1e-9);
    }
  });

  test("stands both hips at the stated forward place", () => {
    const observed = humanLimbRestCreate({ ...INPUT, hipForward: 25 });
    for (const side of ["left", "right"] as const) {
      assert.equal(observed.leg(side).hip[0], 25);
      assert.equal(observed.leg(side).hip[1], rest.leg(side).hip[1]);
    }
  });
});
