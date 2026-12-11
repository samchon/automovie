import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieSwingTwistRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { dot } from "../../vectors/vector3";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { prepareSwingTwistRay } from "../swing-twist/prepareSwingTwistRay";
import { swingTwistBasisOf } from "../swing-twist/swingTwistBasisOf";
import { HALVINGS } from "./HALVINGS";
import { SCAN } from "./SCAN";

// Chen (1986), Table 3.3: the ten individual space-based fits, in radians.
const SUBJECTS: readonly (readonly number[])[] = [
  [1.18167, -0.13492, -0.10623, -0.04934, 0.11099, 0.29947, 0.22508, -0.37071, -0.30969, 0.01536],
  [1.59502, -0.13343, -0.36746, -0.36963, 0.18949, 0.38560, 0.49613, 0.09209, -0.61517, -0.36522],
  [1.42535, -0.12051, -0.14047, -0.16509, 0.26499, 0.37472, 0.34033, -0.26402, -0.29337, -0.16580],
  [1.69959, -0.09904, -0.19982, -0.31658, -0.01759, 0.76733, 0.45691, 0.17579, -0.26778, -0.81237],
  [1.28512, -0.07703, -0.32588, -0.47315, -0.05643, 0.67388, 0.55654, 0.43909, -0.11917, -0.61506],
  [1.57365, -0.04192, -0.36103, -0.36639, 0.42768, 0.91880, 0.55155, 0.03496, -0.72275, -0.88100],
  [1.75407, -0.06101, -0.33126, -0.46733, -0.15494, 0.63562, 0.62551, 0.22275, -0.22494, -0.80821],
  [1.54165, -0.16045, -0.28826, -0.42410, 0.33518, 0.79179, 0.50885, 0.18746, -0.59228, -0.50851],
  [1.50088, -0.09623, -0.03463, -0.28225, 0.47499, 0.54593, 0.27331, -0.00882, -0.63813, -0.40824],
  [1.43259, -0.00208, -0.31430, -0.00739, 0.31598, 0.45068, 0.51082, -0.44820, -0.51794, -0.11297],
];
const RADIANS: number = Math.PI / 180;
const PHI: number = 59.29 * RADIANS;
const THETA: number = 79.08 * RADIANS;
const POLE: IAutoMovieVector3 = {
  x: Math.sin(THETA) * Math.cos(PHI),
  y: Math.sin(THETA) * Math.sin(PHI),
  z: Math.cos(THETA),
};
const INCLINATION: IAutoMovieVector3 = {
  x: Math.cos(THETA) * Math.cos(PHI),
  y: Math.cos(THETA) * Math.sin(PHI),
  z: -Math.sin(THETA),
};
const AZIMUTH: IAutoMovieVector3 = {
  x: -Math.sin(PHI),
  y: Math.cos(PHI),
  z: 0,
};

/**
 * The measured reachable humeral directions on the calibrated humanoid basis.
 *
 * Engin and Chen (1986), J Biomech Eng 108(3), 215–221, measured the
 * restrained-trunk reach of ten adult men with free humeral axial choice.
 * Chen (1986), Table 3.1, Table 3.3 and equations 3.2.1 and 3.6.2 supply
 * the space-based fits. The contour takes their sample mean plus one
 * directional standard deviation. It uses the published participant
 * rows directly; their last coefficient's printed aggregate differs.
 * This provisional population envelope is a boundary of direction, not axial
 * twist or a subject-specific diagnosis.
 * https://etd.ohiolink.edu/acprod/odb_etd/etd/r/1501/10?clear=10&p10_accession_num=osu1487266691095932
 */
export function prepareMeasuredShoulderRegion(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
  side: "left" | "right",
): IAutoMovieSwingTwistRegion {
  const basis = joint.swing ?? swingTwistBasisOf(joint.axes);
  const direction: ReturnType<typeof prepareSwingTwistRay> = prepareSwingTwistRay(basis);
  const table: Float64Array = new Float64Array(SWING_TWIST_RAYS);
  const step: number = 360 / SWING_TWIST_RAYS;
  const down: number = side === "left" ? -1 : 1;
  const resolution: number = SCAN / 2 ** HALVINGS;
  for (let ray: number = 0; ray < table.length; ++ray) {
    const at: ReturnType<typeof direction> = direction(ray * step);
    table[ray] = bracketedBisection((degrees: number): boolean => {
      const humerus: IAutoMovieVector3 = at(degrees);
      // The measured fore-aft, outward and down coordinates mirror by side.
      return admitted({
        x: dot(humerus, basis.a),
        y: dot(humerus, basis.u),
        z: down * dot(humerus, basis.f),
      });
    }, 0, 180, resolution, "lower");
  }
  return { constraint, table, greatest: Math.max(...table) };
}

function admitted(direction: IAutoMovieVector3): boolean {
  const azimuth: number = Math.atan2(dot(direction, AZIMUTH), dot(direction, INCLINATION));
  const cosine: number = Math.cos(azimuth);
  const sine: number = Math.sin(azimuth);
  let mean: number = 0;
  let squares: number = 0;
  let count: number = 0;
  // Sample variance of each participant's angle retains the correlations
  // among coefficients. Welford (1962) accumulates it without subtraction
  // of the squared mean from a sum of squares.
  for (const coefficients of SUBJECTS) {
    let angle: number = 0;
    for (let n: number = coefficients.length - 2; n >= 0; n -= 2)
      angle = (coefficients[n]! + sine * coefficients[n + 1]!) + cosine * angle;
    ++count;
    const delta: number = angle - mean;
    mean += delta / count;
    squares += delta * (angle - mean);
  }
  return dot(direction, POLE) >= Math.cos(mean + Math.sqrt(squares / (count - 1)));
}
