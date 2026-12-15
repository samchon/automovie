import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionHumanVerdicts } from "../../../audit/AutoMovieMotionHumanVerdicts";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareArm } from "./prepareArm";

/** The left forearm and the hand with its fingers, which move as one. */
const FOREARM: RegExp = /^left(LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;

describe("prepareArm", () => {
  let body: IAutoMovieMotionHumanBody;
  let still: IAutoMovieResolvedBones;
  let tangled: IAutoMovieResolvedBones;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    still = preparePoseBones(body)(
      prepareResolveHumanPosture(body)(prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0)).pose,
    );
    // The left wrist carried to the chest's joint, inside the trunk.
    const by: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      still[AutoMovieCoreBoneIndex.chest]!.worldPosition,
      still[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
    );
    tangled = still.map((bone) =>
      bone !== undefined && FOREARM.test(bone.bone)
        ? { ...bone, worldPosition: AutoMovieCoreVector3.add(bone.worldPosition, by) }
        : bone,
    );
  });

  test("scores each arm 0 in the quiet stance", () => {
    assert.deepEqual(
      [prepareArm(body, "left")(still), prepareArm(body, "right")(still)],
      [0, 0],
    );
  });

  test("scores only the arm whose wrist lies inside the trunk", () => {
    assert.ok(prepareArm(body, "left")(tangled) > 0);
    assert.equal(prepareArm(body, "right")(tangled), 0);
  });

  test("reads the moved forearm's overlap at a single pose", () => {
    const read: ReturnType<typeof AutoMovieMotionHumanVerdicts.prepareTangle> =
      AutoMovieMotionHumanVerdicts.prepareTangle(body);
    const pairs: IAutoMovieMotionHumanAuditTangle.IPair[] = read(tangled);
    function crossesChest({ a, b }: IAutoMovieMotionHumanAuditTangle.IPair): boolean {
      return (a === "chest" && FOREARM.test(b)) ||
        (b === "chest" && FOREARM.test(a));
    }
    assert.ok(pairs.some(crossesChest));
    assert.ok(!read(still).some(crossesChest));
    assert.deepEqual(read(tangled), pairs);
  });

  test("reads a supplied placement as its own and an allowance past the depth as clear", () => {
    const left = prepareArm(body, "left");
    const worst: number = left(tangled);
    assert.equal(left(tangled, prepareHumanColliderPlacement(body)(tangled)), worst);
    assert.equal(
      prepareArm(body, "left", { segments: ["leftLowerArm", "leftHand"], obstacles: [], allowance: 0 })(tangled),
      0,
    );
    assert.equal(prepareArm(body, "left", undefined)(tangled), worst);
  });

  test("stops at the first score the decision exceeds, never past the maximum", () => {
    const left = prepareArm(body, "left");
    const worst: number = left(tangled);
    const asked: number[] = [];
    const first: number = left(tangled, undefined, (degrees: number): boolean => {
      asked.push(degrees);
      return degrees > 0;
    });
    assert.equal(asked.length, 1);
    assert.ok(0 < first && first <= worst);
    // A decision never exceeded reads every pair and returns the maximum.
    assert.equal(left(tangled, undefined, (): boolean => false), worst);
  });

  test("reports the directed failing probe with the same allowance on cached pairs", () => {
    const allowance: number = AutoMovieCoreFilmTolerance.SELF;
    const left = prepareArm(body, "left", undefined, allowance);
    const all = body.tangle.parts.map(({ bone }) => bone);
    const filtered = prepareArm(body, "left", { segments: all, obstacles: all, allowance });
    const exceeds = (value: number): boolean => value > 0;
    let reports: number = 0;
    const angle: number = left(tangled, undefined, exceeds, (probe, solid, base, excess) => {
      ++reports;
      assert.notEqual(probe, solid);
      assert.ok(FOREARM.test(probe) || FOREARM.test(solid));
      assert.ok(base >= 0 && excess > 0);
      assert.equal(left(still, undefined, exceeds), 0);
    });
    assert.equal(reports, 1);
    assert.equal(angle, filtered(tangled, undefined, exceeds));
    assert.equal(left(tangled), filtered(tangled));
    assert.equal(left(still, undefined, exceeds, () => ++reports), 0);
    assert.equal(reports, 1);
  });
});
