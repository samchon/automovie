import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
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
 * 4. Facing +X, an unsplayed knee hint lies 1 m ahead of the placed rest knee,
 *    level with it. Splayed 20 degrees, both hints stay 1 m out, turn outward
 *    and mirror about the heading line. A stated heading, not the posture's
 *    yaw, aims the read, and a 30-degree heading change turns it 30 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the mirror and frame relations, the turn's cases and the knee's distance, splay and heading.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner's prepareArm, prepareTurn and prepareKnee on the stored body.
 * @evidence contracts/development/testing.md#independent-expectations The mirror and the quarter-turn map are body symmetry and a yaw rotation by hand; the turn's results are axis-aligned points stated by hand; the knee's offsets are a unit distance, the splay's cosine and a mirror about the heading line.
 */
describe("bend hint", () => {
  /** Rounding of one rotation and one sum in binary64, metres. */
  const ROUNDING: number = 1e-12;

  test("arm hints mirror across the midline and follow the root and heading, turn rotates about the arm line, and knee hints stand 1 m out, splayed symmetrically", async () => {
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

    // 4. The knee's hint, against the rest knee placed by the posture's root
    // and yaw.
    const placed: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
      root: { x: 1, y: 0, z: 2 },
      yaw: 90,
    };
    function knee(
      posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
      side: "left" | "right",
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
            posture.yaw,
          ),
          body.rest[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!,
        ),
      );
    }
    const kneeLeft: IAutoMovieVector3 = knee(placed, "left");
    const kneeRight: IAutoMovieVector3 = knee(placed, "right");
    assert.ok(
      nclose(kneeLeft.x, kneeRight.x, 1e-9) &&
        nclose(kneeLeft.y, kneeRight.y, 1e-9) &&
        nclose(kneeLeft.z - placed.root.z, placed.root.z - kneeRight.z, 1e-9) &&
        kneeLeft.z < placed.root.z,
      "facing +X, the rest knees mirror about the heading line, the left on -Z",
    );
    const straight: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieMotionHumanBend.prepareKnee(body, "left")(placed),
      kneeLeft,
    );
    assert.ok(
      vclose(straight, { x: 1, y: 0, z: 0 }, 1e-9),
      "unsplayed, the hint lies 1 m along the heading, level with the rest knee",
    );
    const read = AutoMovieMotionHumanBend.prepareKnee(body, "left", 20);
    const hintLeft: IAutoMovieVector3 = read(placed);
    const hintRight: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareKnee(
      body,
      "right",
      20,
    )(placed);
    const outLeft: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hintLeft,
      kneeLeft,
    );
    const outRight: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hintRight,
      kneeRight,
    );
    const cos20: number = Math.cos((20 * Math.PI) / 180);
    assert.ok(
      [outLeft, outRight].every(
        (out: IAutoMovieVector3): boolean =>
          nclose(Math.hypot(out.x, out.z), 1, 1e-9) &&
          nclose(out.y, 0, 1e-9) &&
          nclose(out.x, cos20, 1e-9),
      ) &&
        outLeft.z < 0 &&
        outRight.z > 0,
      "splayed 20 degrees, each hint stays 1 m out, turned outward from the heading",
    );
    assert.ok(
      vclose(
        hintLeft,
        { x: hintRight.x, y: hintRight.y, z: 2 * placed.root.z - hintRight.z },
        1e-9,
      ),
      "the splayed hints mirror about the body's heading line",
    );
    assert.ok(
      vclose(
        AutoMovieEngineVector3.subtract(
          read({ ...placed, yaw: 30 }, 90),
          knee({ ...placed, yaw: 30 }, "left"),
        ),
        outLeft,
        1e-9,
      ),
      "a stated heading, not the posture's yaw, aims the read",
    );
    const later: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      read(placed, 120),
      kneeLeft,
    );
    assert.ok(
      nclose(Math.hypot(later.x, later.z), 1, 1e-9) &&
        nclose(
          later.x * outLeft.x + later.z * outLeft.z,
          Math.cos((30 * Math.PI) / 180),
          1e-9,
        ),
      "turning the heading 30 degrees turns the hint 30 degrees about the knee",
    );
  });
});
