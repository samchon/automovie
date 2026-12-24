import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IAffordanceOutline } from "./IAffordanceOutline";

/**
 * Outline how far a joint or site extends. A site without a kind shows its
 * surface.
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
    // A cavity shows its floor.
    case "surface":
    case "pedal":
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
    case undefined:
      return surfaceOutline(affordance);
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

/** The line or the edge of a stated surface, in the frame of the site. */
function surfaceOutline({
  surface,
  surfaceFrame,
}: IAutoMovieAffordance): IAffordanceOutline | null {
  if (surface === undefined || surface.type === "point") return null;
  const corners: readonly IAutoMovieVector3[] =
    surface.type === "line"
      ? surface.points
      : surface.outline.map(({ x, z }): IAutoMovieVector3 => ({ x, y: 0, z }));
  return {
    closed: surface.type === "patch" || surface.closed,
    corners:
      surfaceFrame === undefined
        ? corners
        : corners.map(preparePoint(surfaceFrame)),
  };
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
