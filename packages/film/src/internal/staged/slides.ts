import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieSoundKey,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagedSampling,
  AutoMovieKinematicsSurfaceRolling,
} from "@automovie/kinematics";

import type { ISlide } from "./ISlide";
import type { IStagedScene } from "./IStagedScene";
import { prepareBodyPlayers } from "./prepareBodyPlayers";
import { prepareSolidSearch } from "./prepareSolidSearch";
import { scrapingAt } from "./scrapingAt";

/**
 * Find what slides audibly on something else in an interval of a staging.
 *
 * Only a relation with a body whose materials state how they scrape can be heard, so
 * only its bodies are read, once for each frame. What holds or rolls is silent, and so
 * is a slide slower than what the tolerance of the staging lets pass between two
 * frames. Each relation sounds by itself, as each foot of a crate does.
 *
 * Prepared solid geometry is shared across slides (and optionally with contact
 * preparation via `search`), and samples are read lazily so an unreadable
 * sample stops reading immediately instead of sampling the rest of the span (#8296).
 *
 * @param period Seconds between two frames.
 */
export function slides(
  { motion, tolerance, playerFor = prepareBodyPlayers(motion) }:
    Pick<IStagedScene, "motion" | "tolerance"> & Partial<Pick<IStagedScene, "playerFor">>,
  { start, end }: IAutoMovieMotionInterval,
  period: number,
  search: AutoMovieKinematicsStagedSampling.SolidSearch = prepareSolidSearch(),
): readonly ISlide[] {
  const found: ISlide[] = [];
  const sampleSeries: Map<string, (IAutoMovieStagedSample | undefined)[]> =
    new Map();
  const bodyHasScraping: readonly boolean[] = motion.bodies.map(
    ({ rig }): boolean =>
      rig.rig.materials?.some(({ scraping }): boolean => scraping !== undefined) ===
      true,
  );

  for (const relation of motion.relations) {
    const sides: readonly IAutoMovieResolvedFrame[] = [relation.a, relation.b];
    const from: number = Math.max(start, relation.interval.start);
    const to: number = Math.min(end, relation.interval.end);
    const scrapingSides: readonly IAutoMovieResolvedFrame[] = sides.filter(
      (side): boolean =>
        side.type !== "derived" &&
        side.body !== -1 &&
        bodyHasScraping[side.body] === true,
    );
    if (from >= to || scrapingSides.length === 0) continue;
    const touchAt: ReturnType<typeof AutoMovieKinematicsSurfaceRolling.prepareTouch> = AutoMovieKinematicsSurfaceRolling.prepareTouch(
      {
        bodies: motion.bodies,
        a: relation.a,
        b: relation.b,
        still: tolerance.distance / period,
      },
    );
    const bodies = new Set<number>();
    for (const side of sides)
      if (side.type !== "derived" && side.body >= 0) bodies.add(side.body);
    const { key: bodyKey, read } = playerFor(
      sides.some((side): boolean => side.type === "derived") ? undefined : bodies,
    );
    const count: number = Math.max(1, Math.ceil((to - from) / period - 1e-6));
    const seriesKey: string = `${bodyKey}|${from}|${to}|${count}`;
    let samples: (IAutoMovieStagedSample | undefined)[] | undefined =
      sampleSeries.get(seriesKey);
    if (samples === undefined) {
      samples = new Array<IAutoMovieStagedSample | undefined>(count + 1);
      sampleSeries.set(seriesKey, samples);
    }
    const speeds: IAutoMovieSoundKey[] = [];
    let loudest: { readonly slip: number; readonly point: IAutoMovieVector3; readonly sample: IAutoMovieStagedSample } | null = null;
    let unread: string | null = null;
    for (let i: number = 0; i <= count; ++i) {
      const at: number = ((to - from) * i) / count;
      let sample: IAutoMovieStagedSample | undefined = samples[i];
      if (sample === undefined) {
        sample = read(
          i === count
            ? { second: to, side: "left", rates: true }
            : { second: from + at, rates: true },
        );
        samples[i] = sample;
      }
      const touch: IAutoMovieStagingResult<AutoMovieKinematicsSurfaceRolling.ITouching, null> = touchAt(
        sample,
      );
      if (!touch.success) {
        unread = touch.errors[0]!.reason;
        break;
      }
      const { state, slip, point } = touch.value;
      speeds.push({ at, value: state === "slides" ? slip : 0 });
      if (state === "slides" && slip > (loudest?.slip ?? 0))
        loudest = { slip, point, sample };
    }
    if (unread !== null) {
      found.push({ relation, second: from, unread });
      continue;
    }
    if (loudest === null) continue;
    const { point, sample } = loudest;
    let sum: number = 0;
    let powerCount: number = 0;
    for (const side of scrapingSides) {
      const power: number | undefined = scrapingAt(
        motion,
        sample,
        side,
        point,
        search,
      );
      if (power !== undefined) {
        sum += power;
        ++powerCount;
      }
    }
    if (powerCount > 0)
      found.push({
        relation,
        second: from,
        unread: null,
        point,
        speeds,
        power: sum / powerCount,
      });
  }
  return found;
}
