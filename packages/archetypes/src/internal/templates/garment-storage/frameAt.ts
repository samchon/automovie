import type { IAutoMovieModelDeclaration, IAutoMoviePartDeclaredFrame } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

import type { Point } from "./Point";
import type { Turn } from "./Turn";

/** A frame in the enclosing coordinates. */
export function frameAt(
  at: Point = [0, 0, 0],
  turn?: Turn,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string> {
  if (turn === undefined) return AutoMovieArchetypeLocalFrame.facing(at, [0, 0, 1], [1, 0, 0]) as IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
  if ("out" in turn) return AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along) as IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
  if ("turns" in turn) return AutoMovieArchetypeLocalFrame.turns(at, turn.turns) as IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
  return AutoMovieArchetypeLocalFrame.quaternion(at, turn.xyzw) as IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
}
