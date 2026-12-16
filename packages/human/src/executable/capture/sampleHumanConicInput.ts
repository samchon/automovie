import type {
  AutoMovieVector2Tuple,
  IAutoMovieViewChain,
} from "@automovie/interface";

/**
 * Emit each subarc start once, including every original guide. The closed
 * polyline supplies the final edge. Positive rational weights confine an arc
 * to its control triangle, so distance to the finite chord bounds the display
 * deviation in the orthonormal section plane. The 0.05 mm budget applies
 * only to these inspection marks.
 */
export function sampleHumanConicInput(
  arc: IAutoMovieViewChain.IArc,
  emit: (point: AutoMovieVector2Tuple) => void,
): void {
  function split(
    a: AutoMovieVector2Tuple,
    b: AutoMovieVector2Tuple,
    c: AutoMovieVector2Tuple,
    weight: number,
    depth: number,
  ): void {
    const x: number = c[0] - a[0];
    const y: number = c[1] - a[1];
    const u: number = b[0] - a[0];
    const v: number = b[1] - a[1];
    const square: number = x * x + y * y;
    const t: number =
      square === 0 ? 0 : Math.max(0, Math.min(1, (u * x + v * y) / square));
    const deviation: number = Math.hypot(u - t * x, v - t * y);
    if (!Number.isFinite(deviation) || !Number.isFinite(weight) || weight <= 0)
      throw new Error("Expected a finite conic with positive middle weight.");
    if (deviation <= 0.05) {
      emit(a);
      return;
    }
    if (depth === 20)
      throw new Error("Conic subdivision did not reach the display tolerance.");

    // Homogeneous de Casteljau at one half. Normalizing each child's
    // endpoint weights to one changes its parameterization only.
    const fraction: number = weight / (1 + weight);
    const left: AutoMovieVector2Tuple = [
      a[0] + fraction * u,
      a[1] + fraction * v,
    ];
    const right: AutoMovieVector2Tuple = [
      c[0] + fraction * (b[0] - c[0]),
      c[1] + fraction * (b[1] - c[1]),
    ];
    const middle: AutoMovieVector2Tuple = [
      (left[0] + right[0]) / 2,
      (left[1] + right[1]) / 2,
    ];
    const child: number = Math.sqrt((1 + weight) / 2);
    split(a, left, middle, child, depth + 1);
    split(middle, right, c, child, depth + 1);
  }
  split(arc.start, arc.control, arc.end, arc.weight, 0);
}
