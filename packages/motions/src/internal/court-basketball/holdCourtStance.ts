import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performLayered } from "../layered-action/performLayered";
import { SIDES } from "../reference-frames/SIDES";
import { openHand } from "./courtHand";
import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/** One crouched stance held over planted feet. */
export interface ICourtStance {
  /** Seconds to sink into it. */
  set: number;

  /** Seconds it is held. */
  hold: number;

  /** Seconds to rise again; the stance lasts to the end at 0. */
  relax: number;

  /** The hips' drop, a share of the stature. */
  depth: number;

  /** Degrees the trunk leans forward. */
  pitch: number;

  /** Where the palms stand. */
  hands: Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>;

  /** What the head follows; nothing when absent. */
  watch?: Pick<IAutoMovieMotionHumanLook.IAt, "target" | "track">;

  /** The action's family. */
  family: NonNullable<IAutoMovieMotionHumanBinding["family"]>;

  /** The actions that can take over. */
  interrupts: IAutoMovieMotionHumanBinding["interrupts"];

  /** The pace of the movement and the hold. */
  manner: IAutoMovieMotionManner | undefined;
}

/** Sink into a stance, raise both palms, hold it and rise if asked. */
export function holdCourtStance(
  context: IAutoMovieMotionHumanActionContext,
  stance: ICourtStance,
): ReturnType<typeof performLayered> {
  const { watch, manner, family, interrupts }: ICourtStance = stance;
  const rises: boolean = stance.relax > 0;
  return performLayered<"start" | "set" | "ready" | "relax" | "end">(context, {
    family,
    interrupts,
    decisive: "ready",
    // A head that watches nothing is left to an overlaid look.
    ...(watch === undefined ? { yields: ["head"] } : {}),
    timing: {
      phases: [
        { name: "set", length: stance.set, event: false },
        { name: "ready", length: stance.hold, still: true },
        ...(rises ? [{ name: "relax" as const, length: stance.relax }] : []),
      ],
      ...(rises ? {} : { names: { end: "relax" } }),
      ...(manner === undefined ? {} : { manner }),
    },
    body: [
      AutoMovieMotionHumanTrunk.crouch({
        start: "start",
        end: "end",
        rise: { start: "start", end: "ready" },
        fall: rises ? { start: "relax", end: "end" } : 0,
        depth: { shares: { stature: stance.depth } },
        pitch: stance.pitch,
      }),
    ],
    limbs: [
      ...(watch === undefined
        ? []
        : [
            AutoMovieMotionHumanLook.at<"start" | "end">({
              ...watch,
              recruit: "head",
              start: "start",
              end: "end",
              ...(rises ? {} : { fall: 0 }),
            }),
          ]),
      ...SIDES.map((side) =>
        AutoMovieMotionHumanReach.arm<"ready" | "relax" | "end">({
          side,
          shape: "flat",
          recourse: [],
          stages: [
            {
              type: "goal",
              goal: openHand(side, stance.hands[side]),
              start: "ready",
              end: rises ? "relax" : "end",
            },
          ],
          ...(rises ? { back: "end" } : {}),
        }),
      ),
    ],
  });
}
