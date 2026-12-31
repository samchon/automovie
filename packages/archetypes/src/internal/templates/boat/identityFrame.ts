import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import type { Frame } from "./Frame";
import type { Pt } from "./Pt";

export function identityFrame(xyz: Pt = [0, 0, 0]): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, []);
}
