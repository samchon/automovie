import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MEASURE_PLANES } from "./HUMAN_MEASURE_PLANES";
import type { IHumanMeasurePlane } from "./IHumanMeasurePlane";

const SHOULDER: AutoMovieVector3Tuple = [170, 1290, 0];
/** An arm of two bones of 300 and 260 mm, held aside by an angle and bent forward by another. */
const armOf = (aside: number, bend: number): Record<string, AutoMovieVector3Tuple> => {
  const [out, fold]: number[] = [aside, bend].map((degrees) => degrees * Math.PI / 180);
  const elbow: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(SHOULDER, [300 * AutoMovieGeometryMath.sin(out!), -300 * AutoMovieGeometryMath.cos(out!), 0]);
  const lower: AutoMovieVector3Tuple = [260 * AutoMovieGeometryMath.sin(out!) * AutoMovieGeometryMath.cos(fold!), -260 * AutoMovieGeometryMath.cos(out!) * AutoMovieGeometryMath.cos(fold!), 260 * AutoMovieGeometryMath.sin(fold!)];
  return { leftUpperArm: SHOULDER, leftLowerArm: elbow, leftHand: AutoMovieGeometrySolidVector.add(elbow, lower) };
};
const LEG: Readonly<Record<string, AutoMovieVector3Tuple>> = { leftUpperLeg: [90, 880, 40], leftLowerLeg: [110, 470, 20], leftFoot: [120, 80, 0] };

const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((one, i) => Math.abs(one - expected[i]!) < 1e-9), `${actual.join(", ")} for ${expected.join(", ")}`);

describe("the planes of the measures", (): void => {
  test("take the armpit as far down the humerus as it lies under the joint of a hanging arm", (): void => {
    for (const aside of [0, 45]) {
      const joints: Record<string, AutoMovieVector3Tuple> = armOf(aside, 0);
      const { point, normal }: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, { axillaHeight: 1235 });
      near(AutoMovieGeometrySolidVector.sub(point, SHOULDER), AutoMovieGeometrySolidVector.scale(normal, 1290 - 1235));
      near(AutoMovieGeometrySolidVector.scale(normal, 300), AutoMovieGeometrySolidVector.sub(joints.leftLowerArm!, SHOULDER));
    }
  });

  test("count the heights of a person from the floor", (): void => {
    const lift = (joints: Readonly<Record<string, AutoMovieVector3Tuple>>): Record<string, AutoMovieVector3Tuple> =>
      Object.fromEntries(Object.entries(joints).map(([name, joint]) => [name, AutoMovieGeometrySolidVector.add(joint, [0, 200, 0])]));
    const stated = { axillaHeight: 1235, glutealFurrowHeight: 700, inseam: 640, midpatellaHeight: 450 } as const;
    const read = (joints: Readonly<Record<string, AutoMovieVector3Tuple>>, floor: number): readonly IHumanMeasurePlane[] => [
      HUMAN_MEASURE_PLANES.axillaryArmCircumference, HUMAN_MEASURE_PLANES.thighCircumference, HUMAN_MEASURE_PLANES.kneeCircumference, HUMAN_MEASURE_PLANES.inseam,
    ].map((plane) => plane({ joints, floor }, stated));
    const [on, over] = [read({ ...armOf(0, 0), ...LEG }, 0), read(lift({ ...armOf(0, 0), ...LEG }), 200)];
    on.forEach(({ point, normal }, i) => {
      near(AutoMovieGeometrySolidVector.add(point, [0, 200, 0]), over[i]!.point);
      near(normal, over[i]!.normal);
    });
  });

  test("halve the bend at the elbow and lie over the tip of the radius at the wrist", (): void => {
    const joints: Record<string, AutoMovieVector3Tuple> = armOf(20, 90);
    const { point, normal }: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.elbowCircumference({ joints });
    near(point, joints.leftLowerArm!);
    const [upper, lower]: AutoMovieVector3Tuple[] = [AutoMovieGeometrySolidVector.sub(joints.leftLowerArm!, SHOULDER), AutoMovieGeometrySolidVector.sub(joints.leftHand!, joints.leftLowerArm!)].map((bone) => AutoMovieGeometrySolidVector.unit(bone)!);
    near([AutoMovieGeometrySolidVector.dot(normal, upper!)], [AutoMovieGeometrySolidVector.dot(normal, lower!)]);
    near([AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.cross(upper!, lower!))], [0]);
    near(HUMAN_MEASURE_PLANES.wristCircumference({ joints }).point, AutoMovieGeometrySolidVector.sub(joints.leftHand!, AutoMovieGeometrySolidVector.scale(lower!, 1.5)));
  });

  test("lie across the heads of the long bones of a hand and a foot, square to the palm and to the floor", (): void => {
    // A flat hand that hangs down with its palm to the body, and a foot whose toes point ahead.
    const joints: Record<string, AutoMovieVector3Tuple> = {
      leftHand: [0, 0, 0], leftIndexProximal: [0, -90, 30], leftMiddleProximal: [0, -95, 5], leftLittleProximal: [0, -75, -40],
      leftHalluxProximal: [60, 20, 150], leftToe5Proximal: [125, 12, 120],
    };
    const hand: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.handCircumference({ joints });
    near([hand.normal[0], AutoMovieGeometrySolidVector.dot(hand.normal, AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!))], [0, 0]);
    near(hand.point, [0, -0.874 * 95, 0.874 * 5]);
    const foot: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.ballOfFootCircumference({ joints });
    near([foot.normal[1], 65 * foot.normal[0] - 30 * foot.normal[2]], [0, 0]);
    near(foot.point, [92.5, 16, 135]);
  });

  test("tape the thigh at the fold of the buttock, and under the crotch where that lies lower", (): void => {
    for (const [glutealFurrowHeight, height] of [[700, 700], [760, 720]] as const) {
      const { point, normal }: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.thighCircumference({ joints: LEG }, { glutealFurrowHeight, inseam: 640 });
      near(normal, [0, 1, 0]);
      const share: number = (880 - height) / 410;
      near(point, [90 + 20 * share, height, 40 - 20 * share]);
    }
  });

  test("measure the limb of the side that is told", (): void => {
    const joints: Record<string, AutoMovieVector3Tuple> = { rightUpperArm: [-170, 1290, 0], rightLowerArm: [-170, 990, 0] };
    near(HUMAN_MEASURE_PLANES.upperArmCircumference({ joints, side: "right" }).point, [-170, 1140, 0]);
  });
});
