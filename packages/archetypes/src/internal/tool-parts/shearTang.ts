import type { IObjectPart } from "../object-parts/IObjectPart";

/** A flat shank from the pivot to the handle, with thickness along the pivot axis. */
export function shearTang(
  [x, y, z]: IObjectPart.Point,
  width: IObjectPart.Measure,
  thickness: IObjectPart.Measure,
  matter: IObjectPart.Matter,
): IObjectPart.IPiece {
  return {
    matter,
    shape: {
      type: "strut",
      from: { part: null, offset: { y } },
      to: { part: null, offset: { x, y, z } },
      section: { width: thickness, depth: width, across: { x: 0, y: 1, z: 0 } },
    },
  };
}
