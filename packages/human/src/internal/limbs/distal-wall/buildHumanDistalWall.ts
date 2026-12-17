import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { HUMAN_CONIC_SECTION_CORNER } from "../../conic/conic-section/HUMAN_CONIC_SECTION_CORNER";
import { HUMAN_CONIC_SECTION_EDGE } from "../../conic/conic-section/HUMAN_CONIC_SECTION_EDGE";
import { HUMAN_CONIC_SECTION_FAIR } from "../../conic/conic-section/HUMAN_CONIC_SECTION_FAIR";
import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import type { IHumanDistalSection } from "./IHumanDistalSection";

/**
 * Reconstruct the tape wall along a hand, foot or digit path. Knots remain
 * in material coordinates so moving a joint does not relabel a section.
 *
 * For an ellipse with squared support matrix S, the diagonal radius obeys
 * 2 d² = S_uu + 2 S_uv + S_vv. Its +u contact is S e_u / sqrt(S_uu).
 * Adjacent radii in the unit circle thus have dot product ±correlation.
 * The rational conic weight is cos(half angle), and its midpoint sag share
 * is weight / (1 + weight). Subdividing a quarter halves that angle again.
 * A measured contour can replace this elliptical assumption independently
 * at each station without changing the caliper spans.
 *
 * @param sections Observations in strictly increasing station order.
 * @param divisionsPerMm Instrument divisions per mm for transverse readings.
 */
export function buildHumanDistalWall(
  sections: readonly IHumanDistalSection[],
  divisionsPerMm: number = 1,
): Pick<IAutoMovieHumanConicLoft.IFamily, "layout" | "knots" | "values"> {
  if (!Number.isFinite(divisionsPerMm) || divisionsPerMm <= 0)
    throw new Error("distal caliper scale must be finite and positive");
  if (sections.length < 2)
    throw new Error("a distal wall requires at least two sections");
  const split: boolean = sections.some(
    (section: IHumanDistalSection): boolean =>
      section.contour?.medians !== undefined,
  );
  const stride: number = split ? 3 : 2;
  const arcs: number = split ? 8 : 4;
  const knots: number[] = [];
  const values: number[][] = Array.from(
    { length: 4 * stride + arcs },
    (): number[] => [],
  );
  for (const section of sections) {
    const {
      stationMm, depth, breadth, centre, diagonal, contour,
    }: IHumanDistalSection = section;
    const previous: number | undefined = knots.at(-1);
    if (
      !Number.isFinite(stationMm) ||
      (previous !== undefined &&
        (stationMm <= previous || !Number.isFinite(stationMm - previous)))
    )
      throw new Error("distal stations must be finite and strictly increasing");
    knots.push(stationMm);
    const u: number = centre?.[0] ?? 0;
    const v: number = centre?.[1] ?? 0;
    const a: number = depth / 2;
    const b: number = breadth / 2;
    if (!(a > Math.abs(u) && b > Math.abs(v)))
      throw new Error("distal calipers must enclose the joint path");
    if (contour !== undefined) {
      if (diagonal !== undefined)
        throw new Error("a measured contour already determines its diagonal");
      if (
        contour.shoulders.length !== arcs ||
        (contour.medians !== undefined) !== split
      )
        throw new Error("distal contour subdivision must agree across sections");
    }
    let correlation: number = 0;
    if (diagonal !== undefined) {
      const scale: number = Math.max(depth, breadth, diagonal);
      const x: number = depth / scale;
      const y: number = breadth / scale;
      const z: number = diagonal / scale;
      correlation = (2 * z * z - x * x - y * y) / (2 * x * y);
      if (!(diagonal > 0 && Math.abs(correlation) < 1))
        throw new Error("distal calipers do not define a positive ellipse");
    }
    if (contour === undefined) {
      // Apply the inverse affine map to the path origin. Enclosing it in
      // the caliper box alone cannot guarantee a polar chart on the ellipse.
      const y: number = v / b;
      const x: number = u / a - correlation * y;
      if (!(x * x < (1 - y * y) * (1 - correlation * correlation)))
        throw new Error("distal ellipse must enclose the joint path");
    }
    for (let q: number = 0; q < 4; ++q) {
      const sign: number = q < 2 ? 1 : -1;
      const alongU: boolean = q % 2 === 0;
      const offset: number =
        contour?.contacts[q] ?? sign * correlation * (alongU ? b : a);
      const px: number = (u + (alongU ? sign * a : offset)) / divisionsPerMm;
      const py: number = (v + (alongU ? offset : sign * b)) / divisionsPerMm;
      if (
        !Number.isFinite(px) ||
        !Number.isFinite(py) ||
        !(sign * (alongU ? px : py) > 0)
      )
        throw new Error("distal section contact is not representable");
      values[stride * q]!.push(px);
      values[stride * q + 1]!.push(py);
      // The general loft reader limits corner contacts. Reject any section
      // that would lose an observed contact or miss its third caliper.
      const touch: number = alongU ? py : px;
      const edge: number =
        ((alongU ? v : u) + Math.sign(touch) * (alongU ? b : a)) /
        divisionsPerMm;
      if (Math.abs(touch) > HUMAN_CONIC_SECTION_CORNER * Math.abs(edge))
        throw new Error("distal contact exceeds the conic guide limit");
      if (contour !== undefined) {
        if (split)
          values[stride * q + 2]!.push(
            share(contour.medians![q]!, 1 - HUMAN_CONIC_SECTION_EDGE),
          );
        continue;
      }
      const weight: number = Math.sqrt(
        (1 + (alongU ? correlation : -correlation)) / 2,
      );
      if (split) values[stride * q + 2]!.push(weight / (1 + weight));
      const arc: number = split ? Math.sqrt((1 + weight) / 2) : weight;
      const first: number = 4 * stride + (split ? 2 * q : q);
      values[first]!.push(arc / (1 + arc));
      if (split) values[first + 1]!.push(arc / (1 + arc));
    }
    if (contour !== undefined)
      for (let k: number = 0; k < arcs; ++k)
        values[4 * stride + k]!.push(
          share(contour.shoulders[k]!, HUMAN_CONIC_SECTION_FAIR),
        );
  }
  return { layout: humanConicSectionLimb(split ? 1 : 0), knots, values };

  function share(value: number, maximum: number): number {
    if (!(value >= HUMAN_CONIC_SECTION_EDGE && value <= maximum))
      throw new Error("distal contour share outside the conic layout bounds");
    return value;
  }
}
