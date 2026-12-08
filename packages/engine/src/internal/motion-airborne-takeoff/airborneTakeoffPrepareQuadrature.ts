import type { AutoMovieEngineMotionAirborneTakeoff } from "../../motion/AutoMovieEngineMotionAirborneTakeoff";
import type { IAggregate as IAirborneQuadratureAggregateTypesAggregate } from "../airborne-motion/airborne-quadrature-aggregate-types/IAggregate";
import type { INode as IAirborneQuadratureAggregateTypesNode } from "../airborne-motion/airborne-quadrature-aggregate-types/INode";
import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "../airborne-motion/airborne-quadrature-aggregate-types/IPanel";
import type { IPlace as IAirborneQuadratureAggregateTypesPlace } from "../airborne-motion/airborne-quadrature-aggregate-types/IPlace";
import type { IRead as IAirborneQuadratureAggregateTypesRead } from "../airborne-motion/airborne-quadrature-aggregate-types/IRead";
import type { IWeighed as IAirborneQuadratureAggregateTypesWeighed } from "../airborne-motion/airborne-quadrature-aggregate-types/IWeighed";
import { prepareAirborneQuadratureAggregate } from "../airborne-motion/prepareAirborneQuadratureAggregate";

/**
 * Adaptive Simpson integration of a shooting seed's vector integrand.
 */
