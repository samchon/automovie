import { AutoMovieEngineViewChain, AutoMovieEngineViewJointedPath } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieViewAxis, IAutoMovieViewAxisJet, IAutoMovieViewChain, IAutoMovieViewJointedPath } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import type { AutoMovieHumanF1PathLaw } from "../../../generation/AutoMovieHumanF1PathLaw";

import { halfLeast } from "./halfLeast";

type IFold = AutoMovieHumanF1PathLaw.IFold;

export function folds(family: IAutoMovieHumanConicLoft.IFamily): IFold[] {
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
  return prepared.turns
    .filter((turn: IAutoMovieViewJointedPath.ITurn): boolean => turn.angle > 0)
    .map((turn: IAutoMovieViewJointedPath.ITurn): IFold => {
      const station: number = turn.start + turn.half;
      const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(station) ?? null;
      let concave: number | null = null;
      if (jet !== null && station >= family.knots[0]! && station <= family.knots.at(-1)!) {
        const bend: readonly number[] = jet.second.origin;
        function dot(a: readonly number[], b: readonly number[]): number {
          return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
        }
        const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(read(station), family.layout);
        if (section.fault !== null) throw new Error("section of " + family.name + " at " + station + ": " + section.fault);
        concave = AutoMovieEngineViewChain.radius(section, Math.atan2(dot(bend, jet.value.v), dot(bend, jet.value.u)));
      }
      const least: number | null = concave === null ? null : halfLeast(turn.angle, concave);
      return { centre: names[turn.centre] ?? String(turn.centre), station, half: turn.half, angle: turn.angle, concave, least, margin: least === null ? null : turn.half / least };
    });
}
