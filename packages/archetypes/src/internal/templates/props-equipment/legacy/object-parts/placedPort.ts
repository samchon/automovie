import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import type { IObjectPart } from "./IObjectPart";

/** The port at a stated place, which takes a part from either side. */
export function placedPort(placed: IObjectPart.IPlaced): IAutoMoviePartPort {
  const xyz = placed.at ?? [0, 0, 0];
  const frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string> =
    placed.facing !== undefined
      ? AutoMovieArchetypeLocalFrame.facing(xyz, placed.facing.out, placed.facing.along)
      : placed.turns !== undefined
        ? AutoMovieArchetypeLocalFrame.turns(xyz, placed.turns)
        : { xyz, xyzw: placed.turn ?? [0, 0, 0, 1] };
  return AutoMovieArchetypeLocalFrame.port(frame, "both");
}
