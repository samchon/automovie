import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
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
 * `AutoMovieMotionHumanBend`'s closed-form hints: an elbow preset is the
 * shoulder's rest place plus its shares of the upper arm, carried by the
 * posture's heading and root; a knee's hint is a metre ahead of the rest knee
 * along the foot's heading, splayed outward; `turn` rotates a place about the
 * shoulder-to-wrist line by Rodrigues' formula.
 *
 * Scenarios, on the average man:
 *
 * 1. Every preset of `ARMS` at the origin facing 0 degrees is the rest shoulder
 *    plus (side × out, up, forward) upper-arm lengths; `hang` is `arm`'s
 *    `hang`, and `out` widens it by that share.
 * 2. The left and right hints of one preset mirror across the midline: x
 *    negated about the root, y and z equal.
 * 3. Moving the root by a vector moves every hint by it; facing 90 degrees maps
 *    the facing-0 offset (x, y, z) to (z, y, −x).
 * 4. A knee's hint at (1, 0, 2) facing 90 is a metre along +X from the placed
 *    rest knee; splayed 20 degrees it swings to 110 on the left and 70 on the
 *    right; `prepareKnee` reads the same point after the heading changes.
 * 5. `turn` by 90 degrees about a line along +Z carries a +Y radius of 0.2 m to
 *    −X; a full turn and a turn undone come back; a place on the line is kept.
 * 6. The same call twice gives the same point to the bit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the preset closed form, the mirror and frame relations, the knee hint, the turn and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner's arm, hang, knee, prepareKnee and turn on the stored body.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is recomputed from the body's rest places and upper-arm length, a yaw rotation by hand, or Rodrigues' formula on axis-aligned vectors.
 */
