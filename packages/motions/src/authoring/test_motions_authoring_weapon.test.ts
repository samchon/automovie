import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWeapon,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A weapon offer prepares a limb's striking capsules and active window, and a
 * feint retimes the delivery.
 *
 * Scenarios:
 *
 * 1. A right-arm offer starts at action second zero and ends at the impact
 *    instant plus the settling tail, even when the action starts later in the
 *    film. The three capsules use the arm's girths and segment lengths.
 * 2. A left-leg offer gives thigh, shin and foot capsules at the leg's girths.
 * 3. Every right-arm capsule names the same ride. Repeating the offer gives
 *    the same bone attachments and endpoints.
 * 4. A closing instant before the opening is refused on end, with times
 *    strictly after the opening as feasible.
 * 5. Showing 0.4 of a 0.5-second delivery places shown at 0.2 seconds and ends
 *    at 0.4 seconds. Shares of zero and one are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the limb shapes, timing, ride and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the weapon owner's offer and feint and reads their prepared outputs.
 * @evidence contracts/development/testing.md#independent-expectations The radii and segment lengths come from the body measures. The window and feint seconds follow from the fixed phase lengths and the authored share.
 */
export async function test_motions_authoring_weapon(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {}, { offset: 2 });
  const m = body.measure;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "launch", length: LAUNCH, fixed: true },
        { name: "impact", length: DELIVERY, fixed: true },
      ],
    });
  function offer(limb: AutoMovieHumanLimb): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanWeapon.offer(context, {
      phases,
      weapon: { type: "limb", limb },
      start: "launch",
      end: "impact",
    });
  }

  // 1. The arm's capsules and their window.
  const offered: IAutoMovieMotionHumanPreparedPart = offer("rightArm");
  TestValidator.predicate(
    "the part reports the settling tail it read",
    offered.defaults.length === 1 &&
      offered.defaults[0]!.key === "weapon.tail" &&
      offered.defaults[0]!.value === TAIL,
  );
  const weapons: readonly IAutoMovieMotionHumanPreparedWeapon[] = offered.weapons;
  TestValidator.equals(
    "an arm's capsule ids",
    weapons.map((w: IAutoMovieMotionHumanPreparedWeapon): string => w.id),
    ["rightArm.upperArm", "rightArm.forearm", "rightArm.fist"],
  );
  TestValidator.predicate(
    "the weapon is live from the launch until the contact plus the tail",
    weapons.every(
      (w: IAutoMovieMotionHumanPreparedWeapon): boolean =>
        w.start === 0 && nclose(w.end, LAUNCH + TAIL, 1e-12),
    ),
  );

  // 2. The arm's girths.
  TestValidator.predicate(
    "the upper arm tapers to the forearm's girth, which the fist keeps",
    weapons[0]!.radius === m.upperArmRadius &&
      weapons[0]!.tailRadius === m.forearmRadius &&
      weapons[1]!.radius === m.forearmRadius &&
      weapons[1]!.tailRadius === undefined &&
      weapons[2]!.radius === m.forearmRadius,
  );

  // 3. The axes are the arm's segments.
  TestValidator.predicate(
    "the capsules follow the arm's bones and segment lengths",
    weapons[0]!.bone === "rightUpperArm" &&
      weapons[1]!.bone === "rightLowerArm" &&
      weapons[2]!.bone === "rightHand" &&
      nclose(
        AutoMovieEngineVector3.distance(weapons[0]!.tip, weapons[0]!.tail),
        m.upperArm,
        1e-3,
      ) &&
      nclose(
        AutoMovieEngineVector3.distance(weapons[1]!.tip, weapons[1]!.tail),
        m.forearm,
        1e-3,
      ),
  );

  // 4. A leg.
  const leg: readonly IAutoMovieMotionHumanPreparedWeapon[] =
    offer("leftLeg").weapons;
  TestValidator.equals(
    "a leg's capsule ids",
    leg.map((w) => w.id),
    ["leftLeg.thigh", "leftLeg.shin", "leftLeg.foot"],
  );
  TestValidator.predicate(
    "a leg's capsules at the leg's girths",
    leg[0]!.radius === m.thighRadius && leg[0]!.tailRadius === m.shankRadius,
  );

  // 5. The ride.
  TestValidator.equals("the part's ride", offered.modifiers, [
    "weapon.rightArm",
  ]);
  for (const weapon of weapons)
    TestValidator.equals("the capsule's ride", weapon.rides, ["weapon.rightArm"]);

  // 6. A window out of order.
  const late: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanWeapon.offer(context, {
        phases,
        weapon: { type: "limb", limb: "rightArm" },
        start: "impact",
        end: "launch",
      }),
  );
  TestValidator.predicate(
    "a window closing before it opens is refused on end",
    late !== null &&
      late.kind === "parameter" &&
      late.axis === "end" &&
      JSON.stringify(late.feasible) ===
        JSON.stringify({
          kind: "range",
          minimum: LAUNCH,
          maximum: null,
          unit: "s",
          open: "minimum",
        }) &&
      late.fix.length > 0 &&
      !late.fix.includes(". "),
  );

  // 7. A feint.
  const feint = AutoMovieMotionHumanWeapon.feint(context, {
    delivery: 0.5,
    share: 0.4,
  });
  TestValidator.predicate(
    "a feint shows its share and returns in the same time",
    feint.time("delivery") === 0 &&
      nclose(feint.time("shown"), 0.2, 1e-12) &&
      nclose(feint.time("end"), 0.4, 1e-12) &&
      nclose(feint.end, 0.4, 1e-12),
  );
  for (const share of [0, 1]) {
    const found: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanWeapon.feint(context, { delivery: 0.5, share }),
    );
    TestValidator.predicate(
      `a feint showing a share of ${share} is refused on share`,
      found !== null &&
        found.kind === "parameter" &&
        found.axis === "share" &&
        JSON.stringify(found.feasible) ===
          JSON.stringify({
            kind: "range",
            minimum: 0,
            maximum: 1,
            unit: "",
            open: "both",
          }),
    );
  }

  const repeated: readonly IAutoMovieMotionHumanPreparedWeapon[] =
    offer("rightArm").weapons;
  TestValidator.equals(
    "same number of capsules",
    repeated.length,
    weapons.length,
  );
  for (const [i, weapon] of repeated.entries()) {
    const first: IAutoMovieMotionHumanPreparedWeapon = weapons[i]!;
    TestValidator.predicate(
      "the same offer gives the same attached capsule",
      weapon.bone === first.bone &&
        vclose(weapon.tip, first.tip, 1e-12) &&
        vclose(weapon.tail, first.tail, 1e-12),
    );
  }
}
/** The launch phase and the delivery to the planned contact, seconds. */
const LAUNCH: number = 0.3;

const DELIVERY: number = 0.4;

/**
 * The settling tail a weapon stays live past its contact, seconds: the
 * defaults entry `weapon.tail`.
 */
const TAIL: number = 0.1;
