import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieSoundKey,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsSurfaceRolling,
} from "@automovie/kinematics";

import type { ISlide } from "./ISlide";
import type { IStagedScene } from "./IStagedScene";
import { scrapingAt } from "./scrapingAt";

/**
 * Find what slides audibly on something else in an interval of a staging.
 *
 * Only a relation with a body whose materials state how they scrape can be heard, so
 * only its bodies are read, once for each frame. What holds or rolls is silent, and so
 * is a slide slower than what the tolerance of the staging lets pass between two
 * frames. Each relation sounds by itself, as each foot of a crate does.
 *
 * @param period Seconds between two frames.
 */
export function slides(
  { motion, tolerance }: Pick<IStagedScene, "motion" | "tolerance">,
  { start, end }: IAutoMovieMotionInterval,
  period: number,
): readonly ISlide[] {
  const found: ISlide[] = [];
  const players: Map<
    string,
    ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]["read"]
  > = new Map();
  const sampleSeries: Map<string, readonly IAutoMovieStagedSample[]> =
    new Map();

  function playerFor(
    sides: readonly IAutoMovieResolvedFrame[],
  ): {
    readonly key: string;
    readonly read: ReturnType<
      typeof AutoMovieKinematicsMotionPlaying.prepare
    >["value"]["read"];
  } {
    const hasDerived: boolean = sides.some(
      ({ type }): boolean => type === "derived",
    );
    let key: string;
    let bodies: Int32Array | undefined;
    if (hasDerived) {
      key = "*";
    } else {
      const unique: number[] = [];
      for (const side of sides) {
        if (
          side.type !== "derived" &&
          side.body !== -1 &&
          !unique.includes(side.body)
        )
          unique.push(side.body);
      }
      unique.sort((a: number, b: number): number => a - b);
      key = unique.join(",");
      bodies = Int32Array.from(unique);
    }
    let read = players.get(key);
    if (read === undefined) {
      read = AutoMovieKinematicsMotionPlaying.prepare({
        motion,
        ...(bodies === undefined ? {} : { bodies }),
      }).value.read;
      players.set(key, read);
    }
    return { key, read };
  }

  for (const relation of motion.relations) {
    const sides: readonly IAutoMovieResolvedFrame[] = [relation.a, relation.b];
    const from: number = Math.max(start, relation.interval.start);
    const to: number = Math.min(end, relation.interval.end);
    if (from >= to || !sides.some((side): boolean => side.type !== "derived" && side.body !== -1 &&
      !!motion.bodies[side.body]!.rig.rig.materials?.some((
        { scraping },
      ): boolean => scraping !== undefined)))
      continue;
    const touchAt: ReturnType<typeof AutoMovieKinematicsSurfaceRolling.prepareTouch> = AutoMovieKinematicsSurfaceRolling.prepareTouch(
      {
        bodies: motion.bodies,
        a: relation.a,
        b: relation.b,
        still: tolerance.distance / period,
      },
    );
    const { key: bodyKey, read } = playerFor(sides);
    const count: number = Math.max(1, Math.ceil((to - from) / period - 1e-6));
    const seriesKey: string = `${bodyKey}|${from}|${to}|${count}`;
    let samples: readonly IAutoMovieStagedSample[] | undefined =
      sampleSeries.get(seriesKey);
    if (samples === undefined) {
      const built: IAutoMovieStagedSample[] = new Array(count + 1);
      for (let i: number = 0; i <= count; ++i) {
        const at: number = ((to - from) * i) / count;
        built[i] = read(
          i === count
            ? { second: to, side: "left", rates: true }
            : { second: from + at, rates: true },
        );
      }
      samples = built;
      sampleSeries.set(seriesKey, samples);
    }
    const speeds: IAutoMovieSoundKey[] = [];
    let loudest: { readonly slip: number; readonly point: IAutoMovieVector3; readonly sample: IAutoMovieStagedSample } | null = null;
    let unread: string | null = null;
    for (let i: number = 0; i <= count && unread === null; ++i) {
      const at: number = (to - from) * i / count;
      const sample: IAutoMovieStagedSample = samples[i]!;
      const touch: IAutoMovieStagingResult<AutoMovieKinematicsSurfaceRolling.ITouching, null> = touchAt(
        sample,
      );
      if (!touch.success) {
        unread = touch.errors[0]!.reason;
        continue;
      }
      const { state, slip, point } = touch.value;
      speeds.push({ at, value: state === "slides" ? slip : 0 });
      if (state === "slides" && slip > (loudest?.slip ??
        0))
        loudest = { slip, point, sample };
    }
    if (unread !== null) {
      found.push({ relation, second: from, unread });
      continue;
    }
    if (loudest === null) continue;
    const { point, sample } = loudest;
    const powers: readonly number[] = sides.map((side): number | undefined => scrapingAt(motion, sample, side, point))
      .filter((power): power is number => power !== undefined);
    if (powers.length)
      found.push({ relation, second: from, unread: null, point, speeds,
        power: powers.reduce((sum, power): number => sum + power, 0) / powers.length });
  }
  return found;
}
