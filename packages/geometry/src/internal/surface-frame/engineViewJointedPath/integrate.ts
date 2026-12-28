import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { writeSineCosine } from "../../binary64/binary64Operations";
import { prepareMinimumJerk } from "../../keyframes/motion-sampling/prepareMinimumJerk";
import { GAUSS } from "./GAUSS";
import { PANELS } from "./PANELS";

const smoothstep: (ratio: number) => number = prepareMinimumJerk().share;
const SC_BUFFER: Float64Array = new Float64Array(2);

/**
 * Exact rational even-power series coefficients `(-1)^k / (2k)! * integral_0^1 (smoothstep(u) - 1/2)^(2k) du`
 * for `C(alpha) = integral_0^1 cos(alpha * (smoothstep(u) - 1/2)) du`.
 * Truncation error is `< 4e-16` for all `|alpha| <= 2 * pi`.
 */
const FULL_TURN_COEFFS: readonly number[] = [
  1.0,
  -0.07088744588744589,
  0.0011817629609812271,
  -0.000008577678182675429,
  3.465627618773036e-8,
  -8.904322623830192e-11,
  1.581917765408985e-13,
  -2.0583535479399633e-16,
  2.0457250084385487e-19,
  -1.6034876429828178e-22,
  1.0165321616218491e-25,
  -5.319339157724482e-29,
  2.336521811077341e-32,
  -8.737300981827373e-36,
  2.8150600858957044e-39,
  -7.895621297497742e-43,
];

function buildPanelNodes(panelCount: number): Float64Array {
  const out: Float64Array = new Float64Array(2 * panelCount * GAUSS.length);
  for (let p: number = 0; p < panelCount; ++p)
    for (let i: number = 0; i < GAUSS.length; ++i) {
      const offset: number = 2 * (p * GAUSS.length + i);
      out[offset] = p + (GAUSS[i]![0] + 1) / 2;
      out[offset + 1] = GAUSS[i]![1];
    }
  return out;
}

const NODES_2: Float64Array = buildPanelNodes(2);
const NODES_3: Float64Array = buildPanelNodes(3);
const NODES_FULL: Float64Array = buildPanelNodes(PANELS);

/**
 * Integrate one admitted turn's tangent over an arclength from its start.
 *
 * By linearity of Rodrigues' rotation formula, the 3D integral collapses to
 * `length * v_par + sumCos * v_perp + sumSin * (axis x tangent)`. For a full
 * turn (`length === 2 * half`, `|angle| <= 2 * pi`), odd symmetry of
 * `smoothstep(u) - 1/2` gives an exact closed-form power series with a single
 * sine/cosine evaluation.
 */
export function integrate(
  tangent: AutoMovieVector3Tuple,
  turn: IAutoMovieViewJointedPath.ITurn,
  length: number,
): AutoMovieVector3Tuple {
  const tx: number = tangent[0];
  const ty: number = tangent[1];
  const tz: number = tangent[2];
  const { axis, angle, half }: IAutoMovieViewJointedPath.ITurn = turn;
  if (length === 0) return [0, 0, 0];
  if (angle === 0) return [tx * length, ty * length, tz * length];
  const ax: number = axis[0];
  const ay: number = axis[1];
  const az: number = axis[2];
  const px: number = ay * tz - az * ty;
  const py: number = az * tx - ax * tz;
  const pz: number = ax * ty - ay * tx;
  const projection: number = ax * tx + ay * ty + az * tz;
  const vx: number = tx - projection * ax;
  const vy: number = ty - projection * ay;
  const vz: number = tz - projection * az;
  const span: number = 2 * half;
  const absAngle: number = Math.abs(angle);

  let sumCos: number = 0;
  let sumSin: number = 0;
  if (length === span && absAngle <= 2 * Math.PI) {
    const a2: number = angle * angle;
    let cSeries: number = FULL_TURN_COEFFS[FULL_TURN_COEFFS.length - 1]!;
    for (let k: number = FULL_TURN_COEFFS.length - 2; k >= 0; --k)
      cSeries = cSeries * a2 + FULL_TURN_COEFFS[k]!;
    writeSineCosine(0.5 * angle, SC_BUFFER, 0);
    const scale: number = length * cSeries;
    sumCos = scale * SC_BUFFER[1]!;
    sumSin = scale * SC_BUFFER[0]!;
  } else {
    const panelCount: number =
      absAngle <= 1.2 ? 2 : absAngle <= Math.PI ? 3 : PANELS;
    const nodes: Float64Array =
      panelCount === 2 ? NODES_2 : panelCount === 3 ? NODES_3 : NODES_FULL;
    const width: number = length / panelCount;
    for (let i: number = 0; i < nodes.length; i += 2) {
      const sigma: number = width * nodes[i]!;
      const turned: number = angle * smoothstep(sigma / span);
      writeSineCosine(turned, SC_BUFFER, 0);
      const weight: number = (nodes[i + 1]! * width) / 2;
      sumCos += SC_BUFFER[1]! * weight;
      sumSin += SC_BUFFER[0]! * weight;
    }
  }
  const parScale: number = length * projection;
  return [
    parScale * ax + sumCos * vx + sumSin * px,
    parScale * ay + sumCos * vy + sumSin * py,
    parScale * az + sumCos * vz + sumSin * pz,
  ];
}
