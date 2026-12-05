import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1 } from "@automovie/interface";
import { AutoMovieHumanF1DigitRoots } from "../../digit/AutoMovieHumanF1DigitRoots";

import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1RootSection } from "./humanF1RootSection";

/**
 * The root sections of a fanned limb's knuckled digits in the plane of the
 * limb's end, in the order they are merged: what each child of the end's
 * split publishes for a composed end and for an oblique child rail, once the
 * kernel offers them.
 *
 * @param which The limb.
 * @param placed The figure's families at a pose; absent, the reference pose.
 */
export function humanF1FanRoots(
  which: "arm" | "leg",
  placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble(),
): { name: string; root: IAutoMovieHumanF1.IRootSection }[] {
  const parent: IAutoMovieHumanConicLoft.IFamily =
    which === "arm" ? placed.body.hand : placed.body.leg;
  return AutoMovieHumanF1DigitRoots[which].slice(which === "arm" ? 1 : 0).map(
    ({
      digit: name,
    }): { name: string; root: IAutoMovieHumanF1.IRootSection } => ({
      name,
      root: humanF1RootSection(
        parent,
        placed.digits.find(
          (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
        )!.family,
        64,
      ),
    }),
  );
}
