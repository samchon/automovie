import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { roundSegments } from "../model-form/roundSegments";
import type { IFinishRuler } from "./IFinishRuler";
import type { ISectionLoop } from "./ISectionLoop";
import { SECTION_AXES } from "./SECTION_AXES";
import { loopsMesh } from "./loopsMesh";
import { roundedRing } from "./roundedRing";

/** The box of a cell with worked edges. */
export function finishBlock(
  { axis = "y", edge, cut, corner }: IAutoMovieModelDrawingFinish.IBlock,
  { half, unit }: IFinishRuler,
): IAutoMovieMesh {
  const worked: number = edge * unit;
  if (cut && corner === undefined)
    return modelDrawingMesh({ type: "bevel", width: 2 * half.x, height: 2 * half.y, depth: 2 * half.z, inset: worked });
  if (worked <= 0 || worked > Math.min(half.x, half.y, half.z) * (1 + 1e-9))
    throw new RangeError("The edge of a block must be positive and at most half its shortest side.");
  const [first, second] = SECTION_AXES[axis];
  const radius: number = (corner ?? edge) * unit;
  const steps: number = cut ? 1 : roundSegments(worked, 90);
  const turns: number = radius > 0 ? roundSegments(radius, 90) : 0;
  const lower: ISectionLoop.IRow[] = Array.from({ length: steps + 1 }, (
    _,
    k,
  ) => {
    const angle: number = (k / steps) * (Math.PI / 2);
    const inset: number = worked * (1 - sinBinary64(angle));
    return {
      at: worked * (1 - cosBinary64(angle)) - half[axis],
      // The corners shrink with the outline until they are sharp.
      ring: roundedRing([half[first] - inset, half[second] - inset], Math.max(0, radius - inset), turns),
    };
  });
  return loopsMesh(
    axis,
    {
      rows: [
        ...lower,
        ...lower.map(({ at, ring }) => ({ at: -at, ring })).reverse(),
      ],
    },
    [],
  );
}
