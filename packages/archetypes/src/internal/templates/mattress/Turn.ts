import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

import type { Vec } from "./Vec";

/** A frame orientation authored as turns, as a facing pair or as a quaternion. */
export type Turn =
  | { readonly out: Vec; readonly along?: Vec }
  | { readonly turns: readonly AutoMovieArchetypeLocalFrame.Turn[] }
  | { readonly xyzw: readonly [number, number, number, number] };
