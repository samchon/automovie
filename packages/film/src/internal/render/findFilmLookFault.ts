import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

/**
 * Largest 1D curve table length per channel (`65_536 = 2^16` entries, 768 KiB
 * as 3-channel float32), matching the Adobe `.cube` 1D LUT maximum size.
 */
const MAX_CURVE_SIZE: number = 65_536;

/**
 * Largest 3D lattice edge length (`256` entries per axis, `256^3` texels =
 * 256 MiB as RGBA32F), matching the Adobe `.cube` 3D LUT maximum size and
 * staying within WebGL 2.0 `MAX_3D_TEXTURE_SIZE`.
 */
const MAX_LATTICE_SIZE: number = 256;

/**
 * The first thing in a look that keeps it from being drawn, or null.
 *
 * Out-of-range table sizes return a descriptive fault string.
 *
 * @reference [Adobe Cube LUT Specification 1.0](https://web.archive.org/web/20220220033515/https://wwwimages2.adobe.com/content/dam/acom/en/products/speedgrade/cc/pdfs/cube-lut-specification-1.0.pdf):
 *   1D (2..65536) and 3D (2..256) look-up table dimension limits
 */
export function findFilmLookFault(look: IAutoMovieFilmLook): string | null {
  if (look.input !== "picture") {
    const { minimum, maximum }: IAutoMovieFilmLook.IStops = look.input;
    if (minimum >= maximum)
      return `The look's stops must rise from minimum to maximum, but they are ${minimum} and ${maximum}`;
  }
  if (look.curves === undefined && look.lattice === undefined)
    return "The look has neither curves nor a lattice";
  for (const [name, table, largest] of [
    ["curves", look.curves, MAX_CURVE_SIZE],
    ["lattice", look.lattice, MAX_LATTICE_SIZE],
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
