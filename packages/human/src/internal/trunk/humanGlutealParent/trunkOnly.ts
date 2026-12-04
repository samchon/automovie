import type { IAutoMovieHumanGlutealParent, IAutoMovieResult, IAutoMovieViewPart } from "@automovie/interface";

import { prepare } from "./prepare";
import { trunkChord } from "./trunkChord";
import type { Field } from "./Field";

export function trunkOnly(
  part: IAutoMovieViewPart,
): IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> {
  const prepared: IAutoMovieResult<Field> = prepare(part);
  if (!prepared.success) return prepared;
  const field: Field = prepared.value;
  return {
    success: true,
    value: {
      parts: [part],
      sources: [field],
      chord(
        y: number,
        z: number,
      ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> {
        return trunkChord(field, y, z);
      },
    },
  };
}
