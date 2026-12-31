import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";

/** The place at a lane of an outline. */
export function spotGarmentOutline(
  { corners }: IGarmentOutline,
  lane: number,
): readonly [number, number] {
  const from: number = Math.floor(lane) % GARMENT_LANES;
  const [p, q] = [corners[from]!, corners[(from + 1) % GARMENT_LANES]!];
  return [p[0] + lane % 1 * (q[0] - p[0]), p[1] + lane % 1 * (q[1] - p[1])];
}
