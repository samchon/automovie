import type {
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
} from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "../../material/AutoMovieGeometryMaterial";
import { writeSineCosine } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { ProceduralProjection } from "./ProceduralProjection";
import { exactProceduralProjection } from "./exactProceduralProjection";
import { proceduralPieceOffset } from "./proceduralPieceOffset";

const LEAST_NORMAL: number = powerOfTwo(-1022);

/** Prepare the UV0 to sheet-space mapping in metres for one piece. */
export function samplePoint(
  surface: IAutoMovieSampleProceduralSurface.IPieceSurface,
): (point: AutoMovieGeometryMaterial.IPiecePoint) =>
  [number, number, number] | ProceduralProjection {
  const piece: IAutoMovieProceduralSurface.IPiece = surface.piece;
  const {
    offset,
    scale,
    rotationDeg,
  }: IAutoMovieProceduralSurface.IPiece["transform"] = piece.transform;
  let cosine: number = 1;
  let sine: number = -rotationDeg;
  if (rotationDeg !== 0) {
    const pair: Float64Array = new Float64Array(2);
    writeSineCosine((-rotationDeg * Math.PI) / 180, pair, 0);
    sine = pair[0]!;
    cosine = pair[1]!;
  }
  const features: [number, number, number] | undefined =
    piece.sheet === "module"
      ? proceduralPieceOffset(surface.seed, piece.transform.id, 1)
      : undefined;
  const size: number = surface.scale;
  const shift: [number, number, number] | undefined =
    features === undefined
      ? undefined
      : [features[0] * size, features[1] * size, features[2] * size];
  // Keep the unscaled word fractions when metre conversion loses range.
  const exactShift: boolean =
    shift !== undefined &&
    shift.some((value: number, i: number): boolean =>
      overflowsBinary64(value) ||
      (features![i] !== 0 && Math.abs(value) < LEAST_NORMAL),
    );
  return (point: AutoMovieGeometryMaterial.IPiecePoint):
    [number, number, number] | ProceduralProjection => {
    const { u, v }: IAutoMovieSampleProceduralSurface.IPieceUv = point.uv;
    const rotatedU: number = rotationDeg === 0 ? u : cosine * u - sine * v;
    const rotatedV: number = rotationDeg === 0 ? v : sine * u + cosine * v;
    const uScale: number = scale.x * rotatedU;
    const vScale: number = scale.y * rotatedV;
    const turnsU: number = uScale + offset.x;
    const turnsV: number = vScale + offset.y;
    const x: number = turnsU * piece.tile.u;
    const y: number = turnsV * piece.tile.v;
    // A finite number of features can require an unrepresentable metre
    // coordinate. Retain the rotated UVs until after projection in that case.
    if (
      !exactShift &&
      !overflowsBinary64(x) &&
      !overflowsBinary64(y) &&
      (turnsU === 0 || Math.abs(x) >= LEAST_NORMAL) &&
      (turnsV === 0 || Math.abs(y) >= LEAST_NORMAL) &&
      (rotatedU === 0 || Math.abs(uScale) >= LEAST_NORMAL) &&
      (rotatedV === 0 || Math.abs(vScale) >= LEAST_NORMAL)
    ) {
      if (shift === undefined) return [x, y, point.offset];
      const a: number = x + shift[0];
      const b: number = y + shift[1];
      const c: number = point.offset + shift[2];
      if (!overflowsBinary64(a) && !overflowsBinary64(b) && !overflowsBinary64(c))
        return [a, b, c];
    }
    return exactProceduralProjection(
      [rotatedU, rotatedV, point.offset],
      size,
      piece,
      features,
    );
  };
}
