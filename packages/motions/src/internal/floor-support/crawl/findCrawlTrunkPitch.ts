import { CRAWL_MAX_TRUNK_PITCH } from "./CRAWL_MAX_TRUNK_PITCH";
import { CRAWL_PITCH_HALVINGS } from "./CRAWL_PITCH_HALVINGS";

/**
 * The trunk's pitch at which a reading of the body stops holding, sought
 * between upright and `PITCH`.
 * Parameter short: Whether the shoulders still fall short of their place at a
 * pitch, degrees; true at upright and false past the place.
 * Returns: The pitch, degrees.
 */
export function findCrawlTrunkPitch(
  short: (degrees: number) => boolean,
): number {
  let lo: number = 0;
  let hi: number = CRAWL_MAX_TRUNK_PITCH;
  for (let i: number = 0; i < CRAWL_PITCH_HALVINGS; i++) {
    const mid: number = (lo + hi) / 2;
    if (short(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
