import type { IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import type { StorageDirection } from "./StorageDirection";
import type { StoragePoint } from "./StoragePoint";

const WAYS: Readonly<Record<StorageDirection, readonly [number, number, number]>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

export function storageFacing(
  xyz: StoragePoint,
  out: StorageDirection,
  along: StorageDirection = out === "+x" || out === "-x" ? "+z" : "+x",
): IAutoMoviePartPort["frame"] {
  return AutoMovieArchetypeLocalFrame.facing(xyz, WAYS[out], WAYS[along]);
}
