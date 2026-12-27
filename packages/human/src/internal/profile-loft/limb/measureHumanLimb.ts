import { AutoMovieGeometryMath as M, AutoMovieGeometryNaturalSpline as Spline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import { raiseHumanMark } from "./raiseHumanMark";

/** Sizes of one person's trunk or limb: every share of the form times the person's own measures. */
export function measureHumanLimb(
  { stations, swellings, layer, breast, hip }: IHumanLimbForm, body: Partial<IHumanGirths>,
): IHumanLimbMeasures {
  const read = <Key extends keyof IHumanGirths>(
    name: Key,
  ): NonNullable<IHumanGirths[Key]> => {
    const value: Partial<IHumanGirths>[Key] = body[name];
    if (value === undefined) throw new RangeError(`Missing measure: ${name}`);
    return value as NonNullable<IHumanGirths[Key]>;
  };
  const femaleBreast: boolean = Boolean(breast && read("sex") === "female");
  const girths: number[] = stations.map(({ girth, own, section }) => {
    if (
      section === "chest" && !femaleBreast && body.chestCircumference !== undefined
    )
      return body.chestCircumference;
    return (own && body[own]) ??
      Object.entries(girth).reduce((sum, [tape, share]) => sum + share * read(tape as keyof IHumanGirths & keyof typeof girth), 0);
  });
  const sized: readonly (readonly [place: number, girth: number])[] = stations.flatMap((
    { place, alone },
    i,
  ) =>
    (alone ? [] : [[place, girths[i]!] as const]));
  // On the trunk the shoulder narrows to the neck over closely spaced sections.
  // Their girths size the relief there alone. A natural spline carries that steep
  // slope down past the rib cage and can even give a negative radius between
  // two positive tapes. ESTIMATE: interpolate tissue size locally, like fat share.
  // The skin itself still follows the smooth lines through the fitted stations.
  const spline: IAutoMovieNaturalCubicSpline | undefined = hip ? undefined : Spline.create(
    sized.map(([place]) => place),
    sized.map(([, girth]) => girth),
  );
  /** Thickness of the fat, if the section were round. */
  const fatAt = (place: number, radius: number): number => {
    if (!layer)
      throw new RangeError("A swelling with a tissue needs the form's layer of fat");
    const share: number = shareAt(layer.map((entry) => [entry.place, entry[read("sex")]]), place) * read("bodyFatPercentage") /
      100;
    return radius * (1 - Math.sqrt(1 - Math.min(1, share)));
  };
  const rectusPeak: number = Object.values(swellings).reduce(
    (peak, { abdomen, tissue, height }) =>
      abdomen && tissue === "muscle" ? Math.max(peak, height) : peak,
    0,
  );
  return {
    girths,
    owns: Object.fromEntries(stations.flatMap((
      { own, section },
      i,
    ): readonly (readonly [number, string])[] => {
      if (
        section === "chest" && !femaleBreast && body.chestCircumference !== undefined
      )
        return [[i, "chestCircumference"]];
      return own && body[own] !== undefined ? [[i, own]] : [];
    })),
    swellings: Object.fromEntries(Object.entries(swellings).map((
      [name, { place, height, width, tissue, bone, sex, abdomen, direction }],
    ) => {
      const girth: number = spline ? Spline.evaluate(spline, place) : shareAt(sized, place);
      const radius: number = girth / (2 * Math.PI);
      const half = width * Math.PI / 180 * radius;
      const lift = (): number => {
        if (!tissue) return height * radius;
        const estimated = fatAt(place, radius);
        const layer = abdomen ? body.abdominalSubcutaneousFatThickness ?? estimated : estimated;
        if (abdomen && tissue === "muscle") {
          // ESTIMATE: absent a local reading, retain the form's share of
          // the lean radius. When `rectusAbdominisThickness` is supplied,
          // scale each belly proportionally to its form share (`height / rectusPeak`)
          // so the inferior taper below the arcuate line stays preserved.
          // (measurement sites: https://pmc.ncbi.nlm.nih.gov/articles/PMC3474411/).
          const share: number = rectusPeak > 0 ? height / rectusPeak : 1;
          const thickness = body.rectusAbdominisThickness !== undefined
            ? body.rectusAbdominisThickness * share
            : height * Math.max(0, radius - estimated);
          // The narrower feature is the seam between the muscles. Its
          // half width ends at the inner inflection of a Gaussian belly.
          const seam = Math.max(0, (90 - direction) * Math.PI / 180 * radius - half / Math.SQRT2);
          return covered(thickness, seam, layer);
        }
        // The navel is tethered. A deep cover rounds its narrow opening
        // instead of cutting a hole deeper than the opening is wide.
        const cover = abdomen && tissue === "fold" ? covered(layer, half, layer) : layer;
        return raiseHumanMark({
          tissue, height, radius, bone: bone ? read(bone) : 0, layer: cover, half,
        });
      };
      const scale: number = sex ? sex[read("sex")] : 1;
      return [name, lift() * scale];
    })),
    sections: Object.fromEntries(stations.flatMap((
      { section, calipers },
      i,
    ) => {
      let size: readonly [number | undefined, number | undefined];
      if (calipers)
        size = [body[calipers[0]], calipers[1] && body[calipers[1]]];
      else if (
        section === undefined || section === "hip" || (section === "chest" && femaleBreast)
      )
        return [];
      else size = [body[`${section}Breadth` as const], body[`${section}Depth` as const]];
      return size.some((span) => span !== undefined) ? [[i, size] as const] : [];
    })),
    ...(femaleBreast && body.chestBreadth !== undefined && body.chestDepth !== undefined && { chest: [body.chestBreadth, body.chestDepth] as const }),
    ...(femaleBreast && { breast: { width: read("bustPointWidth"), girth: read("chestCircumference") } }),
  };
}

/** Avoid overflowing an intermediate area when the resulting length is finite. */
function covered(thickness: number, half: number, layer: number): number {
  const span = M.hypot(half, layer) || 1;
  // A submillimetre span can lose a small area before division.
  if (span < 1) return thickness * (half / span);
  const area = thickness * half;
  // An overflowing area has half > 1 and span >= half, so divide first.
  return area === Infinity ? (thickness / span) * half : area / span;
}

/** Value between two places on the straight line, and that of the nearest one outside. */
function shareAt(
  line: readonly (readonly [place: number, value: number])[],
  place: number,
): number {
  const next: number = line.findIndex(([at]) => at >= place);
  if (next <= 0) return line.at(next)![1];
  const [[from, low], [to, high]] = [line[next - 1]!, line[next]!];
  return low + (high - low) * (place - from) / (to - from);
}
