import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * Take the across-back shoulder width on a finished skin using exactly three planar
 * cuts: median back-neck profile (`cervicaleHeight`), lateral shoulder profile at
 * `biacromialBreadth / 2`, and the oblique plane from cervicale to both shoulder points
 * (ISO 8559-1 5.4.3).
 */
export function readHumanShoulderWidth(input: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly stated: Pick<IAutoMovieHumanBodyMeasures, "biacromialBreadth" | "cervicaleForward" | "cervicaleHeight">;
  readonly cut?: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
  readonly neckBack?: IAutoMovieVector3;
}): number {
  const { indices, stated } = input;
  const cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[] = input.cut ?? (() => {
    const positions: Float64Array = new Float64Array(input.positions.length);
    for (let i: number = 0; i < positions.length; i += 3) {
      positions[i] = -1000 * input.positions[i + 2]!;
      positions[i + 1] = 1000 * input.positions[i + 1]!;
      positions[i + 2] = 1000 * input.positions[i]!;
    }
    return prepareHumanSkinContours({ positions, indices });
  })();
  const mix = (a: IAutoMovieVector3, b: IAutoMovieVector3, share: number): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.add(a, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(b, a), share));
  const neckBack: IAutoMovieVector3 = input.neckBack ?? (() => {
    const hips: AutoMovieVector3Tuple = input.joints.hips!;
    const median: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] =
      cut({ x: 0, y: hips[1], z: 0 }, LEFT).flatMap(({ points, chords }) => chords.map(([a, b]) => [points[a]!, points[b]!] as const));
    const crossed: IAutoMovieVector3[] = median
      .filter(([a, b]) => (a.y < stated.cervicaleHeight) !== (b.y < stated.cervicaleHeight))
      .map(([a, b]) => mix(a, b, (stated.cervicaleHeight - a.y) / (b.y - a.y)));
    return crossed.reduce((far, one) => (-one.z > -far.z ? one : far));
  })();
  const side: number = stated.biacromialBreadth / 2;
  const forward: number = humanAcromionForward(stated);
  const over: number = Math.max(...cut({ x: side, y: neckBack.y, z: forward }, LEFT).flatMap(({ points, chords }) => chords
    .map(([a, b]) => [points[a]!, points[b]!] as const).filter(([a, b]) => (a.z < forward) !== (b.z < forward))
    .map(([a, b]) => mix(a, b, (forward - a.z) / (b.z - a.z)).y)));
  const down: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract({ x: 0, y: over, z: forward }, neckBack);
  const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(down);
  const reach: number = AutoMovieGeometryVector3.length(down);
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(front, LEFT);
  const skin: IAutoMovieVector3[] = cut(neckBack, up).flatMap(({ points }) => points)
    .filter((point) => {
      const along: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, neckBack), front);
      return Math.abs(point.x) < side && along >= 0 && along < reach;
    });
  const points: IAutoMovieVector3[] = [neckBack, { x: side, y: over, z: forward }, { x: -side, y: over, z: forward }, ...skin];
  const seen: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(
    [{ points, chords: [], faces: [] }], neckBack, { left: LEFT, front, up });
  // The hull closes along the straight line between the shoulder points.
  return seen!.girth - 2 * side;
}
