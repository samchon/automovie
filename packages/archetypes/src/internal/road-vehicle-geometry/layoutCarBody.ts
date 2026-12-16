import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarShell } from "./ICarShell";
import { carFirewall } from "./carFirewall";
import { layoutCarCabin } from "./layoutCarCabin";
import { layoutCarShell } from "./layoutCarShell";

/**
 * The layout of a car from its class, its driving side and its dimensions.
 *
 * @param kind The class.
 * @param side The driver's side, 1 or -1.
 * @param d The drawn dimensions.
 * @param shell Previously demanded planes of this draw.
 * @returns The layout.
 */
export function layoutCarBody(
  kind: AutoMovieArchetypeCar.Kind,
  side: number,
  d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>,
  shell: ICarShell = layoutCarShell(kind, d),
): ICarBodyLayout {
  return {
    kind,
    side,
    d,
    ...shell,
    window: shell.belt + CAR_RECIPE_WINDOW,
    top: d.height!,
    firewall: carFirewall(kind, shell.door),
    ...layoutCarCabin(kind, side, d, shell),
  };
}
