import type { AutoMovieVector3Tuple, IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import type { IHumanLoftPart } from "../profile-loft/IHumanLoftPart";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import type { IHumanProfile } from "../profile-loft/IHumanProfile";
import { placeHumanLoftPart } from "../profile-loft/placeHumanLoftPart";

/**
 * Place the border of the red part of the lips on the skin of one person, in the
 * skin's space: millimetres, +X forward, +Y up, +Z right.
 *
 * @param lips Sketches of the lips.
 * @param joints Joints that the lips were drawn on.
 * @param carry New place of each drawn point on the person.
 * @returns Both lines, or undefined where fewer than two sketches name a border.
 */
export function placeHumanLipBorder(
  lips: IHumanLoftPart, joints: IHumanLoftPreset["joints"],
  carry: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (point) => point,
): IAutoMovieHumanOralAnatomy["vermilion"] {
  const profiles: IHumanProfile[] = [];
  for (const { plane, points, vermilion } of lips.profiles)
    if (vermilion) profiles.push({ plane, points: vermilion.map((place) => pointAt(points, place)) });
  if (profiles.length < 2) return undefined;
  const { rows } = placeHumanLoftPart({ ...lips, profiles, corners: undefined, ends: undefined }, joints);
  const line = (lip: 0 | 1): AutoMovieVector3Tuple[] => rows
    .map((row): AutoMovieVector3Tuple => {
      const [left, up, forward] = carry(row[lip]!);
      return [forward, up, 0 - left];
    })
    .sort((a, b) => a[2] - b[2]);
  return { upper: line(0), lower: line(1) };
}

/** Point of a sketch at a number, which may lie between two points. */
function pointAt(points: readonly IHumanProfile.IPoint[], place: number): IHumanProfile.IPoint {
  const from: number = Math.floor(place);
  const share: number = place - from;
  const [a, b] = [points[from]!, points[(from + 1) % points.length]!];
  const mix = (p: number, q: number): number => p + share * (q - p);
  return [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2] ?? 0, b[2] ?? 0)];
}
