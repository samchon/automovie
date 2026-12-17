import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanChestTrap,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";

/** Bring the sternum to an incoming ball, take its speed away and rise. */
export function playChestTrap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap>,
): ReturnType<typeof performLayered> {
  const { ball, point, impact, recovery }: IAutoMovieMotionHumanChestTrap =
    context.params;
  const effector = { type: "chest" } as const;
  return performLayered<"start" | "prepare" | "trap" | "end">(context, {
    family: "chestTrap",
    decisive: "trap",
    interrupts: CHEST_TRAP_CUTS,
    timing: {
      phases: [
        { name: "prepare", length: impact, fixed: true },
        { name: "trap", length: recovery, fixed: true },
      ],
      names: { end: "relax" },
    },
    body: [
      AutoMovieMotionHumanTrunk.lean<"start" | "end">({
        start: "start",
        end: "end",
        rise: impact,
        fall: recovery,
        within: [{ effector, target: floorPoint(point) }],
      }),
    ],
    effects: [
      AutoMovieMotionHumanCustody.strike({
        prop: ball,
        effector,
        time: "trap",
        aim: { type: "deflect", restitution: 0 },
        contact: "sphere",
      }),
    ],
  });
}

const CHEST_TRAP_CUTS: IAutoMovieMotionHumanBinding["interrupts"] =
  defineHumanCuts({
    rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
  });
