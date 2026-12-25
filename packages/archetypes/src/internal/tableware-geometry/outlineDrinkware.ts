import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import type { IDrinkwareStation } from "./IDrinkwareStation";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
/** Exactly 0 at 90 degrees, so that a bowl ends at its widest place itself. */
const cosine = (degrees: number): number => sine(90 - degrees);

/** The angles that divide an arc evenly, its ends counted. */
const steps = (from: number, to: number, count: number): readonly number[] =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

/**
 * The stations of a body's outline: `straight` from floor to rim, `opening` up to
 * its rim, opening to its `belly` and closing to its rim, or upright to its
 * `shoulder` and closing to its neck.
 *
 * A bowl opens along an ellipse from `opens` degrees off its bottom, so its
 * wall leaves the floor at a slope and not level with it. A shoulder closes
 * along one up to `closes` degrees, short of level. Both angles are estimated
 * where a form states none.
 */
export function outlineDrinkware(
  {
    outline,
    opens = 30,
    closes = 60,
  }: Pick<AutoMovieArchetypeDrinkware.IForm, "outline" | "opens" | "closes">,
  belly: number,
): readonly IDrinkwareStation[] {
  switch (outline) {
    case "straight":
      return [
        { at: 0, floor: 1, widest: 0, end: 0 },
        { at: 1, floor: 0, widest: 0, end: 1 },
      ];
    case "opening":
      return open(1, opens);
    case "belly":
      return [...open(belly, opens), ...close(belly, closes).slice(1)];
    case "shoulder":
      return [{ at: 0, floor: 0, widest: 1, end: 0 }, ...close(belly, closes)];
  }
}

/** From the floor out to the widest place at `belly` of the height. */
const open = (belly: number, from: number): IDrinkwareStation[] =>
  steps(from, 90, 4).map((angle) => {
    const widest: number = (sine(angle) - sine(from)) / (1 - sine(from));
    return {
      at: belly * (1 - cosine(angle) / cosine(from)),
      floor: 1 - widest,
      widest,
      end: 0,
    };
  });

/** From the widest place in to the rim or the neck. */
const close = (belly: number, to: number): IDrinkwareStation[] =>
  steps(0, to, 3).map((angle) => {
    const widest: number = (cosine(angle) - cosine(to)) / (1 - cosine(to));
    return {
      at: belly + ((1 - belly) * sine(angle)) / sine(to),
      floor: 0,
      widest,
      end: 1 - widest,
    };
  });
