import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import { findHumanLevel } from "./findHumanLevel";
import { findHumanWaistLevel } from "./findHumanWaistLevel";
import { readHumanHip } from "./readHumanHip";

type Rows = IHumanSkinSketch["rows"];

/** What a tailor finds on the drawn trunk and thighs before their join, in millimetres. */
interface ILandmarks {
  /** The trunk and the left thigh, which the tapes of the hip go round. */
  readonly hips: readonly Rows[];

  /** Right thigh in its own left-facing coordinates. */
  readonly right: readonly Rows[];

  /** Height at which the buttocks stand out most. */
  readonly seat: number;

  /** The natural waist. */
  readonly waist: { readonly y: number; readonly girth: number };

  /** Girth halfway between the waist and the seat (ISO 8559-1 5.3.12). */
  readonly highHip: number;
}

/** Find the levels at which the survey takes the seat and the waist on a drawn body. */
export function readHumanSketchLandmarks(
  { trunk, leg, "leg.right": other }: Readonly<Record<string, IHumanSkinSketch>>,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  stated: Pick<IAutoMovieHumanBodyMeasures, "glutealFurrowHeight" | "underbustCircumference" | "waistCircumference" | "waistHeight">,
): ILandmarks {
  assert.ok(trunk && leg);
  const hips: readonly Rows[] = [trunk.rows, leg.rows];
  const right: readonly Rows[] = [(other ?? leg).rows];
  const seat: number = findHumanLevel(
    stated.glutealFurrowHeight, joints.spine![1], (height) => -Math.min(...sliceHumanSkin(height, hips, right).map(([, z]) => z)));
  const girthAt = (height: number): number => readHumanHip(height, [trunk.rows], [])[0];
  const { height: waist }: { readonly height: number } = findHumanWaistLevel(girthAt, (joints.hips![1] + joints.spine![1]) / 2, joints.chest![1], stated, 0);
  return { hips, right, seat, waist: { y: waist, girth: girthAt(waist) }, highHip: readHumanHip((seat + waist) / 2, hips, right)[0] };
}
