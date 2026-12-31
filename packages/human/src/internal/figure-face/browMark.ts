import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFaceColumn } from "./IFaceColumn";
import type { IFaceFrame } from "./IFaceFrame";
import type { IFaceMark } from "./IFaceMark";
import { bandMesh } from "./bandMesh";
import { follow } from "./follow";
import { strokeColumns } from "./strokeColumns";

/**
 * Draw one brow as a bowed stroke over the eye, whose ends rise and sink by themselves.
 *
 * A raise lifts an end by one width of the stroke. A greater one would shorten the stroke at the
 * tapered forehead. All lengths are shares of the drawn head.
 *
 * Own: those shares are a convention of the drawing that was measured on nobody.
 */
export function browMark(
  { size, eyes }: IFaceFrame,
  side: "left" | "right",
): IFaceMark {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const named: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const eye: IAutoMovieVector3 = eyes[side];
  const half: number = HALF * size.y;
  const brow = (inner: number, outer: number): readonly IFaceColumn[] => {
    const points = Array.from({ length: POINTS }, (_, i): readonly [number, number] => {
      const u: number = i / (POINTS - 1);
      return [
        out * size.x * (LENGTH * (u - 0.5)),
        size.y * (inner * (1 - u) + outer * u + BOW * AutoMovieGeometryMath.sin(Math.PI * u)),
      ];
    });
    return strokeColumns(side === "left" ? points : points.reverse(), points.map(() => half));
  };
  const raised = brow(2 * HALF, 0);
  return {
    id: `face.brow.${side}`,
    site: { x: eye.x + out * size.x * ASIDE, y: eye.y + size.y * OVER, z: eye.z },
    material: "ink",
    mesh: bandMesh(brow(0, 0), HEIGHT * size.z, DEPTH * size.z, [
      { name: "brow.inner", columns: raised, factors: [follow("browInnerUp")] },
      // One side raised alone adds nothing to a brow that both sides raise already.
      { name: "brow.innerAlone", columns: raised, factors: [follow(`browInnerUp${named}`), follow("browInnerUp", 0, 1)] },
      { name: "brow.outer", columns: brow(0, 2 * HALF), factors: [follow(`browOuterUp${named}`)] },
      { name: "brow.down", columns: brow(-FROWN.inner, FROWN.outer), factors: [follow(`browDown${named}`)] },
    ]),
  };
}

/** Points along the stroke. */
const POINTS: number = 5;

/** Half the width of the stroke. */
const HALF: number = 0.018;

/** Length from the inner to the outer end. */
const LENGTH: number = 0.285;

/** How much farther out than the eye the middle of the brow stands. */
const ASIDE: number = 0.0025;

/** How far above the eye the ends of the brow rest. */
const OVER: number = 0.145;

/** Rise of the middle over the ends. */
const BOW: number = 0.018;

/** How far a frown draws the inner end down and lifts the outer one. */
const FROWN = { inner: 0.12, outer: 0.025 } as const;

/** Height over the head, in front of the eye that a frown reaches. */
const HEIGHT: number = 0.045;

/** Thickness of the mark. */
const DEPTH: number = 0.02;
