import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

const TRIG: Float64Array = new Float64Array(2);

/** Turn a digit direction toward the palm in their plane by degrees. */
export function turnHumanDigitTowardPalm(
  direction: AutoMovieVector3Tuple,
  palmar: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieVector3Tuple {
  const dx: number = direction[0];
  const dy: number = direction[1];
  const dz: number = direction[2];
  const px: number = palmar[0];
  const py: number = palmar[1];
  const pz: number = palmar[2];
  const dot: number = px * dx + py * dy + pz * dz;
  let nx: number = px - dx * dot;
  let ny: number = py - dy * dot;
  let nz: number = pz - dz * dot;
  const normalLen: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (normalLen > 0) {
    nx /= normalLen;
    ny /= normalLen;
    nz /= normalLen;
  } else {
    nx = 0;
    ny = 0;
    nz = 0;
  }
  AutoMovieGeometryBinary64Operations.writeSineCosine((degrees * Math.PI) / 180, TRIG, 0);
  const sin: number = TRIG[0]!;
  const cos: number = TRIG[1]!;
  const rx: number = dx * cos + nx * sin;
  const ry: number = dy * cos + ny * sin;
  const rz: number = dz * cos + nz * sin;
  const resultLen: number = Math.sqrt(rx * rx + ry * ry + rz * rz);
  return resultLen > 0 ? [rx / resultLen, ry / resultLen, rz / resultLen] : [0, 0, 0];
}
