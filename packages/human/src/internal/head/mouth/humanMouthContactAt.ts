import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

/** Height of the contact line at a lateral place, flat beyond the cheilia. */
export function humanMouthContactAt(
  mouth: IAutoMovieHumanOralAnatomy,
  z: number,
): number {
  const last: number = mouth.contact.length - 1;
  const u: number = Math.min(1, Math.abs(z) / mouth.width) * last;
  const i: number = Math.min(last - 1, Math.floor(u));
  const f: number = u - i;
  return mouth.contact[i]! * (1 - f) + mouth.contact[i + 1]! * f;
}
