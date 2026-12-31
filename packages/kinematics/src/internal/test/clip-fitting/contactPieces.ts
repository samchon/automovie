import type { IAutoMovieTrack } from "@automovie/interface";

import type { IClipLink } from "../../clip-fitting/IClipLink";
import type { IContactPiece } from "../../clip-fitting/IContactPiece";
import { listTouchLinks } from "../../clip-fitting/listTouchLinks";
import { prepareTouchMotion } from "../../clip-fitting/prepareTouchMotion";

/** A translated point observed in the world frame. */
export function contactPieces(
  times: number[],
  values: number[],
  interpolation: IAutoMovieTrack["interpolation"],
): Iterable<IContactPiece> {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const at = { position: zero, rotation };
  const touch = { point: { link: 0, at }, support: { link: -1, at } };
  const link: IClipLink = {
    id: "root", parent: -1, used: true, compare: rotation, rotation: null, scale: null,
    rest: { translation: zero, rotation, scale: { x: 1, y: 1, z: 1 } },
    translation: { channel: { kind: "node", node: "root", path: "translation" }, times, values, interpolation },
  };
  return prepareTouchMotion(listTouchLinks([link], touch), touch, times.at(-1)!);
}
