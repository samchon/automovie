import type { IAutoMovieSolidJoin } from "@automovie/interface";

import { solidJoinCreate } from "./solidJoinCreate";

export function solidDiffCreate(
  input: IAutoMovieSolidJoin.IInput,
): IAutoMovieSolidJoin.IResult {
  return solidJoinCreate(input, "inside");
}
