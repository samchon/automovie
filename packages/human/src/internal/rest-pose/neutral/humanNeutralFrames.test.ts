import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanNeutralFrames } from "./humanNeutralFrames";

const TOLERANCE: number = 1e-12;

describe("humanNeutralFrames", () => {
  const joints: IAutoMovieHumanJointCentres.IJoint[] = [
    joint("hips", null, [0, 900, 0], [0, 1000, 0], null),
    joint("leftUpperLeg", "hips", [0, 900, 100], [30, 500, 120], null),
    joint("head", "hips", [0, 1500, 0], [0, 1600, 0], [0, 1700, 0]),
  ];
  const frames: IAutoMovieHumanNeutral.IFrame[] = humanNeutralFrames(joints);

  test("gives one frame per bone in the skeleton's order, from its centre to its tip or the point it points to", () => {
    assert.deepEqual(
      frames.map((f: IAutoMovieHumanNeutral.IFrame): [string, string | null, AutoMovieVector3Tuple, AutoMovieVector3Tuple] => [
        f.bone,
        f.parent,
        f.centre,
        f.end,
      ]),
      [
        ["hips", null, [0, 900, 0], [0, 1000, 0]],
        ["leftUpperLeg", "hips", [0, 900, 100], [30, 500, 120]],
        ["head", "hips", [0, 1500, 0], [0, 1700, 0]],
      ],
    );
  });

  test("runs each bone's twist along its segment, square to its flexion and abduction", () => {
    for (const [k, joint] of joints.slice(0, 2).entries()) {
      const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(joint.toward, joint.position);
      const frame: IAutoMovieHumanNeutral.IFrame | undefined = frames[k];
      assert.ok(frame !== undefined, joint.bone);
      const { flexion, abduction, twist } = frame.axes;
      near([Math.abs(AutoMovieEngineSolidVector.dot(twist, d)) / Math.hypot(...d)], [1]);
      near([AutoMovieEngineSolidVector.dot(flexion, twist), AutoMovieEngineSolidVector.dot(abduction, twist), AutoMovieEngineSolidVector.dot(flexion, abduction)], [0, 0, 0]);
      near([Math.hypot(...flexion), Math.hypot(...abduction)], [1, 1]);
    }
  });

  test("flexes the trunk forward, its flexion axis lateral", () => {
    // Flexion turns the hips' up direction toward the front, about -z.
    near(frames[0]?.axes.flexion ?? [], [0, 0, -1]);
  });
});

function joint(
  bone: string,
  parent: string | null,
  position: AutoMovieVector3Tuple,
  toward: AutoMovieVector3Tuple,
  tip: AutoMovieVector3Tuple | null,
): IAutoMovieHumanJointCentres.IJoint {
  return { bone, parent, position, toward, tip, radius: 10 };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
