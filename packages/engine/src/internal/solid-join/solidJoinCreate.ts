import type {
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
} from "@automovie/interface";

import { solidJoinClampCreate } from "./solidJoinClampCreate";
import { solidJoinCompose } from "./solidJoinCompose";

export function solidJoinCreate(
  input: IAutoMovieSolidJoin.IInput,
  keep: IAutoMovieSolidRail.Keep,
  projectLeanAtRail: boolean = false,
): IAutoMovieSolidJoin.IResult {
  return input.clamp === true
    ? solidJoinClampCreate(input, (clamped) =>
        solidJoinCompose(clamped, keep, projectLeanAtRail),
      )
    : solidJoinCompose(input, keep, projectLeanAtRail);
}
