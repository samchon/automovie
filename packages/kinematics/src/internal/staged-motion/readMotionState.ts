import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedPlacement,
  IAutoMovieStagedState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { IPlayback } from "./IPlayback";
import { momentWithin } from "./momentWithin";
import { playMoment } from "./playMoment";
import { prepareStagedMotion } from "./prepareStagedMotion";
import { sampleBodies } from "./sampleBodies";
import { stagedFinding } from "./stagedFinding";

/**
 * Take over everything that a motion hands on at one second.
 *
 * Places and rates are those of the player. The place of a held root is copied from its curves,
 * so whoever goes on from here starts with the same bits and not with a difference of two frames.
 */
export function readMotionState(
  { motion, second, side: facing }: AutoMovieKinematicsMotionPlaying.IMoment,
): IAutoMovieStagingResult<IAutoMovieStagedState, IAutoMovieStagedState> {
  const { start, end } = motion.interval;
  const moment: ReturnType<typeof momentWithin> = momentWithin(
    motion.interval,
    second >= start ? second : start,
    facing,
  );
  const playback: IPlayback = prepareStagedMotion(
    motion,
    motion.bodies.map(() => true),
    undefined,
    moment,
  );

  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (!(second >= start && second <= end))
    errors.push(stagedFinding(PRODUCER, {
      kind: "range", segments: ["second"], value: second, expected: `A second from ${start} to ${end}`,
      reason: "The motion has no state there, so that of its nearest end is given.", fix: "Ask for a second inside the motion.",
    }));
  const played = playMoment(playback, moment.second, moment.side, true);
  const { section } = played;
  const read = (number: number): Float64Array => {
    const curve = motion.curves[number]!;
    const out: Float64Array = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      played.second,
      played.side,
      out,
    );
    return out;
  };
  const samples = sampleBodies(playback, played);
  // A held placement names the relation of the motion. A continuation
  // numbers only the relations that hold on this side of the cut.
  const numbers = new Map<number, number>();
  section.relations.forEach((relation, index) => numbers.set(relation, index));
  const state: IAutoMovieStagedState = {
    bodies: motion.bodies.map(({ id, rig, placements }, number) => {
      const placement: IAutoMovieStagedPlacement | undefined = placements[section.placements[number]!];
      if (placement?.type !== "held")
        return { id, rig, sample: samples[number]!, held: null };
      const relation: number = numbers.get(placement.relation) ?? -1;
      if (relation < 0) {
        errors.push(
          stagedFinding(PRODUCER, {
            kind: "damaged",
            segments: [
              "motion",
              "bodies",
              number,
              "placements",
              section.placements[number]!,
              "relation",
            ],
            value: placement.relation,
            expected: `The number of a relation that holds at ${played.second} s`,
            reason: `${id} is carried there by a relation that does not hold, so its place is given in the world alone.`,
            fix: "Compile the staging again, or load an undamaged file.",
          }),
        );
        return { id, rig, sample: samples[number]!, held: null };
      }
      const raw: Float64Array = read(placement.attitude);
      const length: number = Math.sqrt(
        raw.reduce((sum, one) => sum + one * one, 0),
      );
      return {
        id,
        rig,
        sample: samples[number]!,
        held: {
          relation,
          body: placement.body,
          link: placement.link,
          place: read(placement.place),
          attitude: raw.map((one) => one / length),
        },
      };
    }),
    relations: Array.from(section.relations, (number) => {
      const { a, b, lead } = motion.relations[number]!;
      return { a, b, lead: lead < 0 ? 1 : read(lead)[0]! };
    }),
  };
  return errors.length
    ? { success: false, value: state, errors }
    : { success: true, value: state };
}

const PRODUCER: string = "AutoMovieKinematicsMotionPlaying.state";
