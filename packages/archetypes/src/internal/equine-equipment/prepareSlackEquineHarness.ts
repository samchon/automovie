import {
  AutoMovieEngineMotionCatenary,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * A hooked trace or strap hanging between its two world ends at its fixed
 * length: straight when the ends reach that length and hanging in its
 * catenary when they are closer (`AutoMovieEngineMotionCatenary`).
 * @param length The strap's length, metres; its taut chord.
 * @param count The points laid, ends included, at least two.
 * @param maximumArcLoss Optional maximum difference in metres between the
 * declared arc and the displayed polyline. The initial intervals subdivide
 * where their chords exceed their share of that budget.
 * @returns The points in arc order. Without a loss budget, they are equally spaced.
 * @throws {AutoMovieArchetypeRefusal} For ends farther apart than the trace
 *   can reach or an unrepresentable catenary.
 */
export function prepareSlackEquineHarness(
  length: number,
  count: number,
  maximumArcLoss?: number,
): (from: IAutoMovieVector3, to: IAutoMovieVector3) => IAutoMovieVector3[] {
  if (maximumArcLoss !== undefined && maximumArcLoss <= 0)
    throw new RangeError("A displayed trace needs a positive arc-loss budget");
  return (from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3[] => {
    const chord: number = AutoMovieEngineVector3.distance(from, to);
    // The same rigid placements can differ by a floating-point ulp when
    // their world-frame endpoints are read through different carriers.
    const roundoff: number = 8 * Number.EPSILON * Math.max(length, chord);
    if (chord - length > roundoff)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "horse",
        axis: "length",
        value: length,
        feasible: { kind: "range", minimum: chord, maximum: null, unit: "m" },
        reason: `the trace's endpoints are ${chord} m apart`,
        fix: "Bring the hitch attachments within the trace's fixed length.",
      });
    if (Math.abs(chord - length) <= roundoff) {
      const line: (ratio: number) => IAutoMovieVector3 =
        AutoMovieEngineVector3.prepareLerp(from, to);
      return Array.from({ length: count }, (_: unknown, k: number) =>
        line(k / (count - 1)),
      );
    }
    const prepared = AutoMovieEngineMotionCatenary.prepare({ from, to, length });
    if (prepared.success === false)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "horse",
        axis: "length",
        value: length,
        reason: prepared.errors.map(({ reason }) => reason).join(" "),
        fix: prepared.errors.map(({ fix }) => fix).join(" "),
      });
    const curve: AutoMovieEngineMotionCatenary.ICurve | null = prepared.value;
    if (curve === null) throw new Error("Successful harness preparation returned no curve");
    const equal: IAutoMovieVector3[] = Array.from(
      { length: count },
      (_: unknown, k: number) => curve.point(length * (k / (count - 1))),
    );
    return maximumArcLoss === undefined
      ? equal
      : boundTraceArcLoss(curve, equal, maximumArcLoss);
  };
  /** Subdivide chords against exact, proportionally budgeted arc distances. */
  function boundTraceArcLoss(
    curve: AutoMovieEngineMotionCatenary.ICurve,
    equal: readonly IAutoMovieVector3[],
    maximumLoss: number,
  ): IAutoMovieVector3[] {
    const total: number = curve.length;
    if (curve.parameter === 0) {
      // A doubled vertical line may fold between the equally spaced samples.
      const descent: number = AutoMovieEngineVector3.distance(
        equal[0]!,
        curve.lowest,
      );
      const place: number = Math.ceil((descent / total) * (equal.length - 1));
      const points: IAutoMovieVector3[] = [...equal];
      if (
        place > 0 &&
        place < points.length &&
        AutoMovieEngineVector3.distance(points[place - 1]!, curve.lowest) !== 0 &&
        AutoMovieEngineVector3.distance(points[place]!, curve.lowest) !== 0
      )
        points.splice(place, 0, curve.lowest);
      return points;
    }
    const points: IAutoMovieVector3[] = [equal[0]!];
    for (let end: number = 1; end < equal.length; ++end)
      append(
        total * ((end - 1) / (equal.length - 1)),
        total * (end / (equal.length - 1)),
        equal[end - 1]!,
        equal[end]!,
      );
    return points;

    function append(
      start: number,
      end: number,
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
    ): void {
      const arc: number = end - start;
      const chord: number = AutoMovieEngineVector3.distance(from, to);
      if (arc - chord <= (arc / total) * maximumLoss) {
        points.push(to);
        return;
      }
      const middle: number = start + arc / 2;
      if (middle === start || middle === end)
        throw new RangeError(
          "The trace's displayed arc needs a representable subdivision",
        );
      const point: IAutoMovieVector3 = curve.point(middle);
      append(start, middle, from, point);
      append(middle, end, point, to);
    }
  }
}
