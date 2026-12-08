import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
  IAutoMovieSwingTwistBasis,
} from "@automovie/interface";

import { cross as crossVector3 } from "../../vectors/vector3/cross";
import { dot as dotVector3 } from "../../vectors/vector3/dot";
import type { IInterval } from "./IInterval";
import type { ISwingTwistReachBound } from "./ISwingTwistReachBound";
import { OVERLAP } from "./OVERLAP";
import { admitted } from "./admitted";
import { swingsOfLatitude } from "./swingsOfLatitude";
import { swingsOfLongitude } from "./swingsOfLongitude";
import { unit } from "./unit";

/**
 * Prepare a joint's bound.
 * Parameter constraint: The constraint, with flexion and abduction intervals in
 * clinical degrees.
 * Parameter frame: The rest frame its clinical angles are lifted by.
 * Parameter basis: The joint's swing frame.
 * Parameter across: `(f x u) . a` of that frame.
 * Parameter grid: The scan grid's step, degrees.
 * Returns: A reader of the reach on a great circle by its azimuth's cosine and
 * sine (IReach); null when an interval is absent or the basis is not
 * orthonormal to rounding, so the chart's closed forms do not hold.
 */
export function prepareSwingTwistReachBound(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  basis: IAutoMovieSwingTwistBasis.IBasis,
  across: number,
  grid: number,
): ((cosine: number, sine: number) => ISwingTwistReachBound) | null {
  const flexion: IAutoMovieAngleRange | null = constraint.flexion;
  const abduction: IAutoMovieAngleRange | null = constraint.abduction;
  if (flexion === null || abduction === null) return null;

  // The chart's premises: unit, mutually orthogonal axes.
  if (
    !unit(basis.u) ||
    !unit(basis.f) ||
    !unit(basis.a) ||
    Math.abs(dotVector3(basis.u, basis.f)) > 1e-9 ||
    Math.abs(dotVector3(basis.u, basis.a)) > 1e-9 ||
    Math.abs(dotVector3(basis.f, basis.a)) > 1e-9 ||
    Math.abs(Math.abs(across) - 1) > 1e-9
  )
    return null;

  // The rig angles each interval admits on each reading's own span.
  const near: IInterval[] = admitted(flexion, frame?.flexion, -90, 90);
  const far: IInterval[] = admitted(flexion, frame?.flexion, 90, 270);
  const sides: IInterval[] = admitted(abduction, frame?.abduction, -180, 180);
  const firstAcross: number = dotVector3(basis.e1, basis.a);
  const secondAcross: number = dotVector3(basis.e2, basis.a);
  return (cosine: number, sine: number): ISwingTwistReachBound => {
    // w = cosine e1 + sine e2, on the scan's own circle axes.
    const k: number = (cosine * firstAcross + sine * secondAcross) / across;
    const c: number = dotVector3(
      basis.a,
      crossVector3(basis.u, {
        x: cosine * basis.e1.x + sine * basis.e2.x,
        y: cosine * basis.e1.y + sine * basis.e2.y,
        z: cosine * basis.e1.z + sine * basis.e2.z,
      }),
    );
    let most: number = 0;
    let exact: boolean = true;
    const reached: IInterval[] = [];
    for (const reading of [0, 1]) {
      // The near reading's flexion is asin(k sin s); the far one's is half
      // a turn less it, so its admitted flexions map back by 180 - f.
      const latitudes: IInterval[] = [];
      for (const f of reading === 0 ? near : far)
        latitudes.push(
          ...swingsOfLatitude(
            reading === 0 ? f : { low: 180 - f.high, high: 180 - f.low },
            k,
          ),
        );
      if (latitudes.length === 0) continue;
      if (Math.abs(c) < 1e-4) {
        exact = false;
        for (const latitude of latitudes) {
          reached.push(latitude);
          most = Math.max(most, latitude.high);
        }
        continue;
      }
      for (const a of sides) {
        const longitude: IInterval | null = swingsOfLongitude(
          a,
          c,
          reading === 1,
        );
        if (longitude === null) continue;
        for (const latitude of latitudes) {
          const high: number = Math.min(latitude.high, longitude.high);
          const low: number = Math.max(latitude.low, longitude.low);
          if (high < low) continue;
          reached.push({ low, high });
          most = Math.max(most, high);
        }
      }
    }
    const bound: number = Math.min(180, most);

    // The farthest step of the scan's grid inside any interval: a step
    // the scan finds inside lies in one of them, so none lies past it.
    let cell: number = 0;
    let held: number = -1;
    for (const [place, interval] of reached.entries()) {
      const step: number = Math.min(
        180 - grid,
        Math.floor(interval.high / grid) * grid,
      );
      if (step >= interval.low && step > cell) {
        cell = step;
        held = place;
      }
    }
    if (held < 0 || !exact) return { most: bound, cell, low: null, high: null };

    // The interval that holds that step, joined with every other one
    // that overlaps it by more than the margins: each is reached
    // throughout, so their union is. It places the scan's answer only
    // when no other interval reaches into the step's cell past it.
    let low: number = reached[held]!.low;
    let high: number = reached[held]!.high;
    const joined: boolean[] = reached.map(
      (_: IInterval, place: number): boolean => place === held,
    );
    for (let grown: boolean = true; grown; ) {
      grown = false;
      for (const [place, other] of reached.entries())
        if (
          !joined[place] &&
          other.high >= low + OVERLAP &&
          other.low <= high - OVERLAP
        ) {
          joined[place] = true;
          low = Math.min(low, other.low);
          high = Math.max(high, other.high);
          grown = true;
        }
    }
    let alone: boolean = true;
    for (const [place, other] of reached.entries())
      if (!joined[place] && other.high > high && other.low < cell + grid)
        alone = false;
    return alone
      ? { most: bound, cell, low, high }
      : { most: bound, cell, low: null, high: null };
  };
}
