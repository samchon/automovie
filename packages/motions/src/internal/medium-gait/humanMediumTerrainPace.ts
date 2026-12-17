import { SNOW_PER_METRE } from "./human-medium-walk-data/SNOW_PER_METRE";
import { TERRAIN } from "./human-medium-walk-data/TERRAIN";

/**
 * The walking pace on a soft ground, as a share of the land pace.
 *
 * The walking-energy equation scales the metabolic cost by the terrain factor
 * η (Pandolf, Givoni and Goldman 1977), and at a held effort the Froude speed
 * goes as 1 / √η: sand and mud read their factors, soft snow's rises with the
 * depth sunk, and ice keeps the land pace.
 *
 * @param kind The ground.
 * @param depth How deep the feet sink, metres.
 * @returns The pace share, 1 or less.
 */
export function humanMediumTerrainPace(
  kind: "snow" | "sand" | "mud" | "ice",
  depth: number,
): number {
  if (kind === "ice") return 1;
  return 1 /
    Math.sqrt(kind === "snow" ? 1 + SNOW_PER_METRE * depth : TERRAIN[kind]);
}
