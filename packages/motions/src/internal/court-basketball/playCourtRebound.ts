import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { aerialCourse } from "../aerial/aerialCourse";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_ACTION_CUTS } from "./BASKETBALL_ACTION_CUTS";
import { BASKETBALL_REBOUND_KEYS } from "./BASKETBALL_REBOUND_KEYS";
import { openHand } from "./openHand";
import { courtJump } from "./courtJump";

/** Jump off both feet, reach both palms overhead and bring them to the chin. */
export function playCourtRebound(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IRebound>,
): ReturnType<typeof performLayered> {
  const {
    at,
    to,
    apex = 0.34,
    push = 0.34,
    depth = 58,
    recover = 0.34,
    radius = 0.12,
    arms = "reach",
    manner,
  }: AutoMovieMotionHumanCourt.IRebound = context.params;
  const landed: boolean = recover > 0;
  const { operations, airtime } = courtJump({
    launch: aerialCourse({ apex, ...(to === undefined ? {} : { to }) }),
    feet: "both",
    depth,
    landed,
  });
  return performLayered<
    "start" | "load" | "gather" | "flight" | "grab" | "touchdown" | "secure" | "end"
  >(context, {
    family: "rebound",
    decisive: "grab",
    ...(landed ? { interrupts: BASKETBALL_ACTION_CUTS } : {}),
    ...(arms === "yield"
      ? { yields: ["leftArm", "leftHand", "rightArm", "rightHand"] }
      : {}),
    timing: {
      phases: [
        { name: "load", length: { type: "part", of: push, share: 0.45 }, event: false },
        { name: "gather", length: { type: "part", of: push, share: 0.55 } },
        { name: "flight", length: airtime(0.48), fixed: true, event: false },
        { name: "grab", length: airtime(0.52), fixed: true },
        ...(landed
          ? [
              {
                name: "touchdown" as const,
                length: { type: "part", of: recover, share: 0.4 } satisfies IAutoMovieMotionHumanPhasesPart,
                event: false,
              },
              {
                name: "secure" as const,
                length: { type: "part", of: recover, share: 0.6 } satisfies IAutoMovieMotionHumanPhasesPart,
              },
            ]
          : []),
      ],
      ...(landed ? {} : { names: { end: "touchdown" } }),
      ...(manner === undefined ? {} : { manner }),
    },
    body: operations,
    chained: true,
    limbs: [
      AutoMovieMotionHumanLook.at<"start" | "end">({
        target: floorPoint(at),
        recruit: "head",
        track: "frozen",
        start: "start",
        end: "end",
      }),
      ...(arms === "yield"
        ? []
        : SIDES.flatMap((side) => [
            AutoMovieMotionHumanReach.arm<
              "gather" | "grab" | "secure" | "touchdown"
            >({
              side,
              recourse: [],
              stages: (
                [
                  ["load", "gather"],
                  ["grab", "grab"],
                  ["secure", landed ? "secure" : "touchdown"],
                ] as const
              ).map(([key, start]) => ({
                type: "goal",
                goal: openHand(side, BASKETBALL_REBOUND_KEYS[key][side], radius),
                start,
              })),
            }),
            AutoMovieMotionHumanHand.shape<"start">({
              side,
              shape: "flat",
              start: "start",
            }),
          ])),
    ],
  });
}
