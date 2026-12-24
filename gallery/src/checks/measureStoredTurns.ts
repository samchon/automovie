import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { SCENE_FPS } from "../scenes/SCENE_FPS";

/** Degrees between two stored rotations at which the shorter arc no longer tells the way of the turn. */
const HALF_TURN: number = 180;

/**
 * Name each joint that turns by half a turn or more between two stored frames.
 *
 * A stored rotation forgets whole turns, and playback follows the shorter arc
 * between two of them. A joint that turns by half a turn or more is therefore
 * played too slowly or backwards. Only the joint's own angle, which counts its
 * turns, tells so.
 *
 * @todo A take that is a compiled motion plays the joint itself between two
 *   seconds. The stored frames go then, and this measure with them.
 * @param read The angle of each turning joint at a film second, degrees. A joint left out stands at rest.
 * @param end The end of the take in seconds.
 * @returns One line for each such joint, with the first of its intervals.
 */
export function measureStoredTurns(
  read: (seconds: number) => Readonly<Record<string, number>>,
  end: number,
): string[] {
  const found: Map<string, IFound> = new Map();
  const last: number = AutoMovieRenderFrameGrid.last(end, SCENE_FPS);
  let from: Readonly<Record<string, number>> = read(0);
  for (let frame: number = 1; frame <= last; ++frame) {
    const seconds: number = AutoMovieRenderFrameGrid.time(frame, end, SCENE_FPS);
    const to: Readonly<Record<string, number>> = read(seconds);
    for (const joint of new Set([...Object.keys(from), ...Object.keys(to)])) {
      const degrees: number = (to[joint] ?? 0) - (from[joint] ?? 0);
      if (Math.abs(degrees) < HALF_TURN) continue;
      const known: IFound | undefined = found.get(joint);
      if (known === undefined) found.set(joint, { frame, seconds, degrees, intervals: 1 });
      else ++known.intervals;
    }
    from = to;
  }
  return [...found].map(([joint, { frame, seconds, degrees, intervals }]): string =>
    `${joint} turns ${degrees.toFixed(1)} degrees between stored frames ${frame - 1} and ${frame}, ` +
    `up to ${seconds.toFixed(3)} s, and half a turn or more in ${intervals} of ${last} intervals`);
}

/** The first interval in which one joint turns too far. */
interface IFound {
  readonly frame: number;
  readonly seconds: number;
  readonly degrees: number;

  /** In how many intervals it turns too far. */
  intervals: number;
}
