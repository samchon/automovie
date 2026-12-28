import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanJointAxes } from "./IHumanJointAxes";
import { limbFrame } from "./limbFrame";

const { addScaled, dot, normalize, scale } = AutoMovieGeometryVector3;

/** Number of values around the border, one for each degree. */
const RAYS: number = 360;

/**
 * Regeneration setting for the published HUMAN_SHOULDER_BORDER values.
 * These are frozen joint limits. Even a small change to a stored angle
 * can change which side of a constraint a pose occupies.
 */
const RESOLUTION: number = 1e-8;
const ROUNDS: number = 24;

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
 * so a ray reads as the opposite of that arm's direction. Its forward and its
 * downward displacement both reverse against the ray, so each of its rays reads
 * as that of the left arm half a turn on.
 *
 * https://etd.ohiolink.edu/acprod/odb_etd/etd/r/1501/10?clear=10&p10_accession_num=osu1487266691095932
 *
 * @param axes The clinical axes that both arms share.
 * @param observe Optional counter invoked once per boundary evaluation.
 * @returns The outer swing angle on each ray from the rest direction, for each arm.
 */
export function measureShoulderBorder(
  axes: IHumanJointAxes,
  observe?: () => void,
): Readonly<Record<"left" | "right", number[]>> {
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
  const trig: Float64Array = new Float64Array(2);
  AutoMovieGeometryBinary64Operations.writeSineCosine(theta, trig, 0);
  const sinTheta: number = trig[0]!;
  const cosTheta: number = trig[1]!;
  AutoMovieGeometryBinary64Operations.writeSineCosine(phi, trig, 0);
  const sinPhi: number = trig[0]!;
  const cosPhi: number = trig[1]!;
  const pole: IAutoMovieVector3 = {
    x: sinTheta * cosPhi,
    y: sinTheta * sinPhi,
    z: cosTheta,
  };
  const inclination: IAutoMovieVector3 = {
    x: cosTheta * cosPhi,
    y: cosTheta * sinPhi,
    z: -sinTheta,
  };
  const azimuth: IAutoMovieVector3 = {
    x: -sinPhi,
    y: cosPhi,
    z: 0,
  };
  const { along, from, across } = limbFrame(axes);
  const aside: IAutoMovieVector3 = normalize(axes.abduction);
  const table: number[] = [];
  // All brackets start at the same hanging arm. The opposite endpoint
  // still includes the computed sine of pi and depends on the azimuth.
  let resting: number | undefined;
  for (let ray: number = 0; ray < RAYS; ++ray) {
    const turn: number = AutoMovieGeometryMath.radians((360 / RAYS) * ray);
    AutoMovieGeometryBinary64Operations.writeSineCosine(turn, trig, 0);
    const outward: IAutoMovieVector3 = addScaled(
      scale(from, trig[1]!),
      across,
      trig[0]!,
    );
    const margin = (degrees: number): number => {
      if (degrees === 0 && resting !== undefined) return resting;
      observe?.();
      const swing: number = AutoMovieGeometryMath.radians(degrees);
      AutoMovieGeometryBinary64Operations.writeSineCosine(swing, trig, 0);
      const humerus: IAutoMovieVector3 = addScaled(
        scale(along, trig[1]!),
        outward,
        trig[0]!,
      );
      const measured: IAutoMovieVector3 = {
        x: dot(humerus, aside),
        y: dot(humerus, along),
        z: -dot(humerus, from),
      };
      const [ahead, beside]: [number, number] = [dot(measured, inclination), dot(measured, azimuth)];
      // At the pole itself, which lies inside, no way round it is defined.
      const length: number = AutoMovieGeometryMath.hypot(ahead, beside) || 1;
      const cosine: number = ahead / length;
      const sine: number = beside / length;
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
      const result = dot(measured, pole) - AutoMovieGeometryMath.cos(mean + Math.sqrt(variance));
      if (degrees === 0) resting = result;
      return result;
    };
    const root = AutoMovieGeometryIllinois.search(margin, 0, 180, RESOLUTION, ROUNDS);
    if (!root.success)
      throw new RangeError(`Shoulder measurement at ${ray} degrees: ${root.value.type} in [0, 180].`, { cause: root });
    table[ray] = root.value;
  }
  return {
    left: table,
    right: [...table.slice(RAYS / 2), ...table.slice(0, RAYS / 2)],
  };
}
