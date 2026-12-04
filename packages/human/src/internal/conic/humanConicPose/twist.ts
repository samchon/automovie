import { AutoMovieEngineViewJointedPath } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieHumanConicPose } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";

import { path } from "./path";

export function twist(reference: IAutoMovieHumanConicLoft.IFamily, posed: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves" | "up">, carried: (run: number, direction: AutoMovieVector3Tuple) => AutoMovieVector3Tuple, stiff: (run: number) => boolean = (): boolean => false): IAutoMovieHumanConicLoft.IRoll | undefined {
  // A posed path the engine does not admit has no chart to read; the family is refused with the engine's own rule when it is lofted.
  if (!AutoMovieEngineViewJointedPath.prepare(posed.centres, posed.halves).success)
    return undefined;
  const [from, to]: IAutoMovieHumanConicPose.IPath[] = [
    path(reference.centres, reference.halves),
    path(posed.centres, posed.halves),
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
    AutoMovieHumanConicLoft.axis({
      centres: reference.centres,
      halves: reference.halves,
      up: reference.up,
    }),
    AutoMovieHumanConicLoft.axis({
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
    const branch: number = angle + 2 * Math.PI * Math.round((before - angle) / (2 * Math.PI));
    turned.push(Math.abs(branch) < NO_TWIST ? 0 : branch);
  }
  if (turned.every((angle: number): boolean => angle === 0)) return undefined;
  for (let k: number = turned.length - 1; k > 0; --k) if (stiff(k)) turned[k - 1] = turned[k]!;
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

/*
 * Twists under this many radians are none: far above the rounding of an angle between unit vectors (1e-16), far below any joint's motion.
 */
const NO_TWIST: number = 1e-12;
