import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { readHumanQuinticShare } from "../../shape-curves/readHumanQuinticShare";
import { humanFeatureTemplateHeight } from "./humanFeatureTemplateHeight";
import { humanFeatureTemplateRead } from "./humanFeatureTemplateRead";

/**
 * The height of several templates at one point of their segment's frame. A ridge that joins another (`IJoin`) is blended onto the
 * field so far by the cubic smooth maximum of width `k = blend`, `max(a, b) + (k - |a - b|)^3 / (6 k^2)` where `|a - b| < k`, C2
 * in both; its share is weighed by the quintic smoothstep of its own height over `k`, so outside its footprint the field is exactly
 * what it was, and where both stand `k` or more it is the smooth maximum itself: equal heights `h` meet at `h + k / 6`, not `2 h`.
 * Every other template adds. A branch is blended after the template it joins and after every template listed before it.
 *
 * @param templates The features, each branch after the template it joins.
 * @param p The point in the segment's frame, mm.
 * @param normal The host wall's unit normal at `p`, for host-standing templates.
 */
export function humanFeatureTemplateUnion(
  templates: readonly AutoMovieHumanFeatureTemplate.ITemplate[],
  p: AutoMovieVector3Tuple,
  normal?: AutoMovieVector3Tuple,
): number {
  let field: number = 0;
  templates.forEach((
    template: AutoMovieHumanFeatureTemplate.ITemplate,
    i: number,
  ): void => {
    const reading: AutoMovieHumanFeatureTemplate.IReading = humanFeatureTemplateRead(template, p, normal);
    const h: number = humanFeatureTemplateHeight(template, reading.x, reading.y);
    if (template.joins === undefined) {
      field += h;
      return;
    }
    const joined: AutoMovieHumanFeatureTemplate.ITemplate | undefined = templates.slice(0, i).find(
      (other: AutoMovieHumanFeatureTemplate.ITemplate): boolean => other.name === template.joins!.template,
    );
    if (joined === undefined)
      throw new Error("feature template: " + template.name + " joins " + template.joins.template + ", which is not listed before it");
    if (Math.sign(joined.height) !== Math.sign(template.height))
      throw new Error("feature template: " + template.name + " and the template it joins stand to opposite sides");
    const sign: number = Math.sign(template.height);
    const k: number = template.joins.blend;
    field += sign * above(sign * (h - field), k) * readHumanQuinticShare((sign * h) / k);
  });
  return field;
}

/**
 * The part of the cubic smooth maximum `max(a, b) + (k - |a - b|)^3 / (6 k^2)` above `a`, as a function of `d = b - a`.
 */
function above(d: number, k: number): number {
  if (d >= k) return d;
  if (d <= -k) return 0;
  return Math.max(d, 0) +
    AutoMovieGeometryMath.pow(k - Math.abs(d), 3) / (6 *
    k *
    k);
}
