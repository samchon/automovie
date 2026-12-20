import { AutoMovieGeometryViewJointedPath } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewJointedPath,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanResultReason } from "../../result/humanResultReason";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1Centres } from "../f1/AutoMovieHumanF1Centres";
import { humanF1CentresSection } from "./humanF1CentresSection";

/**
 * A family's turns, measured: each interior centre's stored half length beside the turn's angle, set-back, distance from its centre and
 * the section's mean guide reach at the turn's middle.
 */
export function humanF1CentresTurns(
  family: IAutoMovieHumanConicLoft.IFamily,
): ITurn[] {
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
      gap: Math.hypot(
        at[0]! - centre[0]!,
        at[1]! - centre[1]!,
        at[2]! - centre[2]!,
      ),
      station,
      radius: inside
        ? humanF1CentresSection(family, read, station).radius
        : null,
    };
  });
}

type ITurn = AutoMovieHumanF1Centres.ITurn;
