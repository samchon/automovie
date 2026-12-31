import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import type { E } from "./E";
import type { Frame } from "./Frame";
import type { Pt } from "./Pt";

export function tiltedFrame(xyz: Pt, axis: "x" | "y" | "z", degrees: E): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, [{ axis, degrees }]);
}