describe("bend hint", () => {
  /** Rounding of one rotation and one sum in binary64, metres. */
  const ROUNDING: number = 1e-12;

  test("`AutoMovieMotionHumanBend`'s closed-form hints: an elbow preset is the shoulder's rest place plus its shares of the upper arm, carried by the posture's heading and root; a knee's hint is a metre ahead of the rest knee along the foot's heading, splayed outward; `turn` rotates a place about the shoulder-to-wrist line by Rodrigues' formula", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const length: number = body.measure.upperArm;
    const origin: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
    };
    function preset(
      side: AutoMovieHumanSide,
      shares: IAutoMovieMotionHumanBend.IShares,
    ): IAutoMovieVector3 {
      const shoulder: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!;
      return {
        x: shoulder.x + (side === "left" ? 1 : -1) * shares.out * length,
        y: shoulder.y + shares.up * length,
        z: shoulder.z + shares.forward * length,
      };
    }

    // 1. The closed form of every preset.
    assert.ok(AutoMovieMotionHumanBend.ARMS.every(
        (name: IAutoMovieMotionHumanBend.Arm): boolean =>
          (["left", "right"] as const).every(
            (side: AutoMovieHumanSide): boolean =>
              vclose(
                AutoMovieMotionHumanBend.prepareArm(body, side, name)(origin),
                preset(side, AutoMovieMotionHumanBend.ARM[name]),
                ROUNDING,
              ),
          ),
      ), "every preset is the shoulder plus its shares of the upper arm");
    const hang: IAutoMovieMotionHumanBend.IShares = AutoMovieMotionHumanBend.ARM.hang;
    assert.ok(vclose(
        AutoMovieMotionHumanBend.prepareHang(body, "left")(origin),
        AutoMovieMotionHumanBend.prepareArm(body, "left", "hang")(origin),
        0,
      ) &&
        vclose(
          AutoMovieMotionHumanBend.prepareHang(body, "right", 0.25)(origin),
          preset("right", { ...hang, out: hang.out + 0.25 }),
          ROUNDING,
        ), "hang is arm's hang, and out widens it by its share");

    // 2. Mirror across the midline, when the rig's shoulders mirror.
    const left: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
    const right: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;
    const mirrored: boolean =
      nclose(left.x, -right.x, ROUNDING) &&
      nclose(left.y, right.y, ROUNDING) &&
      nclose(left.z, right.z, ROUNDING);
    assert.ok(mirrored &&
        AutoMovieMotionHumanBend.ARMS.every((name: IAutoMovieMotionHumanBend.Arm): boolean => {
          const a: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareArm(body, "left", name)(origin);
          const b: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareArm(body, "right", name)(origin);
          return vclose(a, { x: -b.x, y: b.y, z: b.z }, ROUNDING);
        }), "the fixture's shoulders mirror, and so do the two arms' hints");

    // 3. The root carries, the heading turns.
    const shift: IAutoMovieVector3 = { x: 1.5, y: -0.25, z: 3 };
    const akimbo = AutoMovieMotionHumanBend.prepareArm(body, "left", "akimbo");
    const atZero: IAutoMovieVector3 = akimbo(origin);
    assert.ok(vclose(
        akimbo({ root: shift, yaw: 0 }),
        AutoMovieEngineVector3.add(atZero, shift),
        ROUNDING,
      ) &&
        vclose(
        akimbo({ root: origin.root, yaw: 90 }),
          { x: atZero.z, y: atZero.y, z: -atZero.x },
          1e-9,
        ), "the root moves the hint with it, and facing 90 turns (x, y, z) to (z, y, -x)");

    // 4. The knee's hint.
    const placed: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
      root: { x: 1, y: 0, z: 2 },
      yaw: 90,
    };
    function ahead(
      posture: typeof placed,
      side: AutoMovieHumanSide,
      heading: number,
    ): IAutoMovieVector3 {
      const rest: IAutoMovieVector3 =
        body.rest[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!;
      const yaw: number = (posture.yaw * Math.PI) / 180;
      const yawCos: number = Math.cos(yaw);
      const yawSin: number = Math.sin(yaw);
      const radians: number = (heading * Math.PI) / 180;
      return {
        x: posture.root.x + rest.x * yawCos + rest.z * yawSin + Math.sin(radians),
        y: posture.root.y + rest.y,
        z: posture.root.z + rest.z * yawCos - rest.x * yawSin + Math.cos(radians),
      };
    }
    const read: ReturnType<typeof AutoMovieMotionHumanBend.prepareKnee> =
      AutoMovieMotionHumanBend.prepareKnee(body, "left", 20);
    const turned: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
      ...placed,
      yaw: 30,
    };
    assert.ok(vclose(
        AutoMovieMotionHumanBend.prepareKnee(body, "left")(placed),
        ahead(placed, "left", 90),
        ROUNDING,
      ) &&
        vclose(read(placed), ahead(placed, "left", 110), ROUNDING) &&
        vclose(
          AutoMovieMotionHumanBend.prepareKnee(body, "right", 20)(placed),
          ahead(placed, "right", 70),
          ROUNDING,
        ) &&
        vclose(read(turned, 90), ahead(turned, "left", 110), ROUNDING), "the knee points a metre ahead of its rest place, splayed outward");

    // 5. Turning about the shoulder-to-wrist line; the shoulder is read by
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
    assert.ok(vclose(
        turn(hint, 90),
        AutoMovieEngineVector3.add(middle, { x: -0.2, y: 0, z: 0 }),
        1e-9,
      ) &&
      vclose(turn(hint, 360), hint, 1e-9) &&
        vclose(
        turn(turn(hint, -30), 30),
          hint,
          1e-9,
        ) &&
      vclose(turn(middle, 40), middle, 0), "a quarter turn carries +Y to -X, whole and undone turns come back, the line is kept");

    // 6. Determinism.
    const raised = AutoMovieMotionHumanBend.prepareArm(
      body,
      "right",
      "raised",
      0.1,
    );
    assert.ok(vclose(raised(placed), raised(placed), ROUNDING), "the same call twice gives the same point");
  });
});
