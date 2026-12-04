import { AutoMovieEngineViewJointedPath } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieViewAxis, IAutoMovieViewJointedPath } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import type { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";

import { section } from "./section";

type ITurn = AutoMovieHumanF1Centres.ITurn;

export function turns(family: IAutoMovieHumanConicLoft.IFamily): ITurn[] {
  const preparedResult = AutoMovieEngineViewJointedPath.prepare(
    family.centres,
    family.halves,
  );
  if (!preparedResult.success) throw new Error("path of " + family.name + ": " + preparedResult.reason);
  const prepared = preparedResult.value;
  const names: readonly string[] = AutoMovieHumanF1Placing.PATHS[family.name] ?? [];
  const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(family);
  const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(
    family,
  );
  return prepared.turns.map((turn: IAutoMovieViewJointedPath.ITurn): ITurn => {
    const station: number = turn.start + turn.half;
    const centre: readonly number[] = family.centres[turn.centre]!;
    const at: readonly number[] = axis.at(station).origin;
    const inside: boolean = station >= family.knots[0]! && station <= family.knots.at(-1)!;
    return {
      centre: names[turn.centre] ?? String(turn.centre),
      half: turn.half,
      angle: turn.angle,
      setback: turn.setback,
      gap: Math.hypot(at[0]! - centre[0]!, at[1]! - centre[1]!, at[2]! - centre[2]!),
      station,
      radius: inside ? section(family, read, station).radius : null,
    };
  });
}
