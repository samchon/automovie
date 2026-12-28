import type {
  IAutoMovieModelSolve,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64, writeSineCosine } from "../binary64/binary64Operations";
import { measure } from "../curve/engineCurveLengthQuadrature64/measure";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";

/** Length once round a closed outline of corners and arcs, along the true curves. */
export function outlineLength(
  outline: readonly (IAutoMovieVector2 | IAutoMovieModelSolve.IArc)[],
): number {
  const runs: IRun[] = outline.map((entry): IRun =>
    "center" in entry ? arcRun(entry) : { start: entry, end: entry, length: 0 },
  );
  let total: number = 0;
  runs.forEach(({ end, length }: IRun, index: number): void => {
    const { start }: IRun = runs[(index + 1) % runs.length]!;
    total += length + hypotBinary64(start.x - end.x, start.y - end.y);
  });
  return total;
}

/** One entry of an outline with the places at which it begins and ends. */
interface IRun {
  readonly start: IAutoMovieVector2;
  readonly end: IAutoMovieVector2;
  readonly length: number;
}

function arcRun({ center, radii, from, to }: IAutoMovieModelSolve.IArc): IRun {
  if (radii.x < 0 || radii.y < 0)
    throw new RangeError("An arc of an outline has no negative semi-axis");
  const turn: number = Math.abs(to - from);
  if (turn > 360)
    throw new RangeError("An arc of an outline turns at most once round");
  const direction: Float64Array = new Float64Array(2);
  const at = (angle: number): IAutoMovieVector2 => {
    writeSineCosine(angle * RADIAN, direction, 0);
    return {
      x: center.x + radii.x * direction[1]!,
      y: center.y + radii.y * direction[0]!,
    };
  };
  const start: IAutoMovieVector2 = at(from);
  const major: number = Math.max(radii.x, radii.y);
  if (major === 0 || turn === 0) return { start, end: start, length: 0 };
  if (turn === 360) {
    const ratio: number = Math.min(radii.x, radii.y) / major;
    // Cephes takes the parameter m, not the modulus.
    return {
      start,
      end: start,
      length: 4 * major * secondKind(1 - ratio * ratio),
    };
  }
  if (radii.x === radii.y)
    return { start, end: at(to), length: major * (turn * RADIAN) };
  // The quadrature keeps whatever unit it is given, here metres.
  const { lengthMm: length } = measure(
    [
      {
        domain: {
          start: Math.min(from, to) * RADIAN,
          end: Math.max(from, to) * RADIAN,
        },
        derivative: (t: number) => {
          writeSineCosine(t, direction, 0);
          return [-radii.x * direction[0]!, radii.y * direction[1]!, 0];
        },
      },
    ],
    major * ARC_ACCURACY,
    false,
  );
  return { start, end: at(to), length };
}

const RADIAN: number = Math.PI / 180;

/** Error of an arc's length as a share of its greater semi-axis, far below what a search resolves. */
const ARC_ACCURACY: number = 1e-12;
