import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import type { IMotionHumanPerson } from "../../internal/test/people/IMotionHumanPerson";
import { F_AVERAGE } from "../../internal/test/people/F_AVERAGE";
import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";
import { AutoMovieHumanSurfaceOperations as Surface } from "../../kinematics/skeleton/AutoMovieHumanSurfaceOperations";
import { AutoMovieHumanCanonicalBody } from "./AutoMovieHumanCanonicalBody";

/**
 * The solids of a body reach the measures that they were built from.
 *
 * Scenarios:
 *
 * 1. The average man and woman, and the woman with a left foot 8 percent
 *    broader or 5 percent longer: the hulls of each foot and its toes span the
 *    stated length and breadth, the sole stands on the floor with nothing below
 *    it, and the measure of the body reads the stated breadth. A changed foot
 *    changes alone.
 * 2. A stated breadth between the acromia orders the span of the shoulder joints
 *    and the width of the chest, and leaves the path across the back unchanged.
 * 3. The head reaches from the tip of the jaw to the crown.
 */
describe("AutoMovieHumanCanonicalBody", (): void => {
  test("a foot spans its stated length and breadth and rests above the floor", (): void => {
    const variants: [name: string, person: IMotionHumanPerson, change?: (feet: IFeet) => void][] = [
      ["m-average", M_AVERAGE],
      ["f-average", F_AVERAGE],
      ["f-broad-left", F_AVERAGE, (feet: IFeet): void => void (feet.left.footBreadth *= 1.08)],
      ["f-long-left", F_AVERAGE, (feet: IFeet): void => void (feet.left.footLength *= 1.05)],
    ];
    for (const [name, person, change] of variants) {
      const params: IAutoMovieHumanParameters = structuredClone(person.params);
      const feet: IFeet = params.extremities!.feet!;
      change?.(feet);
      const body: IAutoMovieHumanCanonicalBody.IBody = AutoMovieHumanCanonicalBody.prepare(params, { id: name, mass: person.mass });
      const breadths: number[] = [];
      const lengths: number[] = [];
      for (const side of ["left", "right"] as const) {
        const label: string = `${name} ${side}`;
        const hull: IAutoMovieVector3[] = hullOf(body, [`${side}Foot`, `${side}Toes`]);
        const lowest: number = Math.min(...hull.map(({ y }): number => y));
        // The sole lies on the floor itself, so only its round-off may fall below.
        assert.ok(lowest >= -ROUND_OFF, `${label} foot ${lowest} m stays out of the floor at rest`);
        const sole: number = Math.min(...hullOf(body, [`${side}Foot`]).map(({ y }): number => y));
        assert.ok(Math.abs(sole) < ROUND_OFF, `${label} sole ${sole} m stands on the floor at rest`);

        // Both feet point straight ahead: x is left and z forward.
        const length: number = feet[side].footLength / 1000;
        lengths.push(span(hull.map(({ z }): number => z)));
        assert.ok(Math.abs(lengths.at(-1)! - length) < FLOAT32_MARGIN, `${label} length ${lengths.at(-1)} m is ${length} m`);
        const breadth: number = feet[side].footBreadth / 1000;
        breadths.push(span(hull.map(({ x }): number => x)));
        assert.ok(Math.abs(breadths.at(-1)! - breadth) <= METHOD * breadth, `${label} breadth ${breadths.at(-1)} m is ${breadth} m`);
      }
      const measured: number = Surface.measureHumanoidBodyWithSurfaces(body.skeleton, body.profile).measure.footBreadth;
      const mean: number = (feet.left.footBreadth + feet.right.footBreadth) / 2000;
      assert.ok(Math.abs(measured - mean) <= METHOD * mean, `${name} measure ${measured} m reads the input breadth ${mean} m`);
      if (name === "f-broad-left")
        assert.ok(breadths[0]! - breadths[1]! >= 0.06 * (feet.right.footBreadth / 1000), `${name} broader left foot widens alone: ${breadths[0]} m and ${breadths[1]} m`);
      if (name === "f-long-left")
        assert.ok(lengths[0]! - lengths[1]! >= 0.04 * (feet.right.footLength / 1000), `${name} longer left foot lengthens alone`);
    }
  });

  test("an unmeasured shoulder path follows both acromia and the back neck point", (): void => {
    const params = structuredClone(M_AVERAGE.params);
    const anatomy = params.body.anatomy;
    delete anatomy.acrossBackShoulderWidth;
    anatomy.biacromialBreadth = 400;
    anatomy.acromialHeight = 1400;
    anatomy.cervicaleHeight = 1400;
    assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, 400);
    anatomy.biacromialBreadth = 360;
    anatomy.cervicaleHeight = 1475;
    // Both half spans are 75-180-195 right triangles.
    assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, 390);
    anatomy.acrossBackShoulderWidth = 415;
    assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, 415);
  });

  test("a biacromial breadth orders the shoulder joints and the chest and leaves the across-back input", (): void => {
    const resolved = AutoMovieHumanBodyAnatomy.resolve(M_AVERAGE.params);
    const spans: number[] = [];
    const widths: number[] = [];
    for (const offset of [-40, 0, 40]) {
      const params: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
      params.body.anatomy!.biacromialBreadth = resolved.biacromialBreadth + offset;
      params.body.anatomy!.acrossBackShoulderWidth = resolved.acrossBackShoulderWidth;
      assert.equal(AutoMovieHumanBodyAnatomy.resolve(params).acrossBackShoulderWidth, resolved.acrossBackShoulderWidth);
      const body: IAutoMovieHumanCanonicalBody.IBody = AutoMovieHumanCanonicalBody.prepare(params, { id: `m-average ${offset} mm`, mass: M_AVERAGE.mass });
      const { bones } = AutoMovieHumanCanonicalBody.display(body);
      spans.push(bone(bones, "leftUpperArm").position[2] - bone(bones, "rightUpperArm").position[2]);
      widths.push(span(hullOf(body, ["chest"]).map(({ x }): number => x)));
    }
    assert.ok(spans[0]! < spans[1]! && spans[1]! < spans[2]!, `shoulder joint spans ${spans}`);
    assert.ok(widths[0]! < widths[1]! && widths[1]! < widths[2]!, `chest widths ${widths}`);
  });

  test("the head reaches from the tip of the jaw to the crown", (): void => {
    for (const [name, person] of [["m-average", M_AVERAGE], ["f-average", F_AVERAGE]] as const) {
      const body: IAutoMovieHumanCanonicalBody.IBody = AutoMovieHumanCanonicalBody.prepare(person.params, { id: name, mass: person.mass });
      const { bones } = AutoMovieHumanCanonicalBody.display(body);
      const heights: number[] = hullOf(body, ["head"]).map(({ y }): number => y);
      assert.ok(Math.abs(Math.min(...heights) - bone(bones, "jaw").tip![1]) < FLOAT32_MARGIN, `${name} chin`);
      assert.ok(Math.abs(Math.max(...heights) - bone(bones, "head").tip![1]) < FLOAT32_MARGIN, `${name} crown`);
    }
  });
});

