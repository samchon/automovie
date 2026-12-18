import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_FLIGHT } from "./PROJECTILE_FLIGHT";

/**
 * A projectile's flight data for its body, which `AutoMovieArchetypeProjectile.flight`
 * gives: its drag and its restitution on soil, each only where
 * `AutoMovieArchetypeProjectile.FLIGHT` read it.
 *
 * @param kind A launched kind; a cartridge, loaded and never launched, has no
 *   flight data.
 * @param radius The sphere's or the shaft's radius, metres, whose cross-section
 *   is the drag's reference area.
 * @returns The body's flight data.
 */
export function projectileFlight(
  kind: Exclude<AutoMovieArchetypeProjectile.Kind, "cartridge">,
  radius: number,
): AutoMovieArchetypeProjectile.IFlightResult {
  return {
    ...(kind === "bolt"
      ? {}
      : {
          drag: {
            coefficient:
              kind === "arrow"
                ? PROJECTILE_FLIGHT.arrow
                : PROJECTILE_FLIGHT.sphere,
            area: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: Math.PI, powers: { radius: 2 } }] },
              { radius },
            ),
          },
        }),
    ...(kind === "roundShot" || kind === "grenade" || kind === "stone"
      ? { restitution: PROJECTILE_FLIGHT.ground }
      : {}),
  };
}
