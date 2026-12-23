import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
  IAutoMovieStagedPlacement,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlayback } from "./IPlayback";
import type { ISection } from "./ISection";
import { evaluateGroups } from "./evaluateGroups";
import { locatePiece } from "./locatePiece";
import { placeRoot } from "./placeRoot";

/**
 * Read every asked body at one second and side.
 *
 * The begin of the motion is read from the right and its end from the left, whatever was
 * asked, because nothing lies on the other side.
 *
 * @reference ozz-animation `744eb9d9` (MIT), `src/animation/runtime/sampling_job.cc`,
 *   `UpdateCache`: a sample is a function of its time. The memory of the last sample that
 *   saves its search is not taken, so nothing is kept between two readings.
 */
export function readStagedMotion(
  playback: IPlayback,
  second: number,
  side: AutoMovieCompilerSide,
  rated: boolean,
): IAutoMovieStagedSample {
  const { motion, still, curves, begins } = playback;
  const { start, end } = motion.interval;
  const at: number = Math.min(Math.max(second, start), end);
  const from: AutoMovieCompilerSide = at <= start ? "right" : at >= end ? "left" : side;
  const section: ISection = playback.sections[locatePiece(begins, begins.length, at, from)]!;
  const values: Float64Array = Float64Array.from(still);
  const rates: Float64Array | null = rated ? new Float64Array(still.length) : null;
  evaluateGroups(playback.groups, at, from, values, rates);

  const present: Map<number, IAutoMovieStagedSamplePresent> = new Map();
  for (const number of section.order) {
    const body: IAutoMovieStagedBody = motion.bodies[number]!;
    const placement: IAutoMovieStagedPlacement = body.placements[section.placements[number]!]!;
    const slots: Int32Array = playback.coordinates[number]!;
    const own: Float64Array = Float64Array.from(slots, (slot) => values[slot]!);
    const ownRates: Float64Array | null = rates && Float64Array.from(slots, (slot) => rates[slot]!);
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: body.rig,
      want: { velocities: rated },
      pose: {
        body: number,
        ...placeRoot(
          values,
          rates,
          curves[placement.place]!,
          curves[placement.attitude]!,
          placement.type === "held" ? { ...present.get(placement.body)!, link: placement.link } : null,
        ),
        values: own,
        rates: ownRates,
      },
    });
    if (!swept.success) throw new Error(swept.errors[0]?.reason ?? `The links of ${body.id} were not placed.`);
    const loose = body.rig.rig.loose ?? [];
    present.set(number, {
      type: "present",
      frames: swept.value.frames,
      velocities: swept.value.velocities,
      values: own,
      rates: ownRates,
      loose: loose.map(() => new Float32Array(0)),
      cells: loose.map(() => null),
    });
  }
  return {
    second,
    side,
    relations: Int32Array.from(section.relations),
    bodies: motion.bodies.map(
      (_, number): IAutoMovieStagedSampleBody => (playback.asked[number] && present.get(number)) || { type: "absent" },
    ),
  };
}
