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
  return playback.motion.bodies.map((staged, number): IAutoMovieStagedSampleBody => {
    const body: IPlacedBody | undefined = playback.asked[number] ? played.bodies.get(number) : undefined;
    if (!body) return { type: "absent" };
    const side: AutoMovieCompilerSide = body.entered ? "right" : played.side;
    const section = body.entered ?? played.section;
    const { links: { frames, velocities }, values, rates } = body;
    const parted: readonly number[] = section.partedLinks[number]!;
    const opened: readonly number[] = section.opened[number]!;
    const { ties: changes } = staged;
    const ties = changes && tiesAt(changes, played.second, side);
    const looseBlocks = playback.loose[number]!;
    const count: number = looseBlocks.length;
    if (count === 0 && !ties && !parted.length && !opened.length)
      return {
        type: "present",
        frames,
        velocities,
        values,
        rates,
        loose: [],
        looseSpeeds: velocities && [],
        cells: [],
      };
    const loose: Float32Array[] = new Array<Float32Array>(count);
    const looseSpeeds: Float32Array[] | null = velocities && new Array<Float32Array>(count);
    const cells: (Uint32Array | null)[] = new Array<Uint32Array | null>(count);
    let memory: (IAutoMovieStagedLooseMemory | null)[] | undefined;
    let rest: (Float64Array | null)[] | undefined;
    for (let i: number = 0; i < count; ++i) {
      const span: ILooseSpan | null = findLooseSpan(looseBlocks[i]!, played.second, side);
      cells[i] = span?.cells?.slice() ?? null;
      if (!span) {
        loose[i] = new Float32Array(0);
        if (looseSpeeds) looseSpeeds[i] = new Float32Array(0);
        continue;
      }
      const block: IAutoMovieStagedLoose = span.block;
      const placed: ReturnType<typeof placeLoose> = placeLoose(block, played.second, side, frames, velocities);
      loose[i] = placed.places;
      if (looseSpeeds) looseSpeeds[i] = placed.speeds!;
      // Only a block's final sample can resume the simulation.
      if (played.second !== block.interval.end) continue;
      if (block.memory !== undefined) {
        memory ??= new Array<IAutoMovieStagedLooseMemory | null>(count).fill(null);
        memory[i] = { format: block.memory.format, data: block.memory.data.slice() };
      }
      if (block.rest !== undefined) {
        rest ??= new Array<Float64Array | null>(count).fill(null);
        rest[i] = block.rest.slice();
      }
    }
    return {
      ...(ties && { ties }),
      ...(memory && { memory }),
      ...(rest && { rest }),
      ...(parted.length > 0 ? { parted: parted.slice() } : {}),
      ...(opened.length > 0 ? { opened: opened.slice() } : {}),
      type: "present", frames, velocities, values, rates,
      loose, looseSpeeds, cells,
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
