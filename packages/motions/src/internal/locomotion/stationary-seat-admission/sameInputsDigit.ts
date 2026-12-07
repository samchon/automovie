import type { IAutoMovieHumanDigitGoal } from "@automovie/interface";

import { sameInputsVector as vector } from "./sameInputsVector";
import { sameInputsOptional as optional } from "./sameInputsOptional";

export function sameInputsDigit(p: IAutoMovieHumanDigitGoal, q: IAutoMovieHumanDigitGoal): boolean {
  return (
    vector(p.point, q.point) &&
    optional(p.normal, q.normal, vector) &&
    p.surface === q.surface &&
    p.slide === q.slide &&
    p.on === q.on &&
    p.contact === q.contact
  );
}
