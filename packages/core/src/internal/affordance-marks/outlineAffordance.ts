import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";

/** The line of an extent, in the joint's or site's own frame. */
export interface IAffordanceOutline {
  /** Whether the last corner joins the first. */
  readonly closed: boolean;

  /** The corners, metres; the two ends of a line that is not closed. */
  readonly corners: readonly IAutoMovieVector3[];
}

/**
 * Outline how far a joint or site extends.
 *
 * @returns `null` for a point contact, or a kind that does not state its size.
 */
export function outlineAffordance(
  affordance: IAutoMovieAffordance,
): IAffordanceOutline | null {
  const { kind, length, width, depth, height, radius }: IAutoMovieAffordance =
    affordance;
  switch (kind) {
    case "handle":
    case "bar":
    case "ledge":
    case "rein":
      return length === undefined ? null : line(-length / 2, length / 2);
    case "stirrup":
      return width === undefined ? null : line(-width / 2, width / 2);
    case "crank":
      return radius === undefined ? null : line(0, radius);
    case "slider": {
      // The whole run, from the other way's end to the forward one.
      const { minimum, maximum } = affordanceTravelRange(affordance);
      return affordance.travel === undefined ? null : line(minimum!, maximum!);
    }
    case "seat":
      return width === undefined || depth === undefined
        ? null
        : plate(width, 0, -depth);
    case "surface":
    case "pedal":
    // A cavity shows its floor.
    case "cavity":
      return width === undefined || depth === undefined
        ? null
        : plate(width, -depth / 2, depth / 2);
    case "aperture":
      return width === undefined || height === undefined
        ? null
        : loop([
            { x: -width / 2, y: 0, z: 0 },
            { x: width / 2, y: 0, z: 0 },
            { x: width / 2, y: height, z: 0 },
            { x: -width / 2, y: height, z: 0 },
          ]);
    // A wheel's rim and a circular opening are both discs across +Y.
    case "wheel":
    case "circular-aperture":
      return radius === undefined
        ? null
        : loop(
            Array.from(
              { length: 24 },
              (_: unknown, k: number): IAutoMovieVector3 => ({
                x: radius * Math.cos((Math.PI * k) / 12),
                y: 0,
                z: radius * Math.sin((Math.PI * k) / 12),
              }),
            ),
          );
    case "button":
    case "hinge":
    case "hook":
    case "knob":
    case "socket":
    case "stack-top":
    case "trigger":
    default:
      return null;
  }
}

function line(from: number, to: number): IAffordanceOutline {
  return {
    closed: false,
    corners: [
      { x: from, y: 0, z: 0 },
      { x: to, y: 0, z: 0 },
    ],
  };
}

function plate(width: number, from: number, to: number): IAffordanceOutline {
  return loop([
    { x: -width / 2, y: 0, z: from },
    { x: width / 2, y: 0, z: from },
    { x: width / 2, y: 0, z: to },
    { x: -width / 2, y: 0, z: to },
  ]);
}

function loop(corners: readonly IAutoMovieVector3[]): IAffordanceOutline {
  return { closed: true, corners };
}
