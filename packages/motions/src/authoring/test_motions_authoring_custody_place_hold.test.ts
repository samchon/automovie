import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A placed prop stays in its hand until the requested release.
 *
 * Scenarios:
 *
 * 1. Set a held prop against the chest at contact. With no later release named,
 *    wear starts when the contact begins and the grip ends there.
 * 2. Keep the prop held until release, then start wear on the same instant the
 *    grip ends. The hand's return uses the remaining time.
 * 3. Refuse a release named earlier than arrival.
 */
export async function test_motions_authoring_custody_place_hold(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = {
    subject: "garment",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
      holds: { right: prop.subject },
      carried: { right: prop.frame },
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const chest: IAutoMovieMotionFrameTargetLink = {
    type: "link",
    link: "chest",
  };
  const parts = (
    holdEnd?: IAutoMovieMotionHumanPhases.Instant,
  ): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanCustody.place(context, {
      phases,
      prop: prop.subject,
      side: "right",
      target: {
        type: "wear",
        on: chest,
        offset: AutoMovieMotionHumanFrame.prepareRelative(context, {
          target: {
            type: "world",
            transform: {
              position: { x: -0.28, y: 1.03, z: 0.22 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
          in: chest,
        })(0),
      },
      start: "start",
      time: "contact",
      end: "end",
      setback: 0,
      ...(holdEnd === undefined ? {} : { holdEnd }),
    });

  function handoff(
    part: IAutoMovieMotionHumanPreparedPart,
    when: IAutoMovieMotionHumanPhases.Instant,
  ): void {
    const share: number = phases.time(when) / phases.end;
    const grip = part.contacts.find(
      (contact) => contact.kind === "grip" && contact.part === "rightHand",
    );
    const [wear] = part.wears;
    TestValidator.predicate(
      `grip ends and chest wear starts at ${when}`,
      grip !== undefined &&
        nclose(grip.end, share) &&
        wear?.prop === prop.subject &&
        nclose(wear.start, share) &&
        wear.bone === "chest",
    );
  }
  handoff(parts(), "contact");
  handoff(parts("release"), "release");
  TestValidator.predicate(
    "a release before contact fails",
    captureRefusal(AutoMovieMotionHumanRefusal, () => parts("approach"))
      ?.kind === "parameter",
  );
}
