import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

import type { IRespondFilmColorProps } from "./IRespondFilmColorProps";
import { applyFilmLook } from "./applyFilmLook";
import { applyToneCurve } from "./applyToneCurve";
import { filmResponseMatrix } from "./filmResponseMatrix";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Evaluate the CPU reference of a film's camera response for one linear pixel:
 * exposure and white balance, tone curve, sRGB transfer, look table and ASC CDL
 * v1.2 grade.
 */
export function respondFilmColor(
  props: IRespondFilmColorProps,
): [number, number, number] {
  const m: number[] = filmResponseMatrix(props.optics);
  const [r, g, b]: readonly [number, number, number] = props.color;
  let c: [number, number, number] = [
    m[0]! * r + m[1]! * g + m[2]! * b,
    m[3]! * r + m[4]! * g + m[5]! * b,
    m[6]! * r + m[7]! * g + m[8]! * b,
  ];
  const look: IAutoMovieFilmLook | undefined = props.optics.look;
  if (look === undefined || look.input === "picture") {
    c = applyToneCurve(props.optics.toneMapping, c);
    c = [
      encode(AutoMovieGeometryMath.clampUnitInterval(c[0])),
      encode(AutoMovieGeometryMath.clampUnitInterval(c[1])),
      encode(AutoMovieGeometryMath.clampUnitInterval(c[2])),
    ];
  }
  if (look !== undefined) c = applyFilmLook(look, c);
  const grade: IAutoMovieFilmOptics.IGrade | undefined = props.optics.grade;
  if (grade === undefined) return c;
  const graded: number[] = c.map((value: number, k: number): number =>
    powBinary64(
      AutoMovieGeometryMath.clampUnitInterval(
        value * channel(grade.slope, k) + channel(grade.offset, k),
      ),
      channel(grade.power, k),
    ),
  );
  const luma: number =
    0.2126 * graded[0]! + 0.7152 * graded[1]! + 0.0722 * graded[2]!;
  return [
    luma + grade.saturation * (graded[0]! - luma),
    luma + grade.saturation * (graded[1]! - luma),
    luma + grade.saturation * (graded[2]! - luma),
  ];
}

/** The grade's value of `values` for channel `index`: red, green, then blue. */
function channel(
  values: IAutoMovieFilmOptics.IChannels,
  index: number,
): number {
  return index === 0 ? values.r : index === 1 ? values.g : values.b;
}

/** The sRGB transfer function of IEC 61966-2-1 for a value in [0, 1]. */
function encode(value: number): number {
  return value <= 0.0031308
    ? 12.92 * value
    : 1.055 * powBinary64(value, 1 / 2.4) - 0.055;
}
