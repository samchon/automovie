import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBend,
  AutoMovieMotionHumanPosture,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

/**
 * `AutoMovieMotionHumanBend`'s hints keep the body's symmetry and frame, and
 * `turn` rotates a place about the shoulder-to-wrist line.
 *
 * Scenarios, on the average man:
 *
 * 1. The left and right hints of every arm preset mirror across the midline:
 *    x negated about the root, y and z equal.
 * 2. Moving the root by a vector moves a hint by it; facing 90 degrees maps the
 *    facing-0 offset (x, y, z) to (z, y, -x).
 * 3. `turn` by 90 degrees about a line along +Z carries a +Y radius of 0.2 m to
 *    -X; a full turn and a turn undone come back; a place on the line is kept.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the mirror and frame relations and the turn's cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner's prepareArm and prepareTurn on the stored body.
 * @evidence contracts/development/testing.md#independent-expectations The mirror and the quarter-turn map are body symmetry and a yaw rotation by hand; the turn's results are axis-aligned points stated by hand.
 */
describe("bend hint", () => {
  /** Rounding of one rotation and one sum in binary64, metres. */
  const ROUNDING: number = 1e-12;

  test("arm hints mirror across the midline and follow the root and heading, and turn rotates about the arm line", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const origin: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
    };

    // 1. Mirror across the midline, when the rig's shoulders mirror.
    const left: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
    const right: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;
    assert.ok(
      nclose(left.x, -right.x, ROUNDING) &&
        nclose(left.y, right.y, ROUNDING) &&
        nclose(left.z, right.z, ROUNDING),
      "the fixture's shoulders mirror",
    );
    for (const name of AutoMovieMotionHumanBend.ARMS as readonly IAutoMovieMotionHumanBend.Arm[]) {
      const a: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareArm(
        body,
        "left",
        name,
      )(origin);
      const b: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareArm(
        body,
        "right",
        name,
      )(origin);
      assert.ok(
        vclose(a, { x: -b.x, y: b.y, z: b.z }, ROUNDING),
        `the two arms' ${name} hints mirror`,
      );
    }

    // 2. The root carries, the heading turns.
    const shift: IAutoMovieVector3 = { x: 1.5, y: -0.25, z: 3 };
    const akimbo = AutoMovieMotionHumanBend.prepareArm(body, "left", "akimbo");
    const atZero: IAutoMovieVector3 = akimbo(origin);
    assert.ok(
      vclose(
        akimbo({ root: shift, yaw: 0 }),
        AutoMovieEngineVector3.add(atZero, shift),
        ROUNDING,
      ),
      "the root moves the hint with it",
    );
    assert.ok(
      vclose(
        akimbo({ root: origin.root, yaw: 90 }),
        { x: atZero.z, y: atZero.y, z: -atZero.x },
        1e-9,
      ),
      "facing 90 turns (x, y, z) to (z, y, -x)",
    );

    // 3. Turning about the shoulder-to-wrist line; the shoulder is read by
    // forward kinematics of the posture the turn reads.
    const standing: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: body.measure.hipHeight, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(standing),
    )[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    const props: IAutoMovieMotionHumanBend.ISolve = {
      body,
      posture: standing,
      side: "left",
      point: AutoMovieEngineVector3.add(shoulder, { x: 0, y: 0, z: 0.5 }),
    };
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(shoulder, {
      x: 0,
      y: 0,
      z: 0.25,
    });
    const hint: IAutoMovieVector3 = AutoMovieEngineVector3.add(middle, {
      x: 0,
      y: 0.2,
      z: 0,
    });
    const turn = AutoMovieMotionHumanBend.prepareTurn(props)(props);
    assert.ok(
      vclose(
        turn(hint, 90),
        AutoMovieEngineVector3.add(middle, { x: -0.2, y: 0, z: 0 }),
        1e-9,
      ),
      "a quarter turn carries +Y to -X",
    );
    assert.ok(vclose(turn(hint, 360), hint, 1e-9), "a whole turn comes back");
    assert.ok(
      vclose(turn(turn(hint, -30), 30), hint, 1e-9),
      "a turn undone comes back",
    );
    assert.ok(vclose(turn(middle, 40), middle, 0), "the line is kept");
  });
});
