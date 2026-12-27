import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { firstExistence } from "../frame-reading/firstExistence";
import type { IPlayback } from "../staged-motion/IPlayback";
import type { IPlayedMoment } from "../staged-motion/IPlayedMoment";
import { massBodies } from "../staged-motion/massBodies";
import { playMoment } from "../staged-motion/playMoment";
import { prepareStagedMotion } from "../staged-motion/prepareStagedMotion";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameReading } from "./IFrameReading";

/**
 * Prepare the body selections of one report, one each for the played and laid motion.
 *
 * Only a complete preparation replaces the previous reader. A player that has borrowed
 * either reader can keep using it even during a nested preparation.
 */
export function prepareFrameReaders(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion | null,
): (
  motion: IAutoMovieStagedMotion,
  named: ReadonlySet<number>,
  roots: Int32Array | null,
) => IFrameReader {
  let current: ISelection | undefined;
  let original: ISelection | undefined;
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
    const next: ISelection = build(motion, named, roots);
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
): ISelection {
  const selection: number[] = [...named].sort((a, b) => a - b);
  if (roots !== null) {
    // Include every possible carrier, even for a held or delayed mass.
    // A single sweep then sees each joint on the correct side of a split.
    const firstOf = firstExistence(motion);
    const weighed: ReadonlySet<number> = massBodies(motion, roots);
    const wants: Map<number, AutoMovieKinematicsTreeSweep.IWant> = new Map<number, AutoMovieKinematicsTreeSweep.IWant>();
    for (const body of weighed) wants.set(body, { mass: true });
    const playback: IPlayback = prepareStagedMotion(
      motion,
      motion.bodies.map(
        (_: IAutoMovieStagedBody, i: number): boolean => named.has(i) || weighed.has(i),
      ),
      wants,
    );
    const read: IFrameReader = (second, side, stated = false) => {
      const played: IPlayedMoment = playMoment(
        playback,
        second,
        side,
        true,
        undefined,
        stated ? firstOf : undefined,
      );
      return {
        sweeps: motion.bodies.map(
          (
            _: IAutoMovieStagedBody,
            i: number,
          ): IFrameReading["sweeps"][number] => played.bodies.get(i)?.links ?? null,
        ),
        relations: played.section.relations,
      };
    };
    return {
      named: selection,
      roots: roots.slice(),
      read,
      complete: playback.findings.length === 0,
    };
  }
  const prepared: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> = AutoMovieKinematicsMotionPlaying.prepare(
    {
      motion,
      bodies: Int32Array.from(selection),
    },
  );
  const read: IFrameReader = (second, side, stated = false) => {
    const sample: IAutoMovieStagedSample = prepared.value.read({
      second,
      side,
      rates: true,
      stated,
    });
    return {
      sweeps: sample.bodies.map(
        (
          body: IAutoMovieStagedSample["bodies"][number],
        ): IFrameReading["sweeps"][number] =>
          body.type === "absent"
            ? null
            : {
                frames: body.frames,
                velocities: body.velocities,
                derivatives: null,
                mass: null,
              },
      ),
      relations: sample.relations,
    };
  };
  return { named: selection, roots, read, complete: prepared.success };
}
