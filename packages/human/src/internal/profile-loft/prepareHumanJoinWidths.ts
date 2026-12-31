import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { measureHumanFingerGap } from "./measureHumanFingerGap";

/**
 * Minimum local blend cell share supported by `AutoMovieGeometryLoftAssembly.IBlend.detail`
 * (`COARSE.parting = 1/4`). Transitions down to this fraction of the part's sampling cell size
 * are resolved locally along the active blend boundary without widening the physical join.
 */
const MIN_LOCAL_BLEND_SHARE: number = 1 / 4;

type Side = "left" | "right" | "both";

interface IMeasuredWidth {
  readonly requested: number;
  readonly effective: number;
  readonly detail: number | undefined;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}

/** Measure one physical width per declared join and side for this drawing. */
export function prepareHumanJoinWidths(sketches: Readonly<Record<string, IHumanSkinSketch>>) {
  const widths: Record<Side, Map<IHumanSkinNode.IRadius, IMeasuredWidth>> = {
    left: new Map(), right: new Map(), both: new Map(),
  };
  const find = (name: string): IHumanSkinSketch => {
    const sketch: IHumanSkinSketch | undefined = sketches[name];
    if (!sketch) throw new RangeError(`Missing part: ${name}`);
    return sketch;
  };
  const right = (name: string): string => `${name}.right`;
  const sideNames = (name: string, side: Side): readonly string[] => {
    if (side === "left") return [name];
    if (side === "right") return [sketches[right(name)] ? right(name) : name];
    return sketches[right(name)] ? [name, right(name)] : [name];
  };
  const measureWidth = (
    radius: IHumanSkinNode.IBlend["radius"],
    side: Side,
  ): IMeasuredWidth => {
    if (typeof radius === "number")
      return { requested: radius, effective: radius, detail: undefined, notes: [] };
    const known: IMeasuredWidth | undefined = widths[side].get(radius);
    if (known) return known;
    const gap = (rightHand: boolean): number => measureHumanFingerGap(
      radius.of.map((name) => find(rightHand && sketches[right(name)] ? right(name) : name)),
    );
    // A reflected palm uses the same exit sections in the same order.
    // An edit to even one shaft needs its own set of facing supports.
    const sharedWeb = radius.fingerWebs && radius.of.every((name) => !sketches[right(name)]);
    const limit: number = !radius.fingerWebs ? Infinity
      : sharedWeb ? gap(false)
      : side === "both" ? Math.min(gap(false), gap(true)) : gap(side === "right");
    const refine: boolean = radius.refine === true || radius.fingerWebs === true;
    // One round applies to every neighbour. Find its narrowest physical
    // support and its coarsest sampling requirement independently. The two
    // can belong to different fingers or different sides of the groin.
    let requested: number = limit;
    let detail: number = 0;
    let coarse: string = radius.of[0]!;
    for (const base of radius.of)
      for (const name of sideNames(base, side)) {
        const sketch: IHumanSkinSketch = find(name);
        if (sketch.half === undefined)
          throw new RangeError(`A join is measured by a part without a breadth: ${name}`);
        requested = Math.min(requested, radius.share * sketch.half);
        if (sketch.detail > detail) {
          coarse = name;
          detail = sketch.detail;
        }
      }
    const floor: number = refine ? MIN_LOCAL_BLEND_SHARE * detail : detail;
    // Refining a loft must not alter either the declared anatomy or
    // the order of its cuts. If local sampling cannot reach the round,
    // report the shortfall and retain the specified physical surface.
    const effective: number = refine || requested === 0 ? requested : Math.min(limit, Math.max(floor, requested));
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    if (effective > requested) notes.push({
      node: coarse,
      contract: "each join is resolved by the sampling grid",
      detail: `The requested join width of ${requested.toFixed(4)} mm was widened to ${effective.toFixed(4)} mm. The sampling floor of ${coarse} is ${floor.toFixed(4)} mm.`,
    });
    if (limit < floor && radius.share > 0) notes.push({
      node: coarse,
      contract: "each web keeps the clearance of its free shafts",
      detail: `The ${limit} mm shaft gap limits the round below the ${floor} mm local sampling floor. Kept the physical gap limit.`,
    });
    else if (refine && requested > 0 && requested < floor) notes.push({
      node: coarse,
      contract: "each join is resolved by the sampling grid",
      detail: `The ${requested} mm round is below the ${floor} mm local sampling floor on the ${side} drawing. Retained the requested width.`,
    });
    const result: IMeasuredWidth = {
      requested, effective, detail: effective > 0 && effective < detail ? Math.max(floor, effective) : undefined, notes,
    };
    // A sampling finding can name the drawing side. Leave those
    // messages to the caller's own measurement.
    if (sharedWeb && !notes.length) {
      widths.left.set(radius, result);
      widths.right.set(radius, result);
      widths.both.set(radius, result);
    } else widths[side].set(radius, result);
    return result;
  };
  return measureWidth;
}
