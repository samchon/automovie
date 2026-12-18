import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPartFlight,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import type { LaunchedFallInstant } from "./LaunchedFallInstant";
import type { ILaunchedFall } from "./ILaunchedFall";

/** Push off, turn in the air and arrive on the body. */
export function playLaunchedFall(
  context: IAutoMovieMotionHumanActionContext,
  fall: ILaunchedFall,
): ReturnType<typeof performLayered> {
  const {
    family,
    feet,
    push,
    launch,
    settle,
    arrives,
    arrival,
    ...turning
  }: ILaunchedFall = fall;
  const flight: IAutoMovieMotionHumanPartFlight<LaunchedFallInstant> =
    AutoMovieMotionHumanFlight.rotate({
      ...turning,
      start: "flight",
      end: "touchdown",
      launch,
      landing: "body",
    });
  return performLayered<LaunchedFallInstant>(context, {
    family,
    decisive: "touchdown",
    interrupts: FALL_CUTS,
    timing: {
      phases: [
        { name: "push", length: push, fixed: true, event: false },
        {
          name: "flight",
          length: { type: "operation", operation: flight },
          fixed: true,
        },
        {
          name: "touchdown",
          length: settle,
          fixed: true,
          ...(arrives ? { event: false } : {}),
        },
      ],
    },
    body: [
      AutoMovieMotionHumanFlight.takeoff({
        start: "start",
        time: "flight",
        feet,
        launch,
      }),
      flight,
      ...arrival,
    ],
  });
}

const FALL_CUTS: IAutoMovieMotionHumanBinding["interrupts"] = defineHumanCuts({
  rows: [
    {
      target: "any",
      window: { start: "touchdown", end: 1 },
      blend: "smooth",
    },
  ],
});
