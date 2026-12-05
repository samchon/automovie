import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import {
  prepareFloorEntryBlend,
} from "../floor-support/prepareFloorEntryBlend";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import { prepareFrozen as gymnasticsFlightPrepareFrozen } from "../airborne-motion/gymnastics-flight/prepareFrozen";

/**
 * Continue a grounded shoulder exchange into a mat roll as soon as the
 * receiver's seat reaches the floor.
 *
 *   The fitted seat and back keys supply the endpoints. The feet finish
 *   bearing at the seat and the roll lets the body's changing colliders rest
 *   on the mat through the handoff.
 *
 * @param body The receiver's body.
 * @param plan The shoulder exchange's plan.
 * @returns The plan continued into the mat roll.
 */
export function grappleMatRoll(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const onset: number = plan.contacts.find(
    (contact) => contact.part === "seat",
  )!.start;
  const landing: number = plan.events.find(
    (event) => event.name === "settled",
  )!.time;
  const landed: number = landing / plan.end;
  const span: { start: number; end: number } = {
    start: onset * plan.end,
    end: landing,
  };
  const length: number = span.end - span.start;
  const frozen: ReturnType<typeof gymnasticsFlightPrepareFrozen> =
    gymnasticsFlightPrepareFrozen(body);
  const seated: IAutoMovieMotionHumanPosture = frozen(plan.posture(span.start));
  const settled: IAutoMovieMotionHumanPosture = frozen(plan.posture(span.end));
  const roll: ReturnType<typeof prepareFloorEntryBlend> =
    prepareFloorEntryBlend(body, seated, settled);
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const ground: ReturnType<typeof prepareHumanFloorRestHeight> =
    prepareHumanFloorRestHeight(body);
  function prepareRoll(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      if (t < span.start) return read(t, projection, evaluation);
      if (t >= span.end) return settled;
      const posture: IAutoMovieMotionHumanPosture = roll(
        share((t - span.start) / length),
      );
      return {
        ...posture,
        root: { ...posture.root, y: ground(posture, projection) },
      };
    };
  }
  const { prepare, preparePosture, ...source } = plan;
  return {
    ...source,
    events: [
      ...plan.events.filter((event) => event.time < span.start),
      { name: "matTransfer", time: span.start },
      { name: "settled", time: landing },
      { name: "recoveredOnMat", time: plan.end },
    ],
    contacts: plan.contacts.map((contact) => {
      if (contact.part === "seat") return { ...contact, end: landed };
      if (contact.part === "back") return { ...contact, start: landed };
      return { ...contact, end: Math.min(onset, contact.end) };
    }),
    posture: prepareRoll(plan.posture),
    ...(preparePosture === undefined
      ? {}
      : {
          preparePosture: (channels) =>
            prepareRoll(preparePosture.call(plan, channels)),
        }),
    ...(prepare === undefined
      ? {}
      : { prepare: () => grappleMatRoll(body, prepare.call(plan)) }),
  };
}
