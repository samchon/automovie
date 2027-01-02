import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { followSum } from "../least-work/followSum";
import { readKnot } from "../least-work/readKnot";
import { statedStart } from "../least-work/statedStart";
import { keepRange } from "./keepRange";
import { stopSlack } from "./stopSlack";

/**
 * Where keys or rate paths state every term but one of a fixed sum, they also give that
 * term's rate between poses. Independent interpolation of its solved endpoints
 * would break the sum. Never choose between free terms or replace another law,
 * a stated opening speed or a physical stop.
 */
export function keepSums(
  staging: IAutoMovieResolvedStaging,
  { body, interval }: IAutoMovieResolvedPieces,
  joints: { coordinates: (IAutoMovieStagedCurve | null)[]; still: Float64Array },
  driven: ReadonlySet<number>,
  named: ReadonlySet<number>,
  led: ReadonlyMap<number, unknown>,
): void {
  const { rig, start } = staging.bodies[body]!;
  const { tolerance } = staging.staging;
  const taken = new Set<number>();
  for (const law of rig.couplings) {
    if (law.type !== "sum" || law.least !== law.most || law.tables || law.times ||
        law.while || law.engaged || law.oneWay) continue;
    const { coordinates, factors } = law;
    const open = coordinates.findIndex((one) => !driven.has(one));
    if (open < 0 || coordinates.some((one, index) => index !== open && !driven.has(one))) continue;
    const follower = coordinates[open]!;
    if (named.has(follower) || led.has(follower) || taken.has(follower)) continue;
    const { least, most, by } = rig.coordinates[follower]!;
    if (by !== null) continue;
    const curves: IAutoMovieStagedCurve[] = [];
    const weights: number[] = [];
    let constant = law.least / factors[open]!;
    for (const [index, coordinate] of coordinates.entries()) {
      if (index === open) continue;
      const weight = -factors[index]! / factors[open]!;
      const curve = joints.coordinates[coordinate];
      if (curve) {
        curves.push(curve);
        weights.push(weight);
      } else constant += weight * joints.still[coordinate]!;
    }
    if (curves.length === 0) continue;
    const curve = followSum(curves, weights, constant);
    // A large ratio may overflow an otherwise representable driving curve.
    if (curve.coefficients.some(AutoMovieGeometryMath.overflowsBinary64)) continue;
    const before = joints.coordinates[follower];
    const value = before ? readKnot.scalarValue(before, interval.start, "right") : joints.still[follower]!;
    const first = readKnot(curve, interval.start, "right");
    if (Math.abs(first.value[0]! - value) > coordinateTolerance(rig, follower, tolerance)) continue;
    if (start && statedStart(staging, body, follower).rate && first.rate[0] !== start.rates[follower]) continue;
    if (keepRange(curve, least, most, () => false, stopSlack(rig, follower, tolerance)) !== curve) continue;
    taken.add(follower);
    joints.still[follower] = first.value[0]!;
    joints.coordinates[follower] = curve;
  }
}
