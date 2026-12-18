import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCourtGuard,
  IAutoMovieMotionHumanQuantity,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { contestElbow } from "./contestElbow";
import { contestPalm } from "./contestPalm";

/** Keep to the line between an attacker and what they attack, facing them. */
export function playCourtGuard(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCourtGuard>,
): ReturnType<typeof performLayered> {
  const {
    opponent,
    protect,
    gap,
    bias = 0,
    contest,
    reactionLag,
  }: IAutoMovieMotionHumanCourtGuard = context.params;
  const attacker: IAutoMovieMotionFrameTarget = {
    type: "root",
    entity: opponent,
  };
  const delay: number | IAutoMovieMotionHumanQuantity =
    reactionLag ?? GUARD_REACTION;
  const of: { type: "parameter"; name: string } = {
    type: "parameter",
    name: "seconds",
  };
  return performLayered<"start" | "guarding" | "contest" | "recover" | "end">(
    context,
    {
      family: "walk",
      yields: GAIT_YIELDS,
      interrupts: walkCuts,
      timing: {
        phases: (
          [
            ["guarding", 0.35],
            ["contest", 0.3],
            ["recover", 0.35],
          ] as const
        ).map(([name, share]) => ({
          name,
          length: { type: "part", of, share },
          fixed: true,
          event: false,
        })),
      },
      body: [
        AutoMovieMotionHumanBase.travel<"start" | "end">({
          start: "start",
          end: "end",
          // On the line, then turned back at the attacker.
          target: {
            type: "proportional",
            of: {
              type: "proportional",
              of: attacker,
              axes: "heading",
              toward: "type" in protect ? protect : floorPoint(protect),
              x: { metres: bias },
              z: { metres: gap },
            },
            axes: "heading",
            toward: attacker,
          },
          track: "pace",
          delay,
          facing: attacker,
          armSwing: 0.35,
          gait: { width: 0.2, lean: 7, bob: { mean: -0.1, amplitude: 0 } },
        }),
      ],
      limbs: [
        AutoMovieMotionHumanLook.at<"start" | "end">({
          target: { type: "site", entity: opponent, site: "sternum" },
          recruit: "auto",
          track: "live",
          delay,
          start: "start",
          end: "end",
          fall: 0,
        }),
        ...(contest === undefined
          ? []
          : [
              AutoMovieMotionHumanReach.arm<"contest" | "recover" | "end">({
                side: contest,
                shape: "flat",
                recourse: [],
                elbow: contestElbow(contest, { x: 0.2, y: 0.15, z: 0.55 }),
                stages: [
                  {
                    type: "goal",
                    goal: contestPalm(contest, 0.72, 0.42),
                    start: "contest",
                    end: "recover",
                  },
                ],
                back: "end",
              }),
            ]),
      ],
    },
  );
}

/** How long a defender takes to answer the attacker's move. */
const GUARD_REACTION: IAutoMovieMotionHumanQuantity = {
  type: "range",
  range: {
    key: "courtGuard.reaction",
    novice: 0.22,
    elite: 0.18,
    unit: "s",
    axis: "reaction",
    source: {
      type: "provisional",
      missing: "a defender's delay behind a moving attacker by skill",
    },
  },
};
