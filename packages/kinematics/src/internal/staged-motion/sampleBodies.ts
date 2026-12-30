import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
  IAutoMovieStagedLoose,
  IAutoMovieStagedLooseMemory,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";
import type { IPlacedBody } from "./IPlacedBody";
import type { IPlayback } from "./IPlayback";
import type { IPlayedMoment } from "./IPlayedMoment";
import { holdsAt } from "./holdsAt";
import { placeLoose } from "./placeLoose";

/**
 * Give every body of the motion as it is played at one second, with its loose parts and with what has come
 * apart on it by then.
 */
export function sampleBodies(
  playback: IPlayback,
  played: IPlayedMoment,
): readonly IAutoMovieStagedSampleBody[] {
  return playback.motion.bodies.map((_, number): IAutoMovieStagedSampleBody => {
    const body: IPlacedBody | undefined = playback.asked[number] ? played.bodies.get(number) : undefined;
    if (!body) return { type: "absent" };
    const side: AutoMovieCompilerSide = body.entered ? "right" : played.side;
    const section = body.entered ?? played.section;
    const { links: { frames, velocities }, values, rates } = body;
    const parted: readonly number[] = section.partedLinks[number]!;
    const opened: readonly number[] = section.opened[number]!;
    const changes = playback.motion.bodies[number]!.ties;
    const ties = changes && tiesAt(changes, played.second, side);
    const looseBlocks = playback.loose[number]!;
    if (looseBlocks.length === 0)
      return {
        ...(ties && { ties }),
        ...(parted.length > 0 ? { parted: parted.slice() } : {}),
        ...(opened.length > 0 ? { opened: opened.slice() } : {}),
        type: "present",
        frames,
        velocities,
        values,
        rates,
        loose: [],
        looseSpeeds: velocities && [],
        cells: [],
      };
    const spans: readonly (ILooseSpan | null)[] = looseBlocks.map(
      (blocks) => findLooseSpan(blocks, played.second, side),
    );
    const loose = spans.map((span) => (span
      ? placeLoose(span.block, played.second, side, frames, velocities)
      : { places: new Float32Array(0), speeds: velocities && new Float32Array(0) }));
    // A block keeps both for its end alone, so between two steps nobody can go on with them.
    const ends: readonly (IAutoMovieStagedLoose | null)[] = spans.map((span) => (span && played.second === span.block.interval.end ? span.block : null));
    const memory: readonly (IAutoMovieStagedLooseMemory | null)[] = ends.map(
      (block) =>
        block?.memory === undefined
          ? null
          : { format: block.memory.format, data: block.memory.data.slice() },
    );
    const rest: readonly (Float64Array | null)[] = ends.map((block) => block?.rest?.slice() ?? null);
    return {
      ...(ties && { ties }),
      ...(memory.some((one) => one !== null) ? { memory } : {}),
      ...(rest.some((one) => one !== null) ? { rest } : {}),
      ...(parted.length > 0 ? { parted: parted.slice() } : {}),
      ...(opened.length > 0 ? { opened: opened.slice() } : {}),
      type: "present", frames, velocities, values, rates,
      loose: loose.map(({ places }) => places),
      looseSpeeds: velocities && loose.flatMap(({ speeds }) => (speeds ? [speeds] : [])),
      cells: spans.map((span) => span?.cells?.slice() ?? null),
    };
  });
}

/** At a change the preceding state still holds on the left. */
function tiesAt(
  changes: readonly IAutoMovieStagedBody.ITieChange[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly IAutoMovieStagedBody.ITieState[] | undefined {
  let low = 0;
  let high = changes.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    const at = changes[middle]!.second;
    if (at < second || (at === second && side === "right")) low = middle + 1;
    else high = middle;
  }
  return changes[low - 1]?.states;
}

/** Binary search sorted loose blocks for the one holding at `(second, side)`. */
function findLooseSpan(
  blocks: readonly ILooseSpan[],
  second: number,
  side: AutoMovieCompilerSide,
): ILooseSpan | null {
  let low: number = 0;
  let high: number = blocks.length - 1;
  while (low <= high) {
    const mid: number = (low + high) >> 1;
    const span: ILooseSpan = blocks[mid]!;
    const { start, end } = span.block.interval;
    if (holdsAt(span.block.interval, second, side)) return span;
    if (side === "left" ? start >= second : start > second) high = mid - 1;
    else if (end <= second) low = mid + 1;
    else break;
  }
  return null;
}
