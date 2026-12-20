import { AutoMovieCoreViewChain } from "@automovie/core";
import { AutoMovieGeometryViewJointedPath } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewChain,
  IAutoMovieViewJointedPath,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionChain } from "../../conic/conic-section/humanConicSectionChain";
import { humanResultReason } from "../../result/humanResultReason";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1PathLaw } from "../f1/AutoMovieHumanF1PathLaw";
import { humanF1PathLawHalfLeast } from "./humanF1PathLawHalfLeast";

/**
 * Every turn of a family against the turn rule: the reach is the family's own section read toward the centre of curvature at the
 * turn's middle, where the curvature is greatest.
 */
export function humanF1PathLawFolds(
  family: IAutoMovieHumanConicLoft.IFamily,
): IFold[] {
  const preparedResult = AutoMovieGeometryViewJointedPath.prepare(
    family.centres,
    family.halves,
  );
  if (!preparedResult.success)
    throw new Error("path of " + family.name + ": " + humanResultReason(preparedResult));
  const prepared = preparedResult.value;
  const names: readonly string[] = HUMAN_F1_PLACING_PATHS[family.name] ?? [];
  const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(family);
  const read: (s: number) => number[] = humanConicLoftReader(family);
  return prepared.turns
    .filter((turn: IAutoMovieViewJointedPath.ITurn): boolean => turn.angle > 0)
    .map((turn: IAutoMovieViewJointedPath.ITurn): IFold => {
      const station: number = turn.start + turn.half;
      const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(station) ?? null;
      let concave: number | null = null;
      if (
        jet !== null && station >= family.knots[0]! && station <= family.knots.at(-1)!
      ) {
        const bend: readonly number[] = jet.second.origin;
        function dot(a: readonly number[], b: readonly number[]): number {
          return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
        }
        const section: IAutoMovieViewChain.ISection = humanConicSectionChain(read(station), family.layout);
        if (section.fault !== null)
          throw new Error("section of " + family.name + " at " + station + ": " + section.fault);
        concave = AutoMovieCoreViewChain.radius(section, Math.atan2(dot(bend, jet.value.v), dot(bend, jet.value.u)));
      }
      const least: number | null = concave === null ? null : humanF1PathLawHalfLeast(turn.angle, concave);
      return { centre: names[turn.centre] ?? String(turn.centre), station, half: turn.half, angle: turn.angle, concave, least, margin: least === null ? null : turn.half / least };
    });
}

type IFold = AutoMovieHumanF1PathLaw.IFold;
