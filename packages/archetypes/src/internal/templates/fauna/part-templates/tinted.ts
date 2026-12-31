import type { IStandingBodies } from "./IStandingBodies";

/**
 * Solids in one color, and their steel in another.
 *
 * @param solids One with a color of its own keeps it.
 * @param color `#rrggbb`.
 * @param metal Color of what is made of steel; that of the rest when absent.
 */
export function tinted<Solid extends IStandingBodies.ISolid>(
  solids: Readonly<Record<string, Solid>>,
  color: string,
  metal: string = color,
): Record<string, Solid> {
  return Object.fromEntries(
    Object.entries(solids).map(([name, solid]) => [
      name,
      { color: solid.material === "steel" ? metal : color, ...solid },
    ]),
  );
}
