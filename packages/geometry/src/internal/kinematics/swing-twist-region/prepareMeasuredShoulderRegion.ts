import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { dot } from "../../vectors/vector3";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { prepareSwingTwistRay } from "../swing-twist/prepareSwingTwistRay";
import { swingTwistBasisOf } from "../swing-twist/swingTwistBasisOf";
import { HALVINGS } from "./HALVINGS";
import { SCAN } from "./SCAN";

/**
 * The shoulder's measured envelope of humeral directions.
 *
 * Chen (1986), Fig. 3.2 and Tables 3.1 and 3.3, reports the torso-fixed
 * axes, mean pole and space-based coefficients of ten restrained subjects
 * with free axial choice. Equations 3.6.1 and 3.6.2 give the mean and
 * variance of the boundary. Use the two published aggregate rows together
 * since the printed last coefficient differs from the participant average.
 * The contour is one standard deviation above the mean, with axial twist
 * still governed by the joint's own constraint.
 *
 * The subjects swept the arm round its greatest voluntary range (p. 25), with
 * the trunk held. The torso's axes run forward, to the arm's side and down. The
 * mean alone leaves the hanging arm 19 degrees outside, so the deviation is
 * needed. With it the hanging arm lies 3.4 degrees inside, may go back by 66 and
 * inward by 3.25, where the arm meets the trunk (p. 69).
 *
 * The rays describe the positive twist axis. The right arm points against it,
 * so a ray reads as the opposite of that arm's direction.
 *
 * https://etd.ohiolink.edu/acprod/odb_etd/etd/r/1501/10?clear=10&p10_accession_num=osu1487266691095932
 *
 * @param constraint The calibrated shoulder's joint limits.
 * @param joint Its clinical axes and rest frame.
 * @param side The arm whose local axes describe the humerus.
 * @returns The outer swing angle on each ray from the rest direction.
 */
export function prepareMeasuredShoulderRegion(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
  side: "left" | "right",
): IAutoMovieSwingTwistRegion {
  const means: readonly number[] = [
    1.49896, -0.09266, -0.24693, -0.29213, 0.18903, 0.58438, 0.45450, 0.00604,
    -0.43012, -0.46720,
  ];
  const variances: readonly number[] = [
    0.03091, 0.00232, 0.01395, 0.02770, 0.04548, 0.04255, 0.01727, 0.08065,
    0.04394, 0.09848,
  ];
  const phi: number = 59.29 * Math.PI / 180;
  const theta: number = 79.08 * Math.PI / 180;
  const pole: IAutoMovieVector3 = {
    x: Math.sin(theta) * Math.cos(phi),
    y: Math.sin(theta) * Math.sin(phi),
    z: Math.cos(theta),
  };
  const inclination: IAutoMovieVector3 = {
    x: Math.cos(theta) * Math.cos(phi),
    y: Math.cos(theta) * Math.sin(phi),
    z: -Math.sin(theta),
  };
  const azimuth: IAutoMovieVector3 = {
    x: -Math.sin(phi),
    y: Math.cos(phi),
    z: 0,
  };
  const basis: IAutoMovieSwingTwistBasis.IBasis =
    joint.swing ?? swingTwistBasisOf(joint.axes);
  const direction: ReturnType<typeof prepareSwingTwistRay> =
    prepareSwingTwistRay(basis);
  const table: Float64Array = new Float64Array(SWING_TWIST_RAYS);
  const step: number = 360 / SWING_TWIST_RAYS;
  // The right arm runs along the negative rig twist axis. Its forward and
  // downward displacements both reverse relative to the positive-axis ray.
  const forward: number = side === "left" ? 1 : -1;
  const resolution: number = SCAN / powBinary64(2, HALVINGS);
  for (let ray: number = 0; ray < table.length; ++ray) {
    const at: ReturnType<typeof direction> = direction(ray * step);
    table[ray] = bracketedBisection((degrees: number): boolean => {
      const humerus: IAutoMovieVector3 = at(degrees);
      const measured: IAutoMovieVector3 = {
        x: forward * dot(humerus, basis.a),
        y: dot(humerus, basis.u),
        z: -forward * dot(humerus, basis.f),
      };
      const angle: number = Math.atan2(dot(measured, azimuth), dot(measured, inclination));
      const cosine: number = Math.cos(angle);
      const sine: number = Math.sin(angle);
      const cosine2: number = cosine * cosine;
      const sine2: number = sine * sine;
      let mean: number = 0;
      let variance: number = 0;
      // Horner evaluation of the two published series uses powers of the
      // cosine for the mean and of its square for the coefficient variances.
      for (let n: number = means.length - 2; n >= 0; n -= 2) {
        mean = means[n]! + sine * means[n + 1]! + cosine * mean;
        variance = variances[n]! + sine2 * variances[n + 1]! + cosine2 * variance;
      }
      return dot(measured, pole) >= Math.cos(mean + Math.sqrt(variance));
    }, 0, 180, resolution, "lower");
  }
  return { constraint, table, greatest: Math.max(...table) };
}