export function airborneTakeoffPrepareQuadrature(props: AutoMovieEngineMotionAirborneTakeoff.IQuadratureProps): number[] {
  /**
   * One leaf's samples, half rules and corrected integral/error vectors.
   */
  interface IPanel extends IAirborneQuadratureAggregateTypesPanel {
    /**
     * End, seconds.
     */
    end: number;

    /**
     * Integrand at start.
     */
    fa: readonly number[];

    /**
     * Integrand at the midpoint.
     */
    fm: readonly number[];

    /**
     * Integrand at the end.
     */
    fb: readonly number[];

    /**
     * Integrand at the first quarter.
     */
    fl: readonly number[];

    /**
     * Integrand at the third quarter.
     */
    fr: readonly number[];

    /**
     * Left half's Simpson integral.
     */
    left: number[];

    /**
     * Right half's Simpson integral.
     */
    right: number[];
  }
  const { start, end, tolerance, components }: AutoMovieEngineMotionAirborneTakeoff.IQuadratureProps = props;
  if (end <= start)
    throw new Error("AirborneTakeoffQuadrature needs a forward interval");
  if (tolerance < 0)
    throw new Error(
      "AirborneTakeoffQuadrature needs a nonnegative error budget",
    );
  const first: readonly number[] = props.read(start);
  const dimensions: number = first.length;
  function admit(value: readonly number[], t: number): readonly number[] {
    if (dimensions === 0 || value.length !== dimensions)
      throw new Error(
        `AirborneTakeoffQuadrature needs a nonempty fixed-dimension vector at ${t} s`,
      );
    return [...value];
  }
  function read(t: number): readonly number[] {
    return admit(props.read(t), t);
  }
  function simpson(
    start: number,
    end: number,
    fa: readonly number[],
    fm: readonly number[],
    fb: readonly number[],
  ): number[] {
    const scale: number = (end - start) / 6;
    return fa.map(
      (v: number, i: number): number => scale * (v + 4 * fm[i]! + fb[i]!),
    );
  }
  function panel(
    start: number,
    end: number,
    fa: readonly number[],
    fm: readonly number[],
    fb: readonly number[],
    coarse: readonly number[],
  ): IPanel {
    const m: number = start + (end - start) / 2;
    const l: number = start + (m - start) / 2;
    const r: number = m + (end - m) / 2;
    if (start >= l || l >= m || m >= r || r >= end)
      throw new Error(
        `AirborneTakeoffQuadrature cannot resolve ${start} to ${end} s`,
      );
    const fl: readonly number[] = read(l);
    const fr: readonly number[] = read(r);
    const left: number[] = simpson(start, m, fa, fl, fm);
    const right: number[] = simpson(m, end, fm, fr, fb);
    const delta: number[] = left.map(
      (v: number, i: number): number => (v + right[i]! - coarse[i]!) / 15,
    );
    const value: number[] = left.map(
      (v: number, i: number): number => v + right[i]! + delta[i]!,
    );

    return {
      start,
      end,
      fa,
      fm,
      fb,
      fl,
      fr,
      left,
      right,
      value,
      // A component whose estimated error leaves the whole integral's
      // magnitude unchanged in floating point is resolved: no refinement
      // can move the computed sum (Gander and Gautschi's termination test,
      // is + (i2 - i1) == is).
      error: delta.map((v: number, i: number): number =>
        scale[i]! + Math.abs(v) === scale[i]! ? 0 : Math.abs(v),
      ),
    };
  }
  const fa: readonly number[] = admit(first, start);
  const fm: readonly number[] = read(start + (end - start) / 2);
  const fb: readonly number[] = read(end);
  // Each component's magnitude the roundoff test reads: the coarse Simpson
  // integral of its absolute value over the whole interval.
  const scale: readonly number[] = simpson(
    start,
    end,
    fa.map(Math.abs),
    fm.map(Math.abs),
    fb.map(Math.abs),
  );
  const leaves: IPanel[] = [
    panel(start, end, fa, fm, fb, simpson(start, end, fa, fm, fb)),
  ];
  if (components !== undefined) {
    const aggregate: IAirborneQuadratureAggregateTypesAggregate<IPanel> =
      prepareAirborneQuadratureAggregate(leaves[0]!, components);
    let tree: IAirborneQuadratureAggregateTypesNode<IPanel> =
      aggregate.root;
    for (;;) {
      const { value, roundoff }: IAirborneQuadratureAggregateTypesRead =
        aggregate.read(tree);
      const measure: AutoMovieEngineMotionAirborneTakeoff.IQuadratureError = props.prepareError(
        value,
      );
      const weights: readonly number[] = measure.weights!;
      const rounding: number = measure.error(roundoff);
      if (rounding < 0)
        throw new Error(
          "AirborneTakeoffQuadrature received an invalid panel error",
        );
      const weighed: IAirborneQuadratureAggregateTypesWeighed<IPanel> =
        aggregate.prepareWeighed(tree, weights);
      if (weighed.estimate(rounding) <= tolerance) return [...value];
      const worst: IAirborneQuadratureAggregateTypesPlace<IPanel> =
        weighed.worst();
      const selected: IPanel = worst.leaf.panel;
      // No leaf left with an error the budget weighs: every one is resolved,
      // and the rest is the arithmetic's own roundoff.
      if (
        components(selected.error).every(
          (c: number, i: number): boolean => c * weights[i]! === 0,
        )
      )
        return [...value];
      const middle: number = selected.start + (selected.end - selected.start) / 2;
      tree = aggregate.replace(
        tree,
        worst,
        panel(
          selected.start,
          middle,
          selected.fa,
          selected.fl,
          selected.fm,
          selected.left,
        ),
        panel(
          middle,
          selected.end,
          selected.fm,
          selected.fr,
          selected.fb,
          selected.right,
        ),
      );
    }
  }
  for (;;) {
    const value: number[] = Array.from({ length: dimensions }, (): number => 0);
    for (const leaf of leaves)
      for (let i: number = 0; i < value.length; i++)
        value[i]! += leaf.value[i]!;
    const measure: AutoMovieEngineMotionAirborneTakeoff.IQuadratureError = props.prepareError(
      value,
    );
    let estimate: number = 0;
    let worst: number = 0;
    let largest: number = -1;
    for (let i: number = 0; i < leaves.length; i++) {
      const score: number = measure.error(leaves[i]!.error);
      if (score < 0)
        throw new Error(
          "AirborneTakeoffQuadrature received an invalid panel error",
        );
      estimate += score;
      if (score > largest) {
        largest = score;
        worst = i;
      }
    }
    if (estimate <= tolerance) return value;
    const leaf: IPanel = leaves[worst]!;
    const m: number = leaf.start + (leaf.end - leaf.start) / 2;
    leaves.splice(
      worst,
      1,
      panel(leaf.start, m, leaf.fa, leaf.fl, leaf.fm, leaf.left),
      panel(m, leaf.end, leaf.fm, leaf.fr, leaf.fb, leaf.right),
    );
  }
}
