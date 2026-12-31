import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IOutside } from "../outside-influence/IOutside";
import type { IMassAsked } from "./IMassAsked";
import type { IMassGroup } from "./IMassGroup";

/** Groups that share a mass, with what they were found from. */
export interface IMassFound {
  readonly plan?: { readonly timed: ITimed; readonly led: readonly IMovement.ILed[] };
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly outside: IOutside;
  readonly asked: readonly IMassAsked[];
  readonly groups: readonly IMassGroup[];
  readonly holds: readonly IMassGroup.IHold[];
}
