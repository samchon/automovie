import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import type { Frame } from "./Frame";
import type { Pt } from "./Pt";

const AXES: Readonly<Record<"+x" | "-x" | "+y" | "-y" | "+z" | "-z", readonly [number, number, number]>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

export function facingFrame(
  xyz: Pt,
  out: keyof typeof AXES,
  along?: keyof typeof AXES,
): Frame {
  return AutoMovieArchetypeLocalFrame.facing(xyz, AXES[out], along === undefined ? undefined : AXES[along]);
}
