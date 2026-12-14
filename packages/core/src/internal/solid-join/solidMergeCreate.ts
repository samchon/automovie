import type { IAutoMovieSolidJoin } from "@automovie/interface";

import { solidJoinCreate } from "./solidJoinCreate";

export function solidMergeCreate(
  input: IAutoMovieSolidJoin.IInput,
): IAutoMovieSolidJoin.IResult {
  return solidJoinCreate(input, "outside");
}
