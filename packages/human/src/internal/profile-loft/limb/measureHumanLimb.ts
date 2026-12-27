import { AutoMovieGeometryNaturalSpline as Spline } from "@automovie/geometry";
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
      [name, { place, height, width, tissue, bone, sex }],
    ) => {
      const girth: number = spline ? Spline.evaluate(spline, place) : shareAt(sized, place);
      const radius: number = girth / (2 * Math.PI);
      const lift: number = tissue ? raiseHumanMark({
        tissue, height, radius, bone: bone ? read(bone) : 0, layer: fatAt(place, radius), half: width * Math.PI / 180 * radius,
      }) : height * radius;
      const scale: number = sex ? sex[read("sex")] : 1;
      return [name, lift * scale];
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
