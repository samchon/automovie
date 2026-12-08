import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1BreastProjectionCarry } from "./humanF1BreastProjectionCarry";

/** Carry the native mound, including its sampled and reflected sources. */
export function humanF1BreastProjectionPlace(
  family: IAutoMovieHumanConicLoft.IFamily,
  rail: number,
  advance: number,
): IAutoMovieHumanConicLoft.IFamily {
  if (advance === 0) return family;
  const native: IAutoMovieHumanConicLoft.INative | undefined = family.native;
  if (native === undefined)
    throw new Error("mammary attachment requires the native mound source");
  return {
    ...family,
    native: {
      axis: native.axis,
      source: (owner) =>
        humanF1BreastProjectionCarry(
          native.source({ ...owner, native }),
          rail,
          advance,
        ),
      part: (owner, stations) =>
        humanF1BreastProjectionCarry(
          native.part({ ...owner, native }, stations),
          rail,
          advance,
        ),
      mirror: (owner, name) =>
        humanF1BreastProjectionPlace(
          native.mirror({ ...owner, native }, name),
          rail,
          advance,
        ),
    },
  };
}
