import { AutoMovieEngineMath, AutoMovieEngineNaturalSpline } from "@automovie/engine";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { readHumanQuinticShare } from "../../shape-curves/readHumanQuinticShare";
import type { IHumanFeatureTemplateLine } from "./IHumanFeatureTemplateLine";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";
import { humanFeatureTemplateLine } from "./humanFeatureTemplateLine";

/**
 * The template's height over its footprint at a point of the footprint's plane, mm.
 *
 * @param template The feature.
 * @param x The distance from the centre along `along`, mm.
 * @param y The distance from the centre along `across`, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The footprint's radius is the superellipse's, `(|x / a|^n + |y / b|^n)^(1 / n)`. The bump `h (1 - r^2)^3` is the lowest power of `1 - r^2` whose value, slope and bend vanish on the edge; the plateau's ramp is `1 - (10 t^3 - 15 t^4 + 6 t^5)` in `t = (r - flat) / (1 - flat)`, flat to second order at both ends. So either profile meets its wall C2.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One radius and one of two profiles, zero outside the footprint.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No clamp inside the footprint; a template `admit` refuses is refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the units, the two profiles and the edge's continuity.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanFeatureTemplateHeight(template: AutoMovieHumanFeatureTemplate.ITemplate, x: number, y: number): number {
  humanFeatureTemplateAdmit(template);
  if (template.through !== undefined && template.varying !== undefined) {
    const sizes: ISizes = sized(template, x);
    return sizes.height * profile(template, Math.abs(y) / (y >= 0 ? sizes.sides[0] : sizes.sides[1])) * reach(template, x);
  }
  const b: number = half(template, y);
  if (template.through !== undefined) return template.height * profile(template, Math.abs(y) / b) * reach(template, x);
  const n: number = template.squareness ?? 2;
  const r: number = AutoMovieEngineMath.pow(AutoMovieEngineMath.pow(Math.abs(x / template.extent.along), n) + AutoMovieEngineMath.pow(Math.abs(y / b), n), 1 / n);
  return template.height * profile(template, r);
}

/**
 * A varying ridge's sizes at one place of its line.
 */
interface ISizes {
  /** The height, mm. */
  height: number;

  /** The half widths toward `across` and away from it, mm. */
  sides: [number, number];
}

/**
 * A varying ridge's height and half widths at `x` along its line from the middle: the natural cubic through the landmarks' values in
 * their arc length, read at the nearest point of the line (its ends past them).
 */
function sized(template: AutoMovieHumanFeatureTemplate.ITemplate, x: number): ISizes {
  const centre: IHumanFeatureTemplateLine = humanFeatureTemplateLine(
    template.through!,
  );
  const arcs: number[] = centre.knots.map((u: number): number => centre.arc(u));
  const varying: AutoMovieHumanFeatureTemplate.IVarying = template.varying!;
  function at(values: readonly number[]): number {
    return AutoMovieEngineNaturalSpline.evaluate(
      AutoMovieEngineNaturalSpline.create(arcs, [...values]),
      Math.min(centre.length, Math.max(0, x + centre.length / 2)),
    );
  }
  return {
    height: at(varying.heights),
    sides: [
      at(varying.sides.map((s: [number, number]): number => s[0])),
      at(varying.sides.map((s: [number, number]): number => s[1])),
    ],
  };
}

/**
 * The half width on a side of the centre line.
 */
function half(template: AutoMovieHumanFeatureTemplate.ITemplate, y: number): number {
  return template.sides === undefined
    ? template.extent.across
    : y >= 0
      ? template.sides[0]
      : template.sides[1];
}

/**
 * The height's share at footprint radius `r`: the bump `(1 - r^2)^3`, or the plateau to `flat` with its quintic ramp to the edge.
 */
function profile(template: AutoMovieHumanFeatureTemplate.ITemplate, r: number): number {
  if (r >= 1) return 0;
  if (template.flat === undefined) return AutoMovieEngineMath.pow(1 - r * r, 3);
  if (r <= template.flat) return 1;
  return 1 - readHumanQuinticShare((r - template.flat) / (1 - template.flat));
}

/**
 * A ridge's share along its line: whole to within its half width of each end, then down by the quintic ramp to the end. An end
 * that joins another template holds the whole height up to the end and ramps out past it over the same half width.
 */
function reach(template: AutoMovieHumanFeatureTemplate.ITemplate, x: number): number {
  const a: number = template.extent.along;
  // A ridge whose sizes vary ramps out over its own end's wider side, so a deep end is not faded over another place's width.
  const r: number =
    template.varying !== undefined
      ? Math.max(...sized(template, Math.sign(x || 1) * a).sides)
      : Math.max(template.extent.across, ...(template.sides ?? []));
  const joined: number = template.joins === undefined
    ? 0
    : template.joins.end === "end"
      ? 1
      : -1;
  const out: number = Math.abs(x) - (Math.sign(x) === joined ? a : a - r);
  return out <= 0 ? 1 : 1 - readHumanQuinticShare(out / r);
}
