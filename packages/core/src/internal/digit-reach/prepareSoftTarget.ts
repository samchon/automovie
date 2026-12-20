import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IDigitLink } from "./IDigitLink";

const add = AutoMovieGeometryVector3.add;
const length = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * /** Exponential soft IK in the radial coordinate: identity below L-s and L-s
 * exp(-(d-(L-s))/s) above it. For a hinge dividing the straight chain into
 * lengths a and b, the cosine rule gives L-d = k theta² + O(theta⁴), k =
 * ab/(2L) (pi/180)² in metres per degree squared. In that leading-order model
 * the inverse's radial rate at the band's start is 1/(2 sqrt(k s)) and falls
 * exponentially thereafter, giving s = 1/(4 k rate²), using the smallest hinge
 * curvature. This local model is not a global rate proof for the nonlinear,
 * range-constrained chain. The band is at most the chain's whole length; a
 * chain with no positive internal hinge has no full-extension fold to soften.
 * Link lengths are invariant under the pose; only the base's world place
 * follows it.
 */
export function prepareSoftTarget(
  bones: readonly IDigitLink[],
  tip: number,
  rate: number,
): (
  posed: IAutoMovieResolvedBones,
) => (target: IAutoMovieVector3) => IAutoMovieVector3 {
  return (posed: IAutoMovieResolvedBones) => {
    const points: IAutoMovieVector3[] = bones.map(
      ({ bone, index }: IDigitLink): IAutoMovieVector3 => {
        const frame: IAutoMovieResolvedBone | undefined = posed[index];
        if (frame === undefined)
          throw new Error(`A digit fit cannot resolve ${bone}`);
        return frame.worldPosition;
      },
    );
    const links: number[] = points
      .slice(1)
      .map((point: IAutoMovieVector3, i: number): number =>
        length(
          subtract(point, points[i]!),
        ),
      );
    links.push(tip);
    const reach: number = links.reduce(
      (sum: number, link: number): number => sum + link,
      0,
    );
    let left: number = 0;
    const curvatures: number[] = links
      .slice(0, -1)
      .map((link: number): number => {
        left += link;
        return ((left * (reach - left)) / (2 * reach)) * (Math.PI / 180) ** 2;
      })
      .filter((k: number): boolean => k > 0);
    if (curvatures.length === 0)
      return (target: IAutoMovieVector3): IAutoMovieVector3 => target;
    const width: number = Math.min(
      reach,
      1 / (4 * Math.min(...curvatures) * rate ** 2),
    );
    const origin: IAutoMovieVector3 = points[0]!;
    return (target: IAutoMovieVector3): IAutoMovieVector3 => {
      const delta: IAutoMovieVector3 = subtract(target, origin);
      const distance: number = length(delta);
      if (distance === 0 || distance <= reach - width) return target;
      const eased: number =
        reach - width * Math.exp(-(distance - (reach - width)) / width);
      return add(origin, scale(delta, eased / distance));
    };
  };
}
