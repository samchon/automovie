import type {
  IAutoMoviePatternTextureSheet,
  IAutoMoviePatternTextureTransform,
  IAutoMoviePatternTextureTransforms,
  IAutoMoviePatternTexturing,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { IUvRow } from "./IUvRow";
import { SHEAR_EPSILON } from "./SHEAR_EPSILON";
import { sheetPoint } from "./sheetPoint";

export function patternTextureTransforms(
  props: IAutoMoviePatternTextureTransforms.IProps,
): IAutoMoviePatternTexturing {
  positive(props.tile.u, "pattern texture tile u");
  positive(props.tile.v, "pattern texture tile v");
  const sheet: IAutoMoviePatternTextureSheet = props.sheet;
  const transforms: IAutoMoviePatternTextureTransform[] = [];
  const sheared: string[] = [];
  for (const placement of props.result.placements) {
    const grain: number =
      placement.grainDeg * DEG2RAD;
    const turn: number =
      placement.rotationDeg * DEG2RAD - grain;
    const cosine: number = Math.cos(turn);
    const sine: number = Math.sin(turn);
    const width: number = placement.mirror
      ? -placement.size.u
      : placement.size.u;
    const height: number = placement.size.v;
    // The two rows of `diag(1/tile) · R(turn) · diag(width, height)`: the map
    // from the piece's own unit UV onto the sheet's.
    const first: IUvRow = {
      x: (cosine * width) / props.tile.u,
      y: (-sine * height) / props.tile.u,
    };
    const second: IUvRow = {
      x: (sine * width) / props.tile.v,
      y: (cosine * height) / props.tile.v,
    };
    const across: number = Math.hypot(first.x, first.y);
    const down: number = Math.hypot(second.x, second.y);
    if (
      Math.abs(first.x * second.x + first.y * second.y) >
      SHEAR_EPSILON * across * down
    ) {
      sheared.push(placement.id);
      continue;
    }
    // `diag(scale) · R(angle)` has second row `ry · (sin, cos)`, so
    // the angle is read off that row and `ry` is its length. That leaves the
    // first row as `rx · (cos, -sin)`, whose signed length along the same
    // direction is the pair's determinant over `ry`, which is where a flipped
    // piece shows up as a negative scale.
    const angle: number = Math.atan2(second.x, second.y);
    const base: IUvRow =
      sheet.kind === "module"
        ? { x: 0.5, y: 0.5 }
        : sheetPoint(placement.center, sheet.origin, grain, props.tile);
    transforms.push({
      id: placement.id,
      offset: {
        x: base.x - (first.x + first.y) / 2,
        y: base.y - (second.x + second.y) / 2,
      },
      scale: {
        x: (first.x * second.y - first.y * second.x) / down,
        y: down,
      },
      rotationDeg: -angle / DEG2RAD,
    });
  }
  return { transforms, sheared };
}
