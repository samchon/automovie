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
import { placeRoot } from "./placeRoot";

/**
 * Place every computed body at one second and side, a holder before what it holds.
 *
 * The begin of the motion is read from the right and its end from the left, whatever was
 * asked, because nothing lies on the other side.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): stateless time-indexed pose sampling.
 */
export function playMoment(
  playback: IPlayback,
  asked: number,
  facing: AutoMovieCompilerSide,
  rated: boolean,
  cursor?: Int32Array,
): IPlayedMoment {
  const { motion, still, curves, begins, scratch } = playback;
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
  const slot: number = scratch.depth++;
  try {
    let values: Float64Array | undefined = scratch.values[slot];
    if (values === undefined) {
      values = new Float64Array(still.length);
      scratch.values[slot] = values;
    }
    values.set(still);
    let rates: Float64Array | null = null;
    if (rated) {
      let r: Float64Array | undefined = scratch.rates[slot];
      if (r === undefined) {
        r = new Float64Array(still.length);
        scratch.rates[slot] = r;
      } else r.fill(0);
      rates = r;
    }
    evaluateGroups(playback.groups, second, side, values, rates, cursor);

    const bodies: Map<number, IPlacedBody> = new Map();
    for (let o: number = 0; o < section.order.length; ++o) {
      const number: number = section.order[o]!;
      const body: IAutoMovieStagedBody = motion.bodies[number]!;
      const placement: IAutoMovieStagedPlacement = body.placements[section.placements[number]!]!;
      const slots: Int32Array = playback.coordinates[number]!;
      const coordCount: number = slots.length;
      const read: Float64Array = new Float64Array(coordCount);
      const readRates: Float64Array | null = rates ? new Float64Array(coordCount) : null;
      for (let i: number = 0; i < coordCount; ++i) {
        const s: number = slots[i]!;
        read[i] = values[s]!;
        if (readRates !== null) readRates[i] = rates![s]!;
      }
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
      const sectionParted = section.parted[number]!;
      const parted = sectionParted.length === 0
        ? null
        : sectionParted.map(({ link, place, attitude }) => {
            const { root: frame, velocity } = placeRoot(
              values,
              rates,
              curves[place]!,
              curves[attitude]!,
              null,
            );
            return { link, frame, velocity };
          });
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
          ...(parted !== null && { parted }),
        },
      });
      if (!swept.success)
        throw new Error(swept.errors[0]?.reason ?? `The links of ${body.id} were not placed.`);
      bodies.set(number, { links: swept.value, values: own, rates: ownRates });
    }
    return { second, side, section, bodies };
  } finally {
    --scratch.depth;
  }
}
