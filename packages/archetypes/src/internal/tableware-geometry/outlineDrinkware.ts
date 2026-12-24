import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import type { IDrinkwareStation } from "./IDrinkwareStation";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
/** Exactly 0 at 90 degrees, so that a bowl ends at its widest place itself. */
const cosine = (degrees: number): number => sine(90 - degrees);

/**
 * A bowl opens along an ellipse from 30 degrees off its bottom, so its wall
 * leaves the floor at a slope and not level with it. Authored.
 */
const OPENING: readonly number[] = [30, 45, 60, 75, 90];

/** A shoulder closes along an ellipse up to 60 degrees, short of level. Authored. */
const CLOSING: readonly number[] = [0, 20, 40, 60];

/** From the floor out to the widest place at `belly` of the height. */
const open = (belly: number): IDrinkwareStation[] =>
  OPENING.map((angle) => {
    const widest: number = (sine(angle) - sine(30)) / (1 - sine(30));
    return {
      at: belly * (1 - cosine(angle) / cosine(30)),
      floor: 1 - widest,
      widest,
      end: 0,
    };
  });

/** From the widest place in to the rim or the neck. */
const close = (belly: number): IDrinkwareStation[] =>
  CLOSING.map((angle) => {
    const widest: number = (cosine(angle) - cosine(60)) / (1 - cosine(60));
    return {
      at: belly + ((1 - belly) * sine(angle)) / sine(60),
      floor: 0,
      widest,
      end: 1 - widest,
    };
  });

/**
 * The outline of each kind's body: a mug and a glass run straight from floor to
 * rim, a cup opens up to its rim, a wine glass opens to its belly and closes to
 * its rim, and a bottle stands upright to its shoulder and closes to its neck.
 */
export function outlineDrinkware(
  kind: AutoMovieArchetypeDrinkware.Kind,
  belly: number,
): readonly IDrinkwareStation[] {
  if (kind === "mug" || kind === "glass")
    return [
      { at: 0, floor: 1, widest: 0, end: 0 },
      { at: 1, floor: 0, widest: 0, end: 1 },
    ];
  if (kind === "cup") return open(1);
  if (kind === "wineGlass") return [...open(belly), ...close(belly).slice(1)];
  return [{ at: 0, floor: 0, widest: 1, end: 0 }, ...close(belly)];
}
