import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FIT_VARIABLES_BODY } from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import type { IContact } from "./IContact";
import type { IPin } from "./IPin";
import { movables } from "./movables";

describe("movables", () => {
  // `movables` reads only the window's part and each limb's bones and opening.
  function window(
    by: IAutoMovieMotionHumanBalance.Part,
  ): NonNullable<IAutoMovieMotionHumanBalance.Window> {
    return { by } as NonNullable<IAutoMovieMotionHumanBalance.Window>;
  }
  function contact(
    limb: readonly AutoMovieHumanoidBone[],
    open: (ratio: number) => boolean,
  ): IContact {
    return { limb, open } as IContact;
  }
  function pin(limb: readonly AutoMovieHumanoidBone[]): IPin {
    return { limb, target: () => ({}) as never };
  }
  function on(
    bones: readonly AutoMovieHumanoidBone[],
  ): IAutoMovieMotionHumanJacobian.IVariable[] {
    return HUMAN_FIT_VARIABLES_BODY.filter(
      (variable: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
        variable.kind === "angle" && bones.includes(variable.bone),
    );
  }

  test("moves the pelvis's place alone for a hips window with nothing held", () => {
    const moved = movables(window("hips"), [], []);
    assert.deepEqual(
      moved.map(({ variable }) => variable),
      HUMAN_FIT_VARIABLES_BODY.filter(({ kind }) => kind === "place"),
    );
    assert.ok(moved.every(({ open }) => open(0) && open(1)));
  });

  test("moves the lumbar joint alone for a trunk window with nothing held", () => {
    const moved = movables(window("trunk"), [], []);
    assert.deepEqual(
      moved.map(({ variable }) => variable),
      on(["spine"]),
    );
    assert.ok(moved.every(({ open }) => open(0.5)));
  });

  test("always moves a pinned limb's joints", () => {
    const arm: readonly AutoMovieHumanoidBone[] = [
      "leftUpperArm",
      "leftLowerArm",
      "leftHand",
    ];
    const moved = movables(window("trunk"), [], [pin(arm)]);
    assert.deepEqual(
      moved.map(({ variable }) => variable),
      on(["spine", ...arm]),
    );
    assert.ok(moved.every(({ open }) => open(0) && open(1)));
  });

  test("moves a contact limb's joints only while one of its contacts is open", () => {
    const leg: readonly AutoMovieHumanoidBone[] = [
      "rightUpperLeg",
      "rightLowerLeg",
      "rightFoot",
    ];
    const moved = movables(
      window("hips"),
      [
        contact(leg, (ratio: number): boolean => ratio < 0.25),
        contact(leg, (ratio: number): boolean => ratio > 0.75),
      ],
      [],
    );
    const joints = moved.filter(({ variable }) => variable.kind === "angle");
    assert.deepEqual(
      joints.map(({ variable }) => variable),
      on(leg),
    );
    for (const { open } of joints) {
      assert.equal(open(0), true);
      assert.equal(open(0.5), false);
      assert.equal(open(1), true);
    }
  });
});
