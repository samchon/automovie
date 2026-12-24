import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

/** The first thing in a look that keeps it from being drawn, or null. */
export function findFilmLookFault(look: IAutoMovieFilmLook): string | null {
  if (look.input !== "picture") {
    const { minimum, maximum }: IAutoMovieFilmLook.IStops = look.input;
    if (minimum >= maximum)
      return `The look's stops must rise from minimum to maximum, but they are ${minimum} and ${maximum}`;
  }
  if (look.curves === undefined && look.lattice === undefined)
    return "The look has neither curves nor a lattice";
  for (const [name, table, largest] of [
    ["curves", look.curves, 65_536],
    ["lattice", look.lattice, 256],
  ] as const) {
    if (table === undefined) continue;
    const { size, values }: IAutoMovieFilmLook.ITable = table;
    if (!Number.isInteger(size) || size < 2 || size > largest)
      return `The look's ${name} must have 2 to ${largest} entries along a channel, but size is ${size}`;
    // A lattice has an entry for every triple of channel steps.
    const count: number = 3 * (name === "lattice" ? size * size * size : size);
    if (values.length !== count)
      return `The look's ${name} of size ${size} needs ${count} values, but it has ${values.length}`;
    for (
      const channel of
      [
        "r",
        "g",
        "b",
      ] as const satisfies readonly (keyof IAutoMovieFilmOptics.IChannels)[]
    ) {
      const first: number = table.minimum?.[channel] ?? 0;
      const last: number = table.maximum?.[channel] ?? 1;
      if (first >= last)
        return `The look's ${name} must have a range that rises, but channel ${channel} runs from ${first} to ${last}`;
    }
  }
  return null;
}
