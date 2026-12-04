import "../../../generation/AutoMovieHumanF1Placing";

import type { ISites } from "./ISites";
import type { IInput } from "./IInput";
import { carry } from "./carry";
import { REFERENCE } from "./REFERENCE";

export function resolve(person: IInput): ISites {
  return carry(REFERENCE, person);
}
