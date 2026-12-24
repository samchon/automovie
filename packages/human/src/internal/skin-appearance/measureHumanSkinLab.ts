import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * CIELAB colour of a linear sRGB reflectance whose white is one in every channel.
 *
 * The rows are those of IEC 61966-2-1 from linear sRGB to XYZ, each over its own sum, the
 * white. The curve is that of CIE 15.
 *
 * @returns Lightness, red over green and yellow over blue.
 */
export function measureHumanSkinLab(
  rgb: readonly [number, number, number],
): [number, number, number] {
  const [x, y, z]: number[] = WHITE.map(
    ([r, g, b]: readonly [number, number, number]): number => {
      const share: number = r * rgb[0] + g * rgb[1] + b * rgb[2];
      return share > KNEE
        ? AutoMovieGeometryMath.pow(share, 1 / 3)
        : (841 / 108) * share + 4 / 29;
    },
  );
  return [116 * y! - 16, 500 * (x! - y!), 200 * (y! - z!)];
}

const WHITE: readonly (readonly [number, number, number])[] = [
  [0.4124 / 0.9505, 0.3576 / 0.9505, 0.1805 / 0.9505],
  [0.2126, 0.7152, 0.0722],
  [0.0193 / 1.089, 0.1192 / 1.089, 0.9505 / 1.089],
];

/** Share of white under which the curve is a line. */
const KNEE: number = 216 / 24389;
