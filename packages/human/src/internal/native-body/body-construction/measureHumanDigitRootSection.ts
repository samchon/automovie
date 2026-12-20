import { AutoMovieGeometryLoftPoint } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import type { IHumanDigitFanSampling } from "./IHumanDigitFanSampling";

/** Intersect the child's longitudinal curves with the parent's terminal plane. */
export function measureHumanDigitRootSection(
  parent: IAutoMovieHumanConicLoft.IFamily,
  child: IAutoMovieHumanConicLoft.IFamily,
  sampling: IHumanDigitFanSampling,
  phases: number = sampling.rootPhases,
): {
  plane: {
    origin: AutoMovieVector3Tuple;
    u: AutoMovieVector3Tuple;
    v: AutoMovieVector3Tuple;
    normal: AutoMovieVector3Tuple;
  };
  centre: [number, number];
  loop: [number, number][];
} {
  const end = AutoMovieHumanConicLoft.axis(parent).at(parent.knots.at(-1)!);
  const origin: [number, number, number] = [
    end.origin[0],
    end.origin[1],
    end.origin[2],
  ];
  const u: [number, number, number] = [end.u[0], end.u[1], end.u[2]];
  const v: [number, number, number] = [end.v[0], end.v[1], end.v[2]];
  // The path's direction: `u` and `v` chart the plane square to it, counter-clockwise seen against it.
  const normal: [number, number, number] = [
    v[1] * u[2] - v[2] * u[1],
    v[2] * u[0] - v[0] * u[2],
    v[0] * u[1] - v[1] * u[0],
  ];
  function off(p: readonly number[]): number {
    return (
      (p[0]! - origin[0]) * normal[0] +
      (p[1]! - origin[1]) * normal[1] +
      (p[2]! - origin[2]) * normal[2]
    );
  }
  function charted(p: readonly number[]): [number, number] {
    return [
      (p[0]! - origin[0]) * u[0] +
        (p[1]! - origin[1]) * u[1] +
        (p[2]! - origin[2]) * u[2],
      (p[0]! - origin[0]) * v[0] +
        (p[1]! - origin[1]) * v[1] +
        (p[2]! - origin[2]) * v[2],
    ];
  }
  // The root of a function that changes sign once over a bracket, by bisection to the requested station tolerance.
  function root(f: (s: number) => number, low: number, high: number): number {
    let [a, b]: [number, number] = [low, high];
    const rising: boolean = f(a) < 0;
    for (
      let k: number = 0;
      k < sampling.rootBisections && b - a > sampling.rootToleranceMm;
      ++k
    ) {
      const m: number = (a + b) / 2;
      if (f(m) < 0 === rising) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }

  const path: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(child);
  const first: number = child.knots[0]!;
  const last: number = child.knots.at(-1)!;
  const back: number = -last;
  if (off(path.at(back).origin) * off(path.at(last).origin) >= 0)
    throw new Error(
      "rootSection: the path of " +
        child.name +
        " does not pierce the end plane of " +
        parent.name,
    );
  const pierced: number = root(
    (s: number): number => off(path.at(s).origin),
    back,
    last,
  );
  // The section's farthest reach at its first knot bounds how far along the station a station line can meet an oblique plane.
  const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(child);
  const reach: number = Math.max(
    ...AutoMovieHumanConicSection.resolve(
      read(first),
      child.layout,
    ).input.points.map((p: readonly number[]): number =>
      Math.hypot(p[0]!, p[1]!),
    ),
  );
  const [from, to]: [number, number] = [
    pierced - sampling.rootBracketRadii * reach,
    pierced + sampling.rootBracketRadii * reach,
  ];
  const stations: number[] = [
    ...new Set([
      ...Array.from(
        { length: sampling.rootIntervals + 1 },
        (_: unknown, i: number): number => from + ((to - from) * i) / sampling.rootIntervals,
      ),
      ...child.knots.filter((s: number): boolean => s > to),
    ]),
  ].sort((a: number, b: number): number => a - b);
  const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    { ...child, tips: undefined, reliefs: undefined },
    stations,
  );
  if (loft.chain === null)
    throw new Error(
      "rootSection: " + child.name + " does not loft at its root",
    );
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
  const loop: [number, number][] = Array.from(
    { length: phases },
    (_: unknown, k: number): [number, number] => {
      const phase: number = (2 * Math.PI * k) / phases;
      function line(s: number): number {
        return off(humanCalibratedValue(AutoMovieGeometryLoftPoint.point(chain, s, phase)));
      }
      if (line(from) * line(to) >= 0)
        throw new Error(
          "rootSection: the station line of " +
            child.name +
            " at phase " +
            phase.toFixed(3) +
            " does not cross the end plane of " +
            parent.name,
        );
      return charted(
        humanCalibratedValue(AutoMovieGeometryLoftPoint.point(chain, root(line, from, to), phase)),
      );
    },
  );
  return {
    plane: { origin, u, v, normal },
    centre: charted(path.at(pierced).origin),
    loop,
  };
}
