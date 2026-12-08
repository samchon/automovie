import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

/**
 * How each launched kind's flight ends (#3482): `stick`, it embeds where it
 * strikes; `bounce`, it rebounds and then rolls, as a round shot and a stone
 * do; `roll`, it rolls where it lands. A cartridge is loaded, not launched,
 * so it has none.
 */
export const PROJECTILE_OUTCOME: Readonly<
  Record<
    Exclude<AutoMovieArchetypeProjectile.Kind, "cartridge">,
    "stick" | "bounce" | "roll"
  >
> = {
  ball: "stick",
  arrow: "stick",
  bolt: "stick",
  roundShot: "bounce",
  grenade: "roll",
  stone: "bounce",
};
