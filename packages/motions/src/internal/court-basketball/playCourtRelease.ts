import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { THEN_OPERAND } from "../layered-action/THEN_OPERAND";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { SIDES } from "../reference-frames/SIDES";
import { COURT_CONTEST_CUTS } from "./COURT_CONTEST_CUTS";
import type { CourtReleaseInstant } from "./CourtReleaseInstant";
import type { ICourtRelease } from "./ICourtRelease";

/** Carry a held ball to the ready position, release it and follow through. */
export function playCourtRelease(
  context: IAutoMovieMotionHumanActionContext,
  release: ICourtRelease,
): ReturnType<typeof performLayered> {
  const { ball, hands, goal, elbow, watch, aim, manner }: ICourtRelease =
    release;
  /** State an operation for each acting hand. A lone hand holds the ball. */
  function byHand(
    act: (
      side: AutoMovieHumanSide,
      held: boolean,
    ) => IAutoMovieMotionHumanOperand<CourtReleaseInstant>,
  ): readonly IAutoMovieMotionHumanOperand<CourtReleaseInstant>[] {
    return hands === "both"
      ? SIDES.map(
          (side): IAutoMovieMotionHumanOperand<CourtReleaseInstant> => ({
            type: "holdsProp",
            side,
            prop: ball,
            [THEN_OPERAND]: act(side, true),
            otherwise: act(side, false),
          }),
        )
      : [actWithHolder(ball, hands.one, (side) => act(side, true))];
  }
  function launch(
    sides: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanOperand<CourtReleaseInstant> {
    return AutoMovieMotionHumanCustody.prepareLaunch<CourtReleaseInstant>({
      prop: ball,
      sides,
      ...(hands === "both" ? { holding: true as const } : {}),
      time: "stroke",
      aim,
    });
  }
  return performLayered<CourtReleaseInstant>(context, {
    overlay: context.carrier !== undefined,
    decisive: "stroke",
    interrupts: COURT_CONTEST_CUTS,
    timing: {
      phases: [
        { name: "preparation", length: release.prepare, event: false },
        { name: "ready", length: 0, still: true },
        { name: "strokeStart", length: release.attack },
        { name: "stroke", length: 0.22 },
        { name: "strokeEnd", length: 0.85, still: true },
        { name: "relax", length: 0.34 },
      ],
      ...(manner === undefined ? {} : { manner }),
    },
    // A gait beneath carries the body and the legs.
    body:
      context.carrier !== undefined
        ? []
        : [
            AutoMovieMotionHumanTrunk.crouch({
              start: "start",
              end: release.rises ? "stroke" : "end",
              rise: { start: "start", end: "ready" },
              fall: release.rises
                ? { start: "strokeStart", end: "stroke" }
                : { start: "relax", end: "end" },
              depth: { shares: { stature: release.depth } },
              pitch: release.lean,
            }),
          ],
    limbs: [
      ...(watch === undefined
        ? []
        : [
            AutoMovieMotionHumanLook.at<CourtReleaseInstant>({
              target: watch,
              recruit: "head",
              track: "frozen",
              start: "start",
              end: "end",
            }),
          ]),
      ...byHand((side, held) =>
        AutoMovieMotionHumanReach.arm<CourtReleaseInstant>({
          side,
          recourse: [],
          ...(elbow === undefined ? {} : { elbow }),
          stages: [
            {
              type: "goal",
              goal: goal(side, "ready", held),
              start: "ready",
              touch: true,
            },
            {
              type: "goal",
              goal: goal(side, "stroke", held),
              start: "stroke",
              touch: true,
            },
            {
              type: "goal",
              goal: goal(side, "strokeEnd", false),
              start: "strokeEnd",
              end: "relax",
            },
          ],
          back: "end",
        })),
    ],
    effects: [
      ...byHand((side, held) =>
        AutoMovieMotionHumanHand.shape<CourtReleaseInstant>({
          side,
          shape: "flat",
          start: held ? "stroke" : "start",
        })),
      hands === "both"
        ? launch(SIDES)
        : actWithHolder(ball, hands.one, (side) => launch([side])),
    ],
  });
}
