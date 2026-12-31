import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMANOID_JOINT_AXES } from "../humanoid-rom/HUMANOID_JOINT_AXES";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanDigitBone } from "./IHumanDigitBone";
import { humanDigitAxes } from "./humanDigitAxes";

type IPoint = readonly [number, number, number];

/** One digit of both hands, whose bones all point the same way on each side. */
function digit(name: string, joints: readonly string[], [x, y, z]: IPoint): readonly IHumanDigitBone[] {
  return (["left", "right"] as const).flatMap((side) => joints.map((joint, i): IHumanDigitBone => ({
    bone: `${side}${name}${joint}`, parent: i === 0 ? `${side}Hand` : `${side}${name}${joints[i - 1]}`,
    rest: { translation: { x: side === "left" ? x : -x, y, z } },
  })));
}

const FINGER: readonly string[] = ["Proximal", "Intermediate", "Distal"];
const THUMB: readonly string[] = ["Metacarpal", "Proximal", "Distal"];

/** Way in which a clinical value carries the end of a bone at first. */
function carried(bone: string, axes: IHumanJointAxes, along: IAutoMovieVector3, name: "flexion" | "abduction"): IAutoMovieVector3 {
  const sign: number = HUMANOID_REST_FRAMES[bone]?.[name]?.sign ?? 1;
  return AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.scale(axes[name], sign), along);
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  assert.ok(AutoMovieGeometryVector3.distance(a, b) < 1e-12, `${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
}

describe("humanDigitAxes", (): void => {
  test("a finger that points straight out has the axes of the shared table", (): void => {
    for (const name of ["Index", "Middle", "Ring", "Little"])
      for (const [bone, axes] of humanDigitAxes(digit(name, FINGER, [0.03, 0, 0]))) {
        const table: IHumanJointAxes = HUMANOID_JOINT_AXES[bone]!;
        for (const axis of ["flexion", "abduction", "twist"] as const) near(axes[axis], table[axis]);
      }
  });

  test("each digit turns along its bone and bends square to it, as a mirror image on the other side", (): void => {
    const ways: readonly (readonly [string, readonly string[], IPoint])[] = [
      ["Thumb", THUMB, [0.02, -0.01, 0.03]], ["Index", FINGER, [0.04, -0.002, 0.01]], ["Little", FINGER, [0.03, 0.001, -0.012]],
    ];
    for (const [name, joints, way] of ways) {
      const bones: readonly IHumanDigitBone[] = digit(name, joints, way);
      const axes: ReadonlyMap<string, IHumanJointAxes> = humanDigitAxes(bones);
      for (const { bone, rest } of bones) {
        const own: IHumanJointAxes = axes.get(bone)!;
        const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(rest.translation);
        assert.ok(Math.abs(Math.abs(AutoMovieGeometryVector3.dot(own.twist, along)) - 1) < 1e-12);
        for (const [a, b] of [[own.flexion, own.abduction], [own.abduction, own.twist], [own.twist, own.flexion]] as const)
          assert.ok(Math.abs(AutoMovieGeometryVector3.dot(a, b)) < 1e-12);
        if (bone.startsWith("right")) continue;
        const other: string = `right${bone.slice("left".length)}`;
        for (const axis of ["flexion", "abduction"] as const) {
          const { x, y, z } = carried(bone, own, along, axis);
          near(carried(other, axes.get(other)!, { ...along, x: -along.x }, axis), { x: -x, y, z });
        }
      }
    }
  });

  test("fingers close down on the palm and the thumb's outer joints close across it", (): void => {
    const out: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const finger: IAutoMovieVector3 = carried("leftIndexProximal",
      humanDigitAxes(digit("Index", FINGER, [0.04, 0, 0])).get("leftIndexProximal")!, out, "flexion");
    near(finger, { x: 0, y: -1, z: 0 });
    const thumb: ReadonlyMap<string, IHumanJointAxes> = humanDigitAxes(digit("Thumb", THUMB, [0.04, 0, 0]));
    near(carried("leftThumbMetacarpal", thumb.get("leftThumbMetacarpal")!, out, "flexion"), finger);
    // The fingers lie behind the thumb, and the palm below.
    const { y, z }: IAutoMovieVector3 = carried("leftThumbDistal", thumb.get("leftThumbDistal")!, out, "flexion");
    assert.ok(z < y && y < 0);
  });

  test("a joint without the next one reads the way of its own bone", (): void => {
    const way: IPoint = [0.03, -0.004, 0.02];
    const whole: readonly IHumanDigitBone[] = digit("Middle", FINGER, way);
    const [bone] = whole;
    const [x, y, z] = way;
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x, y, z });
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const rotation = AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(up, along)))(AutoMovieGeometryMath.acos(along.y) * 180 / Math.PI);
    const alone = humanDigitAxes([{ ...bone!, anatomicalToRest: { rotation } }]).get(bone!.bone)!;
    const among = humanDigitAxes(whole).get(bone!.bone)!;
    for (const axis of ["flexion", "abduction", "twist"] as const) near(alone[axis], among[axis]);
  });

  test("other bones, and digits without a level hinge, have no axes of their own", (): void => {
    const way: IPoint = [0, 0.03, 0];
    assert.equal(humanDigitAxes(digit("Index", FINGER, way)).size, 0);
    assert.equal(humanDigitAxes(digit("Index", FINGER, [0, 0, 0])).size, 0);
    assert.equal(humanDigitAxes([{ bone: "leftHand", parent: "leftLowerArm", rest: { translation: { x: 1, y: 0, z: 0 } } }]).size, 0);
  });
});