/** Round-off of a few additions on metre-scale values. */
const ROUND_OFF: number = 1e-12;

/** The two feet of a person's parameters. */
type IFeet = NonNullable<NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"]>;

function bone(bones: readonly IAutoMovieHumanBindBone[], id: string): IAutoMovieHumanBindBone {
  return bones.find((entry: IAutoMovieHumanBindBone): boolean => entry.bone === id)!;
}

/** The points of the hulls of some segments at rest, in the canonical frame. */
function hullOf(body: IAutoMovieHumanCanonicalBody.IBody, bones: readonly string[]): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const segment of body.profile.segments) {
    if (!bones.includes(segment.bone)) continue;
    for (const shape of segment.shapes)
      if (shape.kind === "hull")
        for (const p of shape.points)
          points.push(
            AutoMovieGeometryVector3.add(
              segment.neutral.position,
              AutoMovieGeometryQuaternion.rotateVector(
                segment.neutral.rotation,
                AutoMovieGeometryVector3.add(shape.transform.position, AutoMovieGeometryQuaternion.rotateVector(shape.transform.rotation, p)),
              ),
            ),
          );
  }
  return points;
}

function span(values: readonly number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/* Ten micrometres allow single-precision vertices for bodies below 2 m. */
const FLOAT32_MARGIN: number = 1e-5;

/*
 * The polygon forefoot's share of breadth error: its toe roots are joint
 * centres inside the skin and carry round-girth radii, where the input breadth
 * is read across the skin.
 */
const METHOD: number = 0.025;
