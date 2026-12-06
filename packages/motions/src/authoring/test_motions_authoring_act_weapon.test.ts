import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Preparing an act assembles its bone-local weapon capsules and strike record.
 *
 * Scenarios:
 *
 * 1. An unrecorded capsule and a recorded fist preserve their relative order,
 *    carrier, authored capsule, time window, speed bound and declared ride.
 *    The one recorded fist publishes the authored strike.
 * 2. An unknown modifier is refused on `parts[1].weapons[0].rides`. Two
 *    distinct recorded weapons are refused as `affordance` on `weapons`.
 *    Repeated weapon identifiers are refused on the later weapon's `id`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the capsule's bone-local geometry, the strike record and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Composes prepared parts through the public authoring entry and reads its weapon records and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Takes the expected capsule and record values from the authored probes and the refusal axes from the probes' list positions.
 */
export async function test_motions_authoring_act_weapon(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "act", length: 2, fixed: true, event: false }],
  });
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const record: IAutoMovieMotionHumanStrikingRecord.IRecord = {
    limb: "rightHand",
    offset: origin,
    planned: { x: 0.4, y: 1.5, z: 0.8 },
    reached: { x: 0.4, y: 1.5, z: 0.8 },
    status: "reached",
    stop: (): number | undefined => undefined,
  };
  const fist: IAutoMovieMotionHumanPreparedWeapon = {
    id: "fist",
    bone: "rightHand",
    tip: { x: 0, y: 0.08, z: 0 },
    tail: origin,
    radius: 0.05,
    start: 0.5,
    end: 1.5,
    speed: 2,
    rides: ["ride"],
    record: (): IAutoMovieMotionHumanStrikingRecord.IRecord => record,
  };
  const kick: IAutoMovieMotionHumanPreparedWeapon = {
    id: "kick",
    bone: "leftFoot",
    tip: { x: 0, y: 0, z: 0.12 },
    tail: origin,
    radius: 0.06,
    start: 0.75,
    end: 1.25,
    speed: 3,
  };
  function act(
    ...weapons: IAutoMovieMotionHumanPreparedWeapon[]
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        preparedMotion.part({ modifiers: ["ride"] }),
        preparedMotion.part({ weapons }),
      ],
    });
  }

  const motion: IAutoMovieMotionHumanPrepared = act(kick, fist);
  TestValidator.equals(
    "the weapons are published in authored order",
    motion.weapons.map(({ id }): string => id),
    ["kick", "fist"],
  );
  const carried: IAutoMovieMotionHumanPreparedWeapon = motion.weapons[1]!;
  TestValidator.predicate(
    "the prepared fist retains its local capsule and sweep window",
    carried.bone === "rightHand" &&
      vclose(carried.tip, { x: 0, y: 0.08, z: 0 }, 1e-12) &&
      vclose(carried.tail, origin, 1e-12) &&
      nclose(carried.radius, 0.05, 1e-12) &&
      nclose(carried.start, 0.5, 1e-12) &&
      nclose(carried.end, 1.5, 1e-12) &&
      nclose(carried.speed, 2, 1e-12) &&
      carried.rides?.length === 1 &&
      carried.rides[0] === "ride",
  );
  const strike = carried.record?.();
  TestValidator.predicate(
    "only the fist publishes the authored strike record",
    motion.weapons[0]?.record === undefined &&
      strike?.limb === "rightHand" &&
      strike.status === "reached" &&
      vclose(strike.planned, { x: 0.4, y: 1.5, z: 0.8 }, 1e-12) &&
      strike.stop(2) === undefined,
  );

  const stray = refusal(() => act({ ...fist, rides: ["sway"] }));
  const doubled = refusal(() => act(fist, { ...fist, id: "other" }));
  const repeated = refusal(() => act(fist, { ...kick, id: "fist" }));
  TestValidator.predicate(
    "unknown rides, two records and repeated ids are refused",
    stray?.kind === "parameter" &&
      stray.axis === "parts[1].weapons[0].rides" &&
      doubled?.kind === "affordance" &&
      doubled.axis === "weapons" &&
      repeated?.kind === "parameter" &&
      repeated.axis === "parts[1].weapons[1].id",
  );
}

/** Read the typed refusal a call throws. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
