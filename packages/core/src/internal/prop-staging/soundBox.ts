import { IAutoMoviePropBox } from "@automovie/interface";

import { propBoxAxisIsSound } from "./propBoxAxisIsSound";

export function soundBox(box: IAutoMoviePropBox): boolean {
  return (
    propBoxAxisIsSound(box, "x") &&
    propBoxAxisIsSound(box, "y") &&
    propBoxAxisIsSound(box, "z")
  );
}
