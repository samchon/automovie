import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1 } from "@automovie/interface";
import { AutoMovieHumanF1DigitRoots } from "../../digit/AutoMovieHumanF1DigitRoots";

import { assemble } from "./assemble";
import { rootSection } from "./rootSection";

export function fanRoots(
  which: "arm" | "leg",
  placed: IAutoMovieHumanF1.IAssembly = assemble(),
): { name: string; root: IAutoMovieHumanF1.IRootSection }[] {
  const parent: IAutoMovieHumanConicLoft.IFamily =
    which === "arm" ? placed.body.hand : placed.body.leg;
  return AutoMovieHumanF1DigitRoots[which].slice(which === "arm" ? 1 : 0).map(
    ({
      digit: name,
    }): { name: string; root: IAutoMovieHumanF1.IRootSection } => ({
      name,
      root: rootSection(
        parent,
        placed.digits.find(
          (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
        )!.family,
        64,
      ),
    }),
  );
}
