import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A carry keeps a held tray in its hand over the authored window.
 *
 * Scenarios:
 *
 * 1. A right-hand carry from approach to release adds a grip contact from
 *    second zero to 1.1 of a 1.5-second action and a hold from second zero.
 *    It adds no motion tracks or ride modifiers.
 * 2. Carrying with the empty left hand is refused on the prop.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the window, contact, hold and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls carry on a held tray and reads the prepared contact and hold.
 * @evidence contracts/development/testing.md#independent-expectations The grip closes at the sum of the approach and hold, divided by the sum of all three fixed phase lengths.
 */
export async function test_motions_authoring_custody_carry(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.02, y: 0.03, z: 0.05 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      25,
    ),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      offset: 2,
      props: [
        {
          subject: "tray",
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          points: {},
          shapes: [],
          affordances: [],
        },
      ],
      holds: { right: "tray" },
      carried: { right: carried },
    },
  );
  const props: IAutoMovieMotionHumanCustody.ICarry<Instant> = {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: 0.6, fixed: true },
        { name: "hold", length: 0.5, fixed: true },
        { name: "release", length: 0.4, fixed: true },
      ],
    }),
    prop: "tray",
    sides: ["right"],
    start: "approach",
    end: "release",
  };
  const turned: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.carry(context, props);
  TestValidator.equals("no motion tracks", turned.tracks.length, 0);
  TestValidator.equals("one grip window", turned.contacts.length, 1);
  const window = turned.contacts[0]!;
  TestValidator.equals(
    "grip on tray",
    [window.part, window.kind, window.support],
    ["rightHand", "grip", { kind: "prop", subject: "tray" }],
  );
  TestValidator.predicate(
    "grip window shares",
    window.start === 0 && nclose(window.end, 1.1 / 1.5, 1e-12),
  );
  TestValidator.equals("one hold", turned.holds.length, 1);
  const hold = turned.holds[0]!;
  TestValidator.predicate(
    "right hand holds the tray from the start",
    hold.side === "right" && hold.prop === "tray" && hold.start === 0,
  );
  TestValidator.equals("no ride modifier", turned.modifiers?.length ?? 0, 0);

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.carry(context, { ...props, sides: ["left"] }),
  );
  TestValidator.predicate(
    "empty left hand is refused on prop",
    refusal?.kind === "affordance" && refusal.axis === "prop",
  );
}

type Instant = "approach" | "hold" | "release" | "start" | "end";
