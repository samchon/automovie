import type { AutoMovieCompilerSide, IAutoMovieStagedSample, IAutoMovieStagedSampleBody } from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";
import type { IPlacedBody } from "./IPlacedBody";
import type { IPlayback } from "./IPlayback";
import { holdsAt } from "./holdsAt";
import { placeLoose } from "./placeLoose";
import { playMoment } from "./playMoment";

/** Read every asked body at one second and side, its loose parts with it. */
export function readStagedMotion(
  playback: IPlayback,
  second: number,
  side: AutoMovieCompilerSide,
  rated: boolean,
): IAutoMovieStagedSample {
  const played = playMoment(playback, second, side, rated);
  return {
    second,
    side,
    relations: Int32Array.from(played.section.relations),
    bodies: playback.motion.bodies.map((_, number): IAutoMovieStagedSampleBody => {
      const body: IPlacedBody | undefined = playback.asked[number] ? played.bodies.get(number) : undefined;
      if (!body) return { type: "absent" };
      const { links: { frames, velocities }, values, rates } = body;
      const spans: readonly (ILooseSpan | null)[] = playback.loose[number]!.map(
        (blocks) => blocks.find(({ block }) => holdsAt(block.interval, played.second, played.side)) ?? null,
      );
      return {
        type: "present", frames, velocities, values, rates,
        loose: spans.map((span) => (span ? placeLoose(span.block, played.second, played.side, frames) : new Float32Array(0))),
        cells: spans.map((span) => span && span.cells),
      };
    }),
  };
}
