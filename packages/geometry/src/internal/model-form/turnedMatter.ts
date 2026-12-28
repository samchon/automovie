import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";
import type { IHalfBall } from "./IHalfBall";
import type { IModelForm } from "./IModelForm";
import type { ITurnedSection } from "./ITurnedSection";

/**
 * The volume, centroid and principal moments of a section turned about local Y, exact for
 * the round solid whatever facets draw it.
 *
 * The integrals of a sector are those of its section times those of its angle. A stretch
 * along the axes scales each second moment by the stretches of its two axes.
 *
 * @reference Paul Guldin, "Centrobaryca" (1641): a turned area encloses itself times the way of its centroid
 */
export function turnedMatter(
  section: ITurnedSection,
  { middle, half, stretch, ends = [] }: {
    /** Unit direction of the middle of the sector, `y` toward `+Z`. */
    readonly middle: IAutoMovieVector2;

    /** Half of the angle that it covers, radians. */
    readonly half: number;

    /** Scale along each axis of the turned solid, 1 when absent. */
    readonly stretch?: IAutoMovieVector3;

    /** Half balls set on it, with the centre of each above the base and the way it points. */
    readonly ends?: readonly IHalfBall[];
  },
): Pick<IModelForm, "volume" | "centroid" | "unit" | "inertiaRotation"> {
  // A whole turn has no middle, which the rounded sine of pi would give it.
  const whole: boolean = half === Math.PI;
  const sine: number = whole ? 0 : sinBinary64(half);
  const lean: number = whole ? 0 : sine * cosBinary64(half);
  const { x: c, y: s } = middle;
  let volume: number = 2 * half * section.out;
  const out: number = 2 * sine * section.outOut;
  const along: number = section.outOutOut * (half + lean);
  const aside: number = section.outOutOut * (half - lean);
  const slant: number = 2 * sine * section.outOutUp;
  let [x, y, z] = [c * out, 2 * half * section.outUp, s * out];
  let [xx, yy, zz] = [c * c * along + s * s * aside, 2 * half * section.outUpUp, s * s * along + c * c * aside];
  let [xy, xz, yz] = [c * slant, c * s * (along - aside), s * slant];
  for (const { at, toward, radius } of ends) {
    const own: number = 2 / 3 * Math.PI * radius * radius * radius;
    const spread: number = radius * radius / 5;
    const reach: number = 3 * radius / 8;
    volume += own;
    x += own * (at.x + reach * toward.x);
    y += own * (at.y + reach * toward.y);
    z += own * (at.z + reach * toward.z);
    xx += own * (spread + at.x * (at.x + 2 * reach * toward.x));
    yy += own * (spread + at.y * (at.y + 2 * reach * toward.y));
    zz += own * (spread + at.z * (at.z + 2 * reach * toward.z));
    xy += own * (at.x * at.y + reach * (at.x * toward.y + at.y * toward.x));
    xz += own * (at.x * at.z + reach * (at.x * toward.z + at.z * toward.x));
    yz += own * (at.y * at.z + reach * (at.y * toward.z + at.z * toward.y));
  }
  const { x: u, y: v, z: w }: IAutoMovieVector3 = stretch ?? { x: 1, y: 1, z: 1 };
  const centre: IAutoMovieVector3 = {
    x: u * x / volume, y: v * y / volume, z: w * z / volume,
  };
  const a: number = u * u * xx / volume - centre.x * centre.x;
  const b: number = v * v * yy / volume - centre.y * centre.y;
  const d: number = w * w * zz / volume - centre.z * centre.z;
  const ab: number = centre.x * centre.y - u * v * xy / volume;
  const ad: number = centre.x * centre.z - u * w * xz / volume;
  const bd: number = centre.y * centre.z - v * w * yz / volume;
  const { moments, rotation }: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes([
    [b + d, ab, ad],
    [ab, a + d, bd],
    [ad, bd, a + b],
  ]);
  return {
    volume: u * v * w * volume,
    centroid: { ...centre, y: centre.y + v * section.base },
    unit: moments,
    inertiaRotation: rotation,
  };
}
