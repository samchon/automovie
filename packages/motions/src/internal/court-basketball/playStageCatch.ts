import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPartIntercept,
} from "@automovie/interface";

import { AutoMovieMotionHumanIntercept } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";

/** Meet a launched ball with one hand or both palms and keep it. */
export function playStageCatch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>,
): ReturnType<typeof performLayered> {
  const { partner, ball, intercept, hand }: typeof context.params =
    context.params;
  const flight = {
    prop: ball,
    against: partner,
    after: intercept,
    start: "start",
    time: "contact",
    end: "end",
  } as const;
  const reception: IAutoMovieMotionHumanPartIntercept<
    "start" | "contact" | "end"
  > =
    hand === undefined
      ? AutoMovieMotionHumanIntercept.takePaired(flight)
      : AutoMovieMotionHumanIntercept.take({ ...flight, side: hand });
  return performLayered<"start" | "approach" | "contact" | "end">(
    context,
    {
      overlay: context.carrier !== undefined,
      family: "catchObject",
      decisive: "contact",
      interrupts: hand === undefined ? PAIRED_CUTS : SINGLE_CUTS,
      accepts: CATCH_ACCEPTS,
      timing: {
        phases: [
          {
            name: "approach",
            length: AutoMovieMotionHumanIntercept.solve(reception),
            fixed: true,
            event: false,
          },
          { name: "contact", length: 1.15 },
        ],
      },
      limbs: [reception],
    },
  );
}

/** A catch can enter as a gesture or look ends during the approach. */
const CATCH_ACCEPTS: IAutoMovieMotionHumanBinding["accepts"] = defineHumanCuts({
  rows: [
    { target: "gesture", window: "anytime", blend: "quick" },
    { target: "look", window: "anytime", blend: "quick" },
  ],
});

/** Continue with the ball once the incoming motion has been absorbed. */
const SINGLE_CUTS: IAutoMovieMotionHumanBinding["interrupts"] = catchCuts();

/** Two palms pass or throw on after a 0.2 s blend. */
const PAIRED_CUTS: IAutoMovieMotionHumanBinding["interrupts"] = catchCuts(0.2);

function catchCuts(
  blend?: number,
): NonNullable<IAutoMovieMotionHumanBinding["interrupts"]> {
  return defineHumanCuts({
    rows: [
      ...(["ballSport", "throwObject"] as const).map((target) => ({
        target,
        window: { start: "secured", end: 1 },
        ...(blend === undefined ? {} : { blend }),
      })),
      ...(["stand", "walk"] as const).map((target) => ({
        target,
        window: { start: "secured", end: 1 },
        blend: "deliberate" as const,
      })),
    ],
  });
}
