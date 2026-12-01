import type { AutoMovieArchetypeProjectile } from "../AutoMovieArchetypeProjectile";

/*
 * A projectile's flight data for its body, which `createProjectile.flight`
 * gives: its drag, its restitution where it bounces or rolls, and its embedding
 * where it sticks, each only where `createProjectile.FLIGHT` read it.
 * Parameter kind: A launched kind; a cartridge, loaded and never launched, has no
 * flight data.
 * Parameter model: The read object, where the kind has one.
 * Parameter radius: The sphere's or the shaft's radius, metres, whose cross-section
 * is the drag's reference area.
 * Returns: The body's flight data, for `AutoMovieArchetypeBuilder.build`.
 */
export function projectileFlight(
  kind: Exclude<AutoMovieArchetypeProjectile.Kind, "cartridge">,
  model: AutoMovieArchetypeProjectile.Model | undefined,
  radius: number,
): AutoMovieArchetypeProjectile.IFlightResult {
  const area: number = Math.PI * radius * radius;
  const embed: number | undefined =
    kind === "ball"
      ? AutoMovieArchetypeProjectile.FLIGHT.ballEmbed
      : kind === "arrow"
        ? AutoMovieArchetypeProjectile.FLIGHT.arrowEmbed
        : kind === "roundShot" && model !== undefined
          ? AutoMovieArchetypeProjectile.FLIGHT.shotEmbed[model]
          : undefined;
  return {
    ...(kind === "bolt"
      ? {}
      : {
          drag: {
            coefficient:
              kind === "arrow"
                ? AutoMovieArchetypeProjectile.FLIGHT.arrow
                : AutoMovieArchetypeProjectile.FLIGHT.sphere,
            area,
          },
        }),
    ...(AutoMovieArchetypeProjectile.OUTCOME[kind] === "stick"
      ? {}
      : { restitution: AutoMovieArchetypeProjectile.FLIGHT.ground }),
    ...(embed === undefined ? {} : { outcome: { embed } }),
  };
}
