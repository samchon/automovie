import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import { packClosedSketchSolid } from "./packClosedSketchSolid";

/**
 * Pack a contiguous row slice `[rStart..rEnd]` of a loft sketch into an `IPackedSketchSolid`
 * for sub-millisecond local smooth-union collar projection at body joins (neck, shoulder, hip/groin).
 */
export function packSketchRowSlab(
  sketch: IHumanSkinSketch,
  rStartRaw: number,
  rEndRaw: number,
  mirrorX: boolean,
  owner: number,
): IPackedSketchSolid {
  const totalR: number = sketch.rows.length;
  const r0: number = Math.max(0, Math.min(totalR - 2, Math.floor(rStartRaw)));
  const r1: number = Math.max(r0 + 1, Math.min(totalR - 1, Math.ceil(rEndRaw)));
  const subRows = sketch.rows.slice(r0, r1 + 1);
  const subPlaces = sketch.places ? sketch.places.slice(r0, r1 + 1) : undefined;
  const subSketch: IHumanSkinSketch = {
    rows: subRows,
    detail: sketch.detail,
    half: sketch.half,
    places: subPlaces,
    start: r0 === 0 ? sketch.start : undefined,
    end: r1 === totalR - 1 ? sketch.end : undefined,
  };
  const capStart: boolean = r0 === 0 && sketch.start !== undefined;
  const capEnd: boolean = r1 === totalR - 1 && sketch.end !== undefined;
  return { ...packClosedSketchSolid(subSketch, mirrorX, owner, capStart, capEnd), sketch };
}
