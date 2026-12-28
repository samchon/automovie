import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import { prepareHumanJawRedistribution } from "../skin-rig/prepareHumanJawRedistribution";
import type { IHumanFaceRegion } from "./IHumanFaceRegion";
import type { IHumanFaceSideStations } from "./IHumanFaceSideStations";
import type { IHumanFaceStations } from "./IHumanFaceStations";
import { centreHumanLip } from "./centreHumanLip";
import { sideHumanFaceStations } from "./sideHumanFaceStations";

/**
 * Divide the skin that the head moves between the skull and the mandible.
 *
 * The skin over the face stretches between the two bones, so its share of the jaw rises with the
 * angle about the ear's notch, beside which the jaw hangs: nothing at the base of the nose, all at the
 * lowest point of the chin. It fades again behind the chin, where the skin passes to the neck, and
 * towards the ear, which stands still. The lips part from this at the mouth: the upper one stays with
 * the skull and the lower one, down to the chin, goes with the mandible, and both come back to the
 * common share at the corners.
 *
 * Derived: the original fit to reference adult jaw skinning weights was within 0.11 root mean square.
 * The chin now follows its measured prominence before easing into that fit below it.
 *
 * @param region The skin of the head.
 * @param skin The skin with its palette and its rows, whose weights of the head and the jaw are
 *   rewritten.
 * @param stations The stations of the face.
 */
export function shareHumanJawSkin(
  region: IHumanFaceRegion,
  skin: {
    readonly positions: ArrayLike<number>;
    readonly palette: readonly string[];
    readonly boneIndices: number[];
    readonly weights: number[];
  },
  stations: IHumanFaceStations,
): void {
  const { positions, palette, boneIndices, weights }: typeof skin = skin;
  const stride: number = boneIndices.length / (positions.length / 3);
  const own: IHumanFaceSideStations = sideHumanFaceStations(stations, 1);
  const { tragion, subnasale, menton, sublabiale, pogonion }: IHumanFaceSideStations = own;
  /** Degrees below the horizontal ahead of the ear's notch, rising over the chin to the nape. */
  const below = (x: number, y: number): number => {
    const angle: number = AutoMovieGeometryMath.atan2(tragion[1] - y, x - tragion[0]) * 180 /
      Math.PI;
    return angle < -90 ? angle + 360 : angle;
  };
  const fade: (from: number, to: number, value: number) => number =
    AutoMovieGeometryUnitStepOperations.smoothstepBetween;
  const top: number = below(subnasale[0], subnasale[1]);
  const span: number = below(menton[0], menton[1]) - top;
  const reach: number = AutoMovieGeometryMath.hypot(
    menton[0] - tragion[0],
    menton[1] - tragion[1],
  );
  const redistribute: ReturnType<typeof prepareHumanJawRedistribution> = prepareHumanJawRedistribution(
    palette.indexOf("head"),
    palette.indexOf("jaw"),
    boneIndices,
    weights,
    stride,
  );
  region.vertices.forEach((v: number, row: number): void => {
    const [x, y, out]: [number, number, number] = [
      positions[3 * v]!, positions[3 * v + 1]!, Math.abs(positions[3 * v + 2]!),
    ];
    const turn: number = (below(x, y) - top) / span;
    const cheek: number = fade(0, 1, turn) * fade(NECK[1], NECK[0], turn) *
      fade(0, FRONT, AutoMovieGeometryMath.hypot(x - tragion[0], y - tragion[1]) / reach);
    const lower: boolean = region.lips[row]! < 0 || (region.lips[row] === 0 && y < sublabiale[1]);
    // Hold the front of the chin to the mandible through its prominence. Starting the release
    // at the fold below the lip lets the centre lag both sides as the jaw turns.
    const middle: number = x < tragion[0] ? 0 : centreHumanLip(out, own, LIP) *
      (lower ? fade(menton[1], pogonion[1], y) : region.lips[row]!);
    const share: number = cheek + middle * ((lower ? 1 : 0) - cheek);
    redistribute(v, share * region.head[row]!);
  });
}

/**
 * The lips take their own shares from this part of the way between the middle and the corner of the
 * mouth.
 *
 * Own: the jaw slides about 10 mm to a side and the share of the lower lip rises by about 0.65 from
 * the corner, 26 mm out. Over less than 10 mm the lip would be pressed to nothing and fold, and over
 * the 18 mm that this leaves it keeps about half of its length.
 */
const LIP: number = 0.3;

/**
 * The fade towards the ear ends at this share of the way from its notch to the chin.
 *
 * Derived with the shares.
 */
const FRONT: number = 0.9;

/**
 * The fade behind the chin begins and ends at these angles, over the one from the nose to the chin.
 *
 * Derived with the shares.
 */
const NECK: readonly [number, number] = [1.4, 2.4];
