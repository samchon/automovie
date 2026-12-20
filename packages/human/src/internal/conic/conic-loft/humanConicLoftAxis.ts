import {
  AutoMovieGeometryNaturalSpline,
  AutoMovieGeometryViewAxis,
  AutoMovieGeometryViewAxisJet,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
  IAutoMovieLoftSectionFrame,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";
import { humanConicRecentreAxis } from "../conic-recentre/humanConicRecentreAxis";
import { humanConicLoftEased } from "./humanConicLoftEased";

/**
 * The part's path as the engine reads it, its chart turned by the part's
 * roll and its origin on the part's origin line.
 *
 * The origin line is applied last, in the rolled chart the section values are
 * written in. Absent, or with every shift zero, the result is the path's
 * own axis object, so a family without a line reads exactly as before the
 * line existed.
 */
export function humanConicLoftAxis(
  family: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "centres" | "halves" | "up" | "roll" | "native"
  > &
    Partial<Pick<IAutoMovieHumanConicLoft.IFamily, "origin" | "knots">>,
): IAutoMovieViewAxis.IAxis {
  if (family.native !== undefined) return family.native.axis;
  const base: IAutoMovieViewAxis.IAxis = carried(family);
  const line: IAutoMovieHumanConicRecentre.ILine | undefined = family.origin;
  if (
    line === undefined ||
    (line.u.every((x: number): boolean => x === 0) &&
      line.v.every((x: number): boolean => x === 0))
  )
    return base;
  if (family.knots === undefined)
    throw new Error("path: an origin line needs the family's knots");
  return humanConicRecentreAxis(base, family.knots, line);
}

/**
 * The path through the centres with its chart turned by the roll: the line
 * the origin line is measured from.
 */
function carried(
  family: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "centres" | "halves" | "up" | "roll"
  >,
): IAutoMovieViewAxis.IAxis {
  const madeResult: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> =
    AutoMovieGeometryViewAxis.jointed(family.centres, family.halves, family.up);
  if (!madeResult.success)
    throw new Error("path: " + humanResultReason(madeResult));
  const made: IAutoMovieViewAxis.IAxis = madeResult.value;
  if (family.roll === undefined) return made;
  const base: IAutoMovieViewAxis.IAxis = made;
  let readAngle: (station: number) => number;
  let readJet: (station: number) => [number, number, number];
  if (family.roll.eases !== undefined) {
    const eased: (station: number) => [number, number, number] =
      humanConicLoftEased(family.roll);
    readAngle = (station: number): number => eased(station)[0];
    readJet = eased;
  } else {
    const spline: IAutoMovieNaturalCubicSpline =
      AutoMovieGeometryNaturalSpline.create(
        [...family.roll.knots],
        [...family.roll.values],
      );
    readAngle = (station: number): number =>
      AutoMovieGeometryNaturalSpline.evaluate(spline, station);
    readJet = (station: number): [number, number, number] =>
      AutoMovieGeometryNaturalSpline.read(spline, station);
  }
  // With c = cos(a) and s = sin(a): u' = c u + s v and v' = c v - s u, so with the angle's derivatives a' and a'' along the station,
  // u'_1 = c u_1 + s v_1 + a' v', v'_1 = c v_1 - s u_1 - a' u', and
  // u'_2 = c u_2 + s v_2 + 2 a' (c v_1 - s u_1) + a'' v' - a'^2 u', v'_2 = c v_2 - s u_2 - 2 a' (c u_1 + s v_1) - a'' u' - a'^2 v'.
  function turn(
    u: readonly number[],
    v: readonly number[],
    c: number,
    s: number,
  ): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
    const u0: number = u[0]!;
    const u1: number = u[1]!;
    const u2: number = u[2]!;
    const v0: number = v[0]!;
    const v1: number = v[1]!;
    const v2: number = v[2]!;
    return [
      [c * u0 + s * v0, c * u1 + s * v1, c * u2 + s * v2],
      [c * v0 - s * u0, c * v1 - s * u1, c * v2 - s * u2],
    ];
  }
  const baseJet: IAutoMovieViewAxis.IAxis["jet"] = base.jet;
  return {
    at: (station: number): IAutoMovieLoftSectionFrame => {
      const frame: IAutoMovieLoftSectionFrame = base.at(station);
      const angle: number = readAngle(station);
      const [u, v]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = turn(
        frame.u,
        frame.v,
        Math.cos(angle),
        Math.sin(angle),
      );
      return { origin: frame.origin, u, v };
    },
    ...(baseJet === undefined
      ? {}
      : {
          jet: (
            station: number,
            parameter?: IAutoMovieConstructionOutlineParameter,
          ): IAutoMovieViewAxisJet.IJet | null => {
            const jet: IAutoMovieViewAxisJet.IJet | null = baseJet(station);
            if (jet === null) return null;
            const [a, a1, a2]: [number, number, number] = readJet(station);
            const c: number = Math.cos(a);
            const s: number = Math.sin(a);
            const [u, v]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
              turn(jet.value.u, jet.value.v, c, s);
            const [u1, v1]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
              turn(jet.first.u, jet.first.v, c, s);
            const [u2, v2]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
              turn(jet.second.u, jet.second.v, c, s);
            const a1Sq: number = a1 * a1;
            const twoA1: number = 2 * a1;
            const rolled: IAutoMovieViewAxisJet.IJet = {
              value: { origin: jet.value.origin, u, v },
              first: {
                origin: jet.first.origin,
                u: [
                  u1[0] + a1 * v[0],
                  u1[1] + a1 * v[1],
                  u1[2] + a1 * v[2],
                ],
                v: [
                  v1[0] - a1 * u[0],
                  v1[1] - a1 * u[1],
                  v1[2] - a1 * u[2],
                ],
              },
              second: {
                origin: jet.second.origin,
                u: [
                  u2[0] + twoA1 * v1[0] + a2 * v[0] - a1Sq * u[0],
                  u2[1] + twoA1 * v1[1] + a2 * v[1] - a1Sq * u[1],
                  u2[2] + twoA1 * v1[2] + a2 * v[2] - a1Sq * u[2],
                ],
                v: [
                  v2[0] - twoA1 * u1[0] - a2 * u[0] - a1Sq * v[0],
                  v2[1] - twoA1 * u1[1] - a2 * u[1] - a1Sq * v[1],
                  v2[2] - twoA1 * u1[2] - a2 * u[2] - a1Sq * v[2],
                ],
              },
            };
            return AutoMovieGeometryViewAxisJet.parameter(
              rolled,
              parameter,
              station,
            );
          },
        }),
  };
}
