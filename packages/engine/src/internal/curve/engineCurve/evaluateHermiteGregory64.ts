import { type AutoMovieVector3Tuple, type IAutoMovieEvaluateHermiteGregory64 } from "@automovie/interface";
import { add as add64 } from "../engineCurveMath64/add";
import { sub as sub64 } from "../engineCurveMath64/sub";
import { scale as scale64 } from "../engineCurveMath64/scale";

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
  const atU: Jet[] = [edges[0]!(u), edges[2]!(u)];
  const atV: Jet[] = [edges[3]!(v), edges[1]!(v)];
  const horizontal: Jet[][] = [0, 2].map((side: number): Jet[] => [
    edges[side]!(0),
    edges[side]!(1),
  ]);
  const vertical: Jet[][] = [3, 1].map((side: number): Jet[] => [
    edges[side]!(0),
    edges[side]!(1),
  ]);
  const hu: number[][] = basis(u),
    hv: number[][] = basis(v);
  const result: IAutoMovieEvaluateHermiteGregory64.IResult = {
    point: [0, 0, 0],
    du: [0, 0, 0],
    dv: [0, 0, 0],
  };
  for (let end: number = 0; end < 2; ++end) {
    const i: number = 2 * end;
    add(atU[end]!.point, hv[0]![i]!, 0, hv[1]![i]!);
    add(atU[end]!.cross, hv[0]![i + 1]!, 0, hv[1]![i + 1]!);
    result.du = add64(
      result.du,
      add64(
        scale64(atU[end]!.tangent, hv[0]![i]!),
        scale64(atU[end]!.crossTangent, hv[0]![i + 1]!),
      ),
    );
    add(atV[end]!.point, hu[0]![i]!, hu[1]![i]!, 0);
    add(atV[end]!.cross, hu[0]![i + 1]!, hu[1]![i + 1]!, 0);
    result.dv = add64(
      result.dv,
      add64(
        scale64(atV[end]!.tangent, hu[0]![i]!),
        scale64(atV[end]!.crossTangent, hu[0]![i + 1]!),
      ),
    );
  }
  for (let x: number = 0; x < 2; ++x)
    for (let y: number = 0; y < 2; ++y) {
      const i: number = 2 * x,
        j: number = 2 * y;
      subtract(horizontal[y]![x]!.point, i, j);
      subtract(vertical[x]![y]!.cross, i + 1, j);
      subtract(horizontal[y]![x]!.cross, i, j + 1);
      const a: number = x === 0 ? u : 1 - u;
      const b: number = y === 0 ? v : 1 - v;
      const denominator: number = a + b;
      if (denominator === 0) continue; // Its Hermite product and both first derivatives vanish.
      const side: AutoMovieVector3Tuple = vertical[x]![y]!.crossTangent;
      const bottom: AutoMovieVector3Tuple = horizontal[y]![x]!.crossTangent;
      const twist: AutoMovieVector3Tuple = scale64(
        add64(
          scale64(side, a),
          scale64(bottom, b),
        ),
        1 / denominator,
      );
      const du: AutoMovieVector3Tuple = scale64(
        sub64(side, twist),
        (x === 0 ? 1 : -1) / denominator,
      );
      const dv: AutoMovieVector3Tuple = scale64(
        sub64(bottom, twist),
        (y === 0 ? 1 : -1) / denominator,
      );
      subtract(twist, i + 1, j + 1);
      result.du = sub64(
        result.du,
        scale64(du, hu[0]![i + 1]! * hv[0]![j + 1]!),
      );
      result.dv = sub64(
        result.dv,
        scale64(dv, hu[0]![i + 1]! * hv[0]![j + 1]!),
      );
    }
  return result;

  /** Read the Hermite endpoint bases and their first derivatives at t. */
  function basis(t: number): number[][] {
    const t2: number = t * t,
      t3: number = t2 * t;
    return [
      [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2],
      [6 * t2 - 6 * t, 3 * t2 - 4 * t + 1, -6 * t2 + 6 * t, 3 * t2 - 2 * t],
    ];
  }
  /** Accumulate one vector contribution and its product derivatives. */
  function add(
    p: AutoMovieVector3Tuple,
    weight: number,
    du: number,
    dv: number,
  ): void {
    result.point = add64(result.point, scale64(p, weight));
    result.du = add64(result.du, scale64(p, du));
    result.dv = add64(result.dv, scale64(p, dv));
  }
  /**
   * Subtract one corner tensor term.
   *
   * It uses the same basis and derivatives as both interpolants.
   */
  function subtract(p: AutoMovieVector3Tuple, i: number, j: number): void {
    add(
      p,
      -hu[0]![i]! * hv[0]![j]!,
      -hu[1]![i]! * hv[0]![j]!,
      -hu[0]![i]! * hv[1]![j]!,
    );
  }
}
