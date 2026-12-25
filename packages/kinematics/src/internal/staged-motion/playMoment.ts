import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlacedBody } from "./IPlacedBody";
import type { IPlayback } from "./IPlayback";
import type { IPlayedMoment } from "./IPlayedMoment";
import type { ISection } from "./ISection";
import { evaluateGroups } from "./evaluateGroups";
import { locatePiece } from "./locatePiece";
import { partedDuring } from "./partedDuring";
import { placeRoot } from "./placeRoot";

/**
 * Place every computed body at one second and side, a holder before what it holds.
 *
 * The begin of the motion is read from the right and its end from the left, whatever was
 * asked, because nothing lies on the other side.
 *
 * @reference ozz-animation `744eb9d9` (MIT), `src/animation/runtime/sampling_job.cc`,
 *   `UpdateCache`: a sample is a function of its time. The memory of the last sample that
 *   saves its search is not taken, so nothing is kept between two readings.
 */
export function playMoment(
  playback: IPlayback,
  asked: number,
  facing: AutoMovieCompilerSide,
  rated: boolean,
): IPlayedMoment {
  const { motion, still, curves, begins } = playback;
  const { start, end } = motion.interval;
  const second: number = Math.min(Math.max(asked, start), end);
  const side: AutoMovieCompilerSide = second <= start
    ? "right"
    : second >= end
      ? "left"
      : facing;
  const section: ISection = playback.sections[locatePiece(
    begins,
    begins.length,
    second,
    side,
  )]!;
  const values: Float64Array = Float64Array.from(still);
  const rates: Float64Array | null = rated
    ? new Float64Array(still.length)
    : null;
  evaluateGroups(playback.groups, second, side, values, rates);

  const bodies: Map<number, IPlacedBody> = new Map();
  for (const number of section.order) {
    const body: IAutoMovieStagedBody = motion.bodies[number]!;
    const placement: IAutoMovieStagedPlacement = body.placements[section.placements[number]!]!;
    const slots: Int32Array = playback.coordinates[number]!;
    const read: Float64Array = Float64Array.from(slots, (slot) => values[slot]!);
    const readRates: Float64Array | null = rates &&
      Float64Array.from(slots, (
      slot,
    ) => rates[slot]!);
    const whole: IPlayback["wholes"][number] = playback.wholes[number]!;
    const own: Float64Array = whole ? whole.values(read) : read;
    const ownRates: Float64Array | null = whole && readRates
      ? whole.rates(own, readRates)
      : readRates;
    const root = placeRoot(
      values,
      rates,
      curves[placement.place]!,
      curves[placement.attitude]!,
      placement.type === "held"
        ? { ...bodies.get(placement.body)!.links, link: placement.link }
        : null,
    );
    const parted = partedDuring(body, placement).map(
      ({ link, place, attitude }) => {
        const { root: frame, velocity } = placeRoot(
          values,
          rates,
          curves[place]!,
          curves[attitude]!,
          null,
        );
        return { link, frame, velocity };
      },
    );
    const masses: IPlayback["masses"][number] = playback.masses[number]!;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      ...(masses && { masses }),
      rig: body.rig,
      want: { ...playback.wants[number]!, velocities: rated },
      pose: {
        body: number,
        ...root,
        values: own,
        rates: ownRates,
        ...(parted.length > 0 && { parted }),
      },
    });
    if (!swept.success)
      throw new Error(swept.errors[0]?.reason ?? `The links of ${body.id} were not placed.`);
    bodies.set(number, { links: swept.value, values: own, rates: ownRates });
  }
  return { second, side, section, bodies };
}
