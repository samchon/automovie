import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { firstExistence } from "../frame-reading/firstExistence";
import type { IPlayback } from "../staged-motion/IPlayback";
import type { IPlayedMoment } from "../staged-motion/IPlayedMoment";
import { massBodies } from "../staged-motion/massBodies";
import { playMoment } from "../staged-motion/playMoment";
import { pointsAt } from "../staged-motion/pointsAt";
import { prepareStagedMotion } from "../staged-motion/prepareStagedMotion";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameReading } from "./IFrameReading";

/**
 * Prepare the body selections of one report, one each for the played and laid motion.
 *
 * Only a complete preparation replaces the previous reader. A player that has borrowed
 * either reader can keep using it even during a nested preparation.
 *
 * @param weigh Weighs the links of each rig for whoever measures beside these readers. The same rigs
 *   play both motions, so both share it.
 */
export function prepareFrameReaders(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion | null,
  weigh: ReturnType<typeof prepareWeights> = prepareWeights(),
): (
  motion: IAutoMovieStagedMotion,
  named: ReadonlySet<number>,
  roots: Int32Array | null,
) => IFrameReader {
  let current: ISelection | undefined;
  let original: ISelection | undefined;
  let selections: Map<IAutoMovieStagedMotion, (roots: Int32Array) => ReadonlySet<number>> | undefined;
  return (motion, named, roots) => {
    const last: ISelection | undefined = motion === played
      ? current
      : motion === laid
        ? original
        : undefined;
    if (last && last.named.length === named.size &&
        last.named.every((body) => named.has(body)) &&
        (roots === null ? last.roots === null :
          last.roots !== null && last.roots.length === roots.length &&
          roots.every((body, index) => body === last.roots![index])))
      return last.read;
    const masses: ReadonlySet<number> | null = roots === null ? null : massBodies(
      motion,
      roots,
      motion === played || motion === laid ? (selections ??= new Map()) : undefined,
    );
    const next: ISelection = build(motion, named, roots, masses, weigh);
    if (next.complete) {
      if (motion === played) current = next;
      else if (motion === laid) original = next;
    }
    return next.read;
  };
}

interface ISelection {
  readonly named: readonly number[];
  readonly roots: Int32Array | null;
  readonly read: IFrameReader;
  readonly complete: boolean;
}

function build(
  motion: IAutoMovieStagedMotion,
  named: ReadonlySet<number>,
  roots: Int32Array | null,
  masses: ReadonlySet<number> | null,
  weigh: ReturnType<typeof prepareWeights>,
): ISelection {
  const selection: number[] = [...named].sort((a, b) => a - b);
  // Sweep every possible carrier of a held or delayed mass, but only emit
  // the links a frame can read. A full sample would also place loose parts.
  const wants = new Map<number, AutoMovieKinematicsTreeSweep.IWant>();
  if (masses !== null)
    for (const body of masses) wants.set(body, { mass: true });
  const asked = motion.bodies.map((_, body) => named.has(body) || wants.has(body));
  const selected = asked.flatMap((keep, body) => keep ? [body] : []);
  const playback: IPlayback = prepareStagedMotion(motion, asked, wants, null, weigh);
  const firstOf = firstExistence(motion);
  const read: IFrameReader = Object.assign(
    (
      second: number,
      side: Parameters<IFrameReader>[1],
      stated: boolean = false,
    ): IFrameReading => {
      const played: IPlayedMoment = playMoment(
        playback, second, side, true, undefined, stated ? firstOf : undefined,
      );
      const sweeps: IFrameReading["sweeps"][number][] = [];
      for (const body of selected)
        sweeps[body] = played.bodies.get(body)?.links ?? null;
      return { sweeps, relations: played.section.relations, played };
    },
    { playback },
  );
  return {
    named: selection,
    roots: roots?.slice() ?? null,
    read,
    complete: playback.findings.length === 0 &&
      selection.every((body) => pointsAt(body, motion.bodies.length)),
  };
}
