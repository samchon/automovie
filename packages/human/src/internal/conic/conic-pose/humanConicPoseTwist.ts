import { AutoMovieGeometryViewJointedPath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../conic-loft/humanConicLoftAxis";
import { humanConicPosePath } from "./humanConicPosePath";

/**
 * The roll that brings a posed family's chart on each run to where the run's segment carries the reference chart.
 *
 * On run `k` the angle is read at the run's middle: from the posed path's own chart `u`, carried from `up` by the turns alone, toward
 * `v`, to the reference path's own `u` there, carried likewise, as `carried` maps it into the pose. Each angle is taken on the branch nearest the run
 * before it, and an angle under `NO_TWIST` is none. The roll's knots stand at each run's two ends, with the angle of the run before
 * (the first run: its own) at its start and its own at its end, so the roll holds across every turn; it is the local eased law
 * (`AutoMovieHumanConicLoft.IRoll.eases`), each knot's ease the half length of the turn beside it, none at the path's two ends,
 * and where a run is shorter than its two eases together they share it in proportion. A run whose two angles are equal therefore
 * holds that angle exactly: one natural cubic through every knot stood 1e-9 rad off zero on the thigh of a leg whose foot alone
 * had turned, and a root whose planes must agree to 64 machine epsilons refused it. Absent when no run's angle reaches `NO_TWIST`.
 *
 * A run whose segment does not turn about its own axis on the one before it (`stiff`), as a hand does not on the radius, holds its own
 * angle along its whole length, and the run before it, the forearm that does pronate, ends at that angle: spread along the hand, the
 * wrist's 19 degrees at f1's neutral wrung the palm against the thumb's bone by 5 mm at the thenar.
 *
 * @param reference The family as stored, in the reference pose.
 * @param posed Its centres, halves and `up` at the pose, without a roll.
 * @param carried A direction of the reference pose on run `k`, as that run's segment carries it to the pose.
 * @param stiff Whether run `k`'s segment has no axial turn on the run before it.
 */
export function humanConicPoseTwist(
  reference: IAutoMovieHumanConicLoft.IFamily,
  posed: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves" | "up">,
  carried: (
    run: number,
    direction: AutoMovieVector3Tuple,
  ) => AutoMovieVector3Tuple,
  stiff: (run: number) => boolean = (): boolean => false,
): IAutoMovieHumanConicLoft.IRoll | undefined {
  // A posed path the engine does not admit has no chart to read; the family is refused with the engine's own rule when it is lofted.
  if (
    !AutoMovieGeometryViewJointedPath.prepare(posed.centres, posed.halves).success
  )
    return undefined;
  const [from, to]: IAutoMovieHumanConicPose.IPath[] = [
    humanConicPosePath(reference.centres, reference.halves),
    humanConicPosePath(posed.centres, posed.halves),
  ];
  function ends(c: IAutoMovieHumanConicPose.IPath): [number, number][] {
    return c.lengths.map((_: number, k: number): [number, number] => [
      k === 0 ? 0 : c.starts[k - 1]! + 2 * c.halves[k - 1]!,
      k < c.starts.length ? c.starts[k]! : c.total,
    ]);
  }
  const [runs, placed]: [number, number][][] = [ends(from!), ends(to!)];
  // Both charts are read as the turns alone carry them: a family's own roll rides on top of either and is no twist of a joint.
  const [stored, moved] = [
    humanConicLoftAxis({
      centres: reference.centres,
      halves: reference.halves,
      up: reference.up,
    }),
    humanConicLoftAxis({
      centres: posed.centres,
      halves: posed.halves,
      up: posed.up,
    }),
  ];
  const turned: number[] = [];
  for (let k: number = 0; k < runs!.length; ++k) {
    const target: AutoMovieVector3Tuple = carried(
      k,
      stored.at((runs![k]![0] + runs![k]![1]) / 2).u,
    );
    const frame = moved.at((placed![k]![0] + placed![k]![1]) / 2);
    const angle: number = Math.atan2(
      target[0] * frame.v[0] + target[1] * frame.v[1] + target[2] * frame.v[2],
      target[0] * frame.u[0] + target[1] * frame.u[1] + target[2] * frame.u[2],
    );
    const before: number = turned.at(-1) ?? 0;
    const branch: number = angle +
      2 * Math.PI * Math.round((before - angle) / (2 * Math.PI));
    turned.push(Math.abs(branch) < NO_TWIST ? 0 : branch);
  }
  if (turned.every((angle: number): boolean => angle === 0)) return undefined;
  for (let k: number = turned.length -
    1; k > 0; --k)
    if (stiff(k))
    turned[k -
    1] = turned[k]!;
  const knots: number[] = [];
  const values: number[] = [];
  const eases: number[] = [];
  placed!.forEach(([start, end]: [number, number], k: number): void => {
    // The halves of the turns at this run's two ends, sharing the run where it is shorter than both.
    const [before, after]: [number, number] = [k === 0 ? 0 : to!.halves[k - 1]!, k < to!.halves.length ? to!.halves[k]! : 0];
    const share: number = before + after > end - start ? (end - start) / (before + after) : 1;
    // A joint without a turn's span leaves the run's start on the knot before it, which holds the same angle.
    if (knots.length === 0 || start > knots.at(-1)!) {
      knots.push(start);
      values.push(turned[Math.max(0, k - 1)]!);
      eases.push(before * share);
    }
    knots.push(end);
    values.push(turned[k]!);
    eases.push(after * share);
  });
  return { knots, values, eases };
}

/**
 * Twists under this many radians are none: far above the rounding of an angle between unit vectors (1e-16), far below any joint's motion.
 */
const NO_TWIST: number = 1e-12;
