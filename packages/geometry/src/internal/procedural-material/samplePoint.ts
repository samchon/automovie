import type {
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
} from "@automovie/interface";

import { proceduralPieceOffset } from "./proceduralPieceOffset";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/*
 * The sample point in the surface's sampling space, metres.
 */
export function samplePoint(
  props: IAutoMovieSampleProceduralSurface.IProps,
): [number, number, number] {
  if (props.type === "object")
    return [props.point.x, props.point.y, props.point.z];
  const piece: IAutoMovieProceduralSurface.IPiece = props.surface.piece;
  const {
    offset,
    scale,
    rotationDeg,
  }: IAutoMovieProceduralSurface.IPiece["transform"] = piece.transform;
  const angle: number = (-rotationDeg * Math.PI) / 180;
  const cosine: number = cosBinary64(angle);
  const sine: number = sinBinary64(angle);
  const u: number = props.uv.u;
  const v: number = props.uv.v;
  const sheet: [number, number, number] = [
    (scale.x * (cosine * u - sine * v) + offset.x) * piece.tile.u,
    (scale.y * (sine * u + cosine * v) + offset.y) * piece.tile.v,
    props.offset,
  ];
  if (piece.sheet === "face") return sheet;
  const shift: [number, number, number] = proceduralPieceOffset(
    props.surface.seed,
    piece.transform.id,
    props.surface.scale,
  );
  return [sheet[0] + shift[0], sheet[1] + shift[1], sheet[2] + shift[2]];
}
