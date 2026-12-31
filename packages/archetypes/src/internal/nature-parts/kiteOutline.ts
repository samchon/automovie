import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";

/**
 * The surface of a thin leaf in its local frame, its foot below.
 *
 * @param length From foot to tip, metres.
 * @param width Where it is widest, metres.
 * @param thickness Metres.
 * @param widest Where it is widest, as a share of its length.
 * @param profile The widest section replaces an endpoint when they coincide.
 */
export function kiteOutline(
  length: IStandingBodies.Measure,
  width: IStandingBodies.Measure,
  thickness: IStandingBodies.Measure,
  widest: number,
  profile: "base" | "middle" | "tip",
): IAutoMoviePartLeaf["drawing"] {
  const along = (share: IStandingBodies.Measure): IStandingBodies.Measure =>
    scaled(difference<string>(share, 0.5), length);
  const point = (share: number): AutoMovieArchetypeSketch.ISection =>
    AutoMovieArchetypeSketch.section<string>(along(share), [{ point: [0, 0] }]);
  // Round the shoulders of a leaf between its root, broadest section and tip.
  const across = (share: IStandingBodies.Measure, span: number): AutoMovieArchetypeSketch.ISection => AutoMovieArchetypeSketch.section<string>(along(share), [
    { point: [scaled(scaled<never>(0.5, span), width), scaled(-0.5, thickness)], corner: true },
    { point: [scaled(scaled<never>(0.5, span), width), scaled(0.5, thickness)], corner: true },
    { point: [scaled(scaled<never>(-0.5, span), width), scaled(0.5, thickness)], corner: true },
    { point: [scaled(scaled<never>(-0.5, span), width), scaled(-0.5, thickness)], corner: true },
  ]);
  return AutoMovieArchetypeSketch.loft<string>([
    ...(profile !== "base" ? [point(0), across(scaled(0.5, widest), 0.68)] : []),
    across(widest, 1),
    ...(profile === "middle" ? [across(scaled(0.5, sum(widest, 1)), 0.64)] : []),
    ...(profile !== "tip" ? [point(1)] : []),
  ]);
}
