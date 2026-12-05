
import { createWardrobeRefusal } from "./createWardrobeRefusal";

/**
 * Admit a supported jacket close enough to the wearer's own collar.
 */
export function requireWardrobeSleeveMount(subject: string, distance: number): void {
  if (distance > 0.12)
    throw createWardrobeRefusal(
      "prop",
      subject,
      "the jacket must be seated on the performer before threading this sleeve",
    );
}
