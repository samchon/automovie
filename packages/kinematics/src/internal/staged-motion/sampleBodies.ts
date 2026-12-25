import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedLoose,
  IAutoMovieStagedPlacement,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";
import type { IPlacedBody } from "./IPlacedBody";
import type { IPlayback } from "./IPlayback";
import type { IPlayedMoment } from "./IPlayedMoment";
import { holdsAt } from "./holdsAt";
import { partedDuring } from "./partedDuring";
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
    const { links: { frames, velocities }, values, rates } = body;
    const spans: readonly (ILooseSpan | null)[] = playback.loose[number]!.map(
      (blocks) => blocks.find(({ block }) => holdsAt(block.interval, played.second, played.side)) ?? null,
    );
    const loose = spans.map((span) => (span
      ? placeLoose(span.block, played.second, played.side, frames, velocities)
      : { places: new Float32Array(0), speeds: velocities && new Float32Array(0) }));
    // A block keeps both for its end alone, so between two steps nobody can go on with them.
    const ends: readonly (IAutoMovieStagedLoose | null)[] = spans.map((span) => (span && played.second === span.block.interval.end ? span.block : null));
    const memory: readonly (Float64Array | null)[] = ends.map((block) => block?.memory ?? null);
    const rest: readonly (Float64Array | null)[] = ends.map((block) => block?.rest ?? null);
    const stated: IAutoMovieStagedBody = playback.motion.bodies[number]!;
    const placement: IAutoMovieStagedPlacement = stated.placements[played.section.placements[number]!]!;
    const parted: readonly number[] = partedDuring(stated, placement).map(({ link }) => link);
    const opened: readonly number[] = (stated.opened ?? [])
      .filter(({ second }) => (played.side === "left" ? second < played.second : second <= played.second))
      .map(({ coupling }) => coupling);
    return {
      ...(memory.some((one) => one !== null) ? { memory } : {}),
      ...(rest.some((one) => one !== null) ? { rest } : {}),
      ...(parted.length > 0 ? { parted } : {}),
      ...(opened.length > 0 ? { opened } : {}),
      type: "present", frames, velocities, values, rates,
      loose: loose.map(({ places }) => places),
      looseSpeeds: velocities && loose.flatMap(({ speeds }) => (speeds ? [speeds] : [])),
      cells: spans.map((span) => span && span.cells),
    };
  });
}
