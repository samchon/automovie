import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_FLIGHT } from "./PROJECTILE_FLIGHT";
import { PROJECTILE_OUTCOME } from "./PROJECTILE_OUTCOME";

/**
 * A projectile's flight data for its body, which `AutoMovieArchetypeProjectile.flight`
 * gives: its drag, its restitution where it bounces or rolls, and its embedding
 * where it sticks, each only where `AutoMovieArchetypeProjectile.FLIGHT` read it.
 *
 * @param kind A launched kind; a cartridge, loaded and never launched, has no
 *   flight data.
 * @param model The read object, where the kind has one.
 * @param radius The sphere's or the shaft's radius, metres, whose cross-section
 *   is the drag's reference area.
 * @returns The body's flight data, for `AutoMovieArchetypeBuilder.build`.
 */
export function projectileFlight(
  kind: Exclude<AutoMovieArchetypeProjectile.Kind, "cartridge">,
  model: AutoMovieArchetypeProjectile.Model | undefined,
  radius: number,
): AutoMovieArchetypeProjectile.IFlightResult {
  const area: number = Math.PI * radius * radius;
  const embed: number | undefined =
    kind === "ball"
      ? PROJECTILE_FLIGHT.ballEmbed
      : kind === "arrow"
        ? PROJECTILE_FLIGHT.arrowEmbed
        : kind === "roundShot" && model !== undefined
          ? PROJECTILE_FLIGHT.shotEmbed[model]
          : undefined;
  return {
    ...(kind === "bolt"
      ? {}
      : {
          drag: {
            coefficient:
              kind === "arrow"
                ? PROJECTILE_FLIGHT.arrow
                : PROJECTILE_FLIGHT.sphere,
            area,
          },
        }),
    ...(PROJECTILE_OUTCOME[kind] === "stick"
      ? {}
      : { restitution: PROJECTILE_FLIGHT.ground }),
    ...(embed === undefined ? {} : { outcome: { embed } }),
  };
}
