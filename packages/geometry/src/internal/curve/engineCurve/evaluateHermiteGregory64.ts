import {
  type AutoMovieVector3Tuple,
  type IAutoMovieEvaluateHermiteGregory64,
} from "@automovie/interface";

/**
 * Evaluate a rational Hermite transfinite chart and its first partials.
 *
 * Four boundaries carry position, along-edge tangent, cross derivative and its
 * along-edge derivative, bottom, right, top, left. Cross derivatives follow
 * increasing chart u or v. Corner positions and first derivatives must agree;
 * Gregory twists reconcile mixed derivatives. The chart is rational, not
 * bicubic.
 */
export function evaluateHermiteGregory64(
  edges: readonly IAutoMovieEvaluateHermiteGregory64.Boundary[],
  u: number,
  v: number,
): IAutoMovieEvaluateHermiteGregory64.IResult {
  if (edges.length !== 4 || u < 0 || u > 1 || v < 0 || v > 1)
    throw new Error(
      "Four compatible boundary jet fields on the unit square required",
    );
  type Jet = IAutoMovieEvaluateHermiteGregory64.IBoundaryJet;
  const e0 = edges[0]!;
  const e1 = edges[1]!;
  const e2 = edges[2]!;
  const e3 = edges[3]!;
  const atU0: Jet = e0(u);
  const atU1: Jet = e2(u);
  const atV0: Jet = e3(v);
  const atV1: Jet = e1(v);
  // Reuse boundary evaluations at u in {0, 1} and v in {0, 1} instead of
  // calling the same edge callback twice at corners.
  const h00: Jet = u === 0 ? atU0 : e0(0);
  const h01: Jet = u === 1 ? atU0 : e0(1);
  const h10: Jet = u === 0 ? atU1 : e2(0);
  const h11: Jet = u === 1 ? atU1 : e2(1);
  const v00: Jet = v === 0 ? atV0 : e3(0);
  const v01: Jet = v === 1 ? atV0 : e3(1);
  const v10: Jet = v === 0 ? atV1 : e1(0);
  const v11: Jet = v === 1 ? atV1 : e1(1);

  // Cubic Hermite basis values and derivatives at u and v.
  const u2: number = u * u;
  const u3: number = u2 * u;
  const hu00: number = 2 * u3 - 3 * u2 + 1;
  const hu01: number = u3 - 2 * u2 + u;
  const hu02: number = -2 * u3 + 3 * u2;
  const hu03: number = u3 - u2;
  const hu10: number = 6 * u2 - 6 * u;
  const hu11: number = 3 * u2 - 4 * u + 1;
  const hu12: number = -6 * u2 + 6 * u;
  const hu13: number = 3 * u2 - 2 * u;

  const v2: number = v * v;
  const v3: number = v2 * v;
  const hv00: number = 2 * v3 - 3 * v2 + 1;
  const hv01: number = v3 - 2 * v2 + v;
  const hv02: number = -2 * v3 + 3 * v2;
  const hv03: number = v3 - v2;
  const hv10: number = 6 * v2 - 6 * v;
  const hv11: number = 3 * v2 - 4 * v + 1;
  const hv12: number = -6 * v2 + 6 * v;
  const hv13: number = 3 * v2 - 2 * v;

  let px: number = 0;
  let py: number = 0;
  let pz: number = 0;
  let dux: number = 0;
  let duy: number = 0;
  let duz: number = 0;
  let dvx: number = 0;
  let dvy: number = 0;
  let dvz: number = 0;

  function add(
    p: Readonly<AutoMovieVector3Tuple>,
    w: number,
    wu: number,
    wv: number,
  ): void {
    const x: number = p[0];
    const y: number = p[1];
    const z: number = p[2];
    px += x * w;
    py += y * w;
    pz += z * w;
    dux += x * wu;
    duy += y * wu;
    duz += z * wu;
    dvx += x * wv;
    dvy += y * wv;
    dvz += z * wv;
  }

  // Horizontal interpolant (atU0, atU1)
  add(atU0.point, hv00, 0, hv10);
  add(atU0.cross, hv01, 0, hv11);
  dux += atU0.tangent[0] * hv00 + atU0.crossTangent[0] * hv01;
  duy += atU0.tangent[1] * hv00 + atU0.crossTangent[1] * hv01;
  duz += atU0.tangent[2] * hv00 + atU0.crossTangent[2] * hv01;
  add(atU1.point, hv02, 0, hv12);
  add(atU1.cross, hv03, 0, hv13);
  dux += atU1.tangent[0] * hv02 + atU1.crossTangent[0] * hv03;
  duy += atU1.tangent[1] * hv02 + atU1.crossTangent[1] * hv03;
  duz += atU1.tangent[2] * hv02 + atU1.crossTangent[2] * hv03;

  // Vertical interpolant (atV0, atV1)
  add(atV0.point, hu00, hu10, 0);
  add(atV0.cross, hu01, hu11, 0);
  dvx += atV0.tangent[0] * hu00 + atV0.crossTangent[0] * hu01;
  dvy += atV0.tangent[1] * hu00 + atV0.crossTangent[1] * hu01;
  dvz += atV0.tangent[2] * hu00 + atV0.crossTangent[2] * hu01;
  add(atV1.point, hu02, hu12, 0);
  add(atV1.cross, hu03, hu13, 0);
  dvx += atV1.tangent[0] * hu02 + atV1.crossTangent[0] * hu03;
  dvy += atV1.tangent[1] * hu02 + atV1.crossTangent[1] * hu03;
  dvz += atV1.tangent[2] * hu02 + atV1.crossTangent[2] * hu03;

  const hu0: readonly [number, number, number, number] = [hu00, hu01, hu02, hu03];
  const hu1: readonly [number, number, number, number] = [hu10, hu11, hu12, hu13];
  const hv0: readonly [number, number, number, number] = [hv00, hv01, hv02, hv03];
  const hv1: readonly [number, number, number, number] = [hv10, hv11, hv12, hv13];

  function subtractCorner(
    hJet: Jet,
    vJet: Jet,
    x: 0 | 1,
    y: 0 | 1,
  ): void {
    const i: number = 2 * x;
    const j: number = 2 * y;
    const hu0i: number = hu0[i]!;
    const hu1i: number = hu1[i]!;
    const hu0i1: number = hu0[i + 1]!;
    const hu1i1: number = hu1[i + 1]!;
    const hv0j: number = hv0[j]!;
    const hv1j: number = hv1[j]!;
    const hv0j1: number = hv0[j + 1]!;
    const hv1j1: number = hv1[j + 1]!;

    add(hJet.point, -hu0i * hv0j, -hu1i * hv0j, -hu0i * hv1j);
    add(vJet.cross, -hu0i1 * hv0j, -hu1i1 * hv0j, -hu0i1 * hv1j);
    add(hJet.cross, -hu0i * hv0j1, -hu1i * hv0j1, -hu0i * hv1j1);

    const a: number = x === 0 ? u : 1 - u;
    const b: number = y === 0 ? v : 1 - v;
    const denominator: number = a + b;
    if (denominator === 0) return;
    // Shares of the denominator stay in [0, 1], where its reciprocal can overflow.
    const sideShare: number = a / denominator;
    const bottomShare: number = b / denominator;
    const side: Readonly<AutoMovieVector3Tuple> = vJet.crossTangent;
    const bottom: Readonly<AutoMovieVector3Tuple> = hJet.crossTangent;
    const twx: number = side[0] * sideShare + bottom[0] * bottomShare;
    const twy: number = side[1] * sideShare + bottom[1] * bottomShare;
    const twz: number = side[2] * sideShare + bottom[2] * bottomShare;
    const w: number = -hu0i1 * hv0j1;
    const wu: number = -hu1i1 * hv0j1;
    const wv: number = -hu0i1 * hv1j1;
    px += twx * w;
    py += twy * w;
    pz += twz * w;
    dux += twx * wu;
    duy += twy * wu;
    duz += twz * wu;
    dvx += twx * wv;
    dvy += twy * wv;
    dvz += twz * wv;

    const blend: number = (hu0i1 * hv0j1) / denominator;
    const su: number = x === 0 ? blend : -blend;
    const sv: number = y === 0 ? blend : -blend;
    dux -= (side[0] - twx) * su;
    duy -= (side[1] - twy) * su;
    duz -= (side[2] - twz) * su;
    dvx -= (bottom[0] - twx) * sv;
    dvy -= (bottom[1] - twy) * sv;
    dvz -= (bottom[2] - twz) * sv;
  }

  subtractCorner(h00, v00, 0, 0);
  subtractCorner(h10, v01, 0, 1);
  subtractCorner(h01, v10, 1, 0);
  subtractCorner(h11, v11, 1, 1);

  return {
    point: [px, py, pz],
    du: [dux, duy, duz],
    dv: [dvx, dvy, dvz],
  };
}
