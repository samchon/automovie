import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { readHumanHip } from "../../profile-loft/limb/readHumanHip";
import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";

type Rows = IHumanSkinSketch["rows"];

/** What a tailor finds on the drawn trunk and thighs before their join, in millimetres. */
interface ILandmarks {
  /** The trunk and the left thigh, which the tapes of the hip go round. */
  readonly hips: readonly Rows[];

  /** Height at which the buttocks stand out most. */
  readonly seat: number;

  /** Height at which the chest stands out most. */
  readonly bust: number;

  /** The narrowest level between the hips and the bust. */
  readonly waist: { readonly y: number; readonly girth: number };

  /** Girth halfway between the waist and the seat (ISO 8559-1 5.3.12). */
  readonly highHip: number;
}

/** Find the levels at which the survey takes the seat, the bust and the waist on a drawn body. */
export function readHumanSketchLandmarks(
  { trunk, leg }: Readonly<Record<string, IHumanSkinSketch>>,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  { glutealFurrowHeight }: Pick<IAutoMovieHumanBodyMeasures, "glutealFurrowHeight">,
): ILandmarks {
  assert.ok(trunk && leg);
  const hips: readonly Rows[] = [trunk.rows, leg.rows];
  const seat: number = levels(glutealFurrowHeight, joints.spine![1])
    .map((y) => ({ y, back: Math.min(...sliceHumanSkin(y, hips).map(([, z]) => z)) }))
    .reduce((a, b) => a.back <= b.back ? a : b).y;
  const bust: number = levels(joints.spine![1], joints.leftUpperArm![1])
    .map((y) => ({ y, front: Math.max(...sliceHumanSkin(y, [trunk.rows]).map(([, z]) => z)) }))
    .reduce((a, b) => a.front >= b.front ? a : b).y;
  const waist: ILandmarks["waist"] = levels((joints.hips![1] + joints.spine![1]) / 2, bust)
    .map((y) => ({ y, girth: readHumanHip(y, [trunk.rows])[0] }))
    .reduce((a, b) => a.girth <= b.girth ? a : b);
  return { hips, seat, bust, waist, highHip: readHumanHip((seat + waist.y) / 2, hips)[0] };
}

function levels(a: number, b: number): number[] {
  return Array.from({ length: 49 }, (_, i) => a + i * (b - a) / 48);
}
