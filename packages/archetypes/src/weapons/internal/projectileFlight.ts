import type { AutoMovieArchetypeProjectile } from "../AutoMovieArchetypeProjectile";
import { ProjectileRecipe } from "./ProjectileRecipe";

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
): IProjectileFlightResult {
  const flight: typeof AutoMovieArchetypeProjectile.FLIGHT =
    ProjectileRecipe.FLIGHT;
  const area: number = Math.PI * radius * radius;
  const embed: number | undefined =
    kind === "ball"
      ? flight.ballEmbed
      : kind === "arrow"
        ? flight.arrowEmbed
        : kind === "roundShot" && model !== undefined
          ? flight.shotEmbed[model]
          : undefined;
  return {
    ...(kind === "bolt"
      ? {}
      : {
          drag: {
            coefficient: kind === "arrow" ? flight.arrow : flight.sphere,
            area,
          },
        }),
    ...(ProjectileRecipe.OUTCOME[kind] === "stick"
      ? {}
      : { restitution: flight.ground }),
    ...(embed === undefined ? {} : { outcome: { embed } }),
  };
}

interface IProjectileFlightResultDrag {
  coefficient: number;
  area: number;
}

interface IProjectileFlightResultOutcome {
  embed?: number;
}

interface IProjectileFlightResult {
  drag?: IProjectileFlightResultDrag;
  restitution?: number;
  outcome?: IProjectileFlightResultOutcome;
}
