import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IStorageCase } from "./IStorageCase";
import type { IStorageParts } from "./IStorageParts";
import { declareCabinetDoor } from "./declareCabinetDoor";

type Dimension = AutoMovieArchetypeStorage.Dimension;

/** The side a door hangs on, and its names where it is one of a pair. */
const SIDES = {
  left: {
    side: "side-left",
    sign: 1,
    part: "door-left",
    hinge: "leftDoor",
    pull: "pull-left",
    grasp: "leftPull",
  },
  right: {
    side: "side-right",
    sign: -1,
    part: "door-right",
    hinge: "rightDoor",
    pull: "pull-right",
    grasp: "rightPull",
  },
} as const;

/** The names of a door that closes the case alone. */
const SINGLE = {
  part: "door",
  hinge: "door",
  pull: "pull",
  grasp: "doorPull",
} as const;

/**
 * One door over the whole front, or two that meet at its middle, each hinged on
 * its outer edge with a pull near the other.
 */
export function declareStorageDoors(
  { foot, below, tall, colors, finish }: IStorageCase,
  hinges: "left" | "right" | "both",
): IStorageParts {
  const width = quantity<Dimension>("width");
  const pair: boolean = hinges === "both";
  const doors = (hinges === "both" ? (["left", "right"] as const) : [hinges]).map(
    (side) =>
      declareCabinetDoor(
        pair ? SIDES[side] : { ...SIDES[side], ...SINGLE },
        {
          width: pair ? scaled(0.5, width) : width,
          height: tall,
          below,
          pullHeight: difference<Dimension>(
            quantity("pullHeight"),
            sum(foot, below),
          ),
        },
        { door: { color: colors.front, ...finish }, pull: colors.pulls },
      ),
  );
  return {
    parts: doors.flatMap(({ parts }) => parts),
    fits: doors.map(({ fit }) => fit),
    connections: doors.map(({ connection }) => connection),
    joints: doors.map(({ joint }) => joint),
    sites: doors.map(({ site }) => site),
    repeats: [],
    relations: [
      ...doors.map(({ relation }) => relation),
      ...(pair
        ? [
            {
              type: "apart" as const,
              things: [SIDES.left.pull],
              from: [SIDES.right.pull],
            },
          ]
        : []),
    ],
  };
}
