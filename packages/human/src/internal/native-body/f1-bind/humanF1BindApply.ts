import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { AutoMovieHumanF1Bind } from "../f1/AutoMovieHumanF1Bind";
import { applyHumanCapsuleBind } from "../capsule-bind/applyHumanCapsuleBind";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_BIND_NEUTRAL } from "./HUMAN_F1_BIND_NEUTRAL";

/**
 * Move a built F1 skin to target rotations at the bound joints by delegating
 * to the specimen-agnostic bilateral capsule-contest LBS builder
 * (`applyHumanCapsuleBind`) with F1's chain and neutral bind preset.
 */
export function humanF1BindApply(
  built: IAutoMovieHumanF1.IAssembly,
  target: (name: string) => AutoMovieMatrix3Tuple,
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "coordinates" | "owners"
  >,
  joints: readonly AutoMovieHumanF1Bind.IJoint[] = HUMAN_F1_BIND_NEUTRAL,
): {
  positions: Float64Array;
  moved: { name: string; moved: number; full: number; degrees: number }[];
} {
  return applyHumanCapsuleBind({
    frames: built.frames,
    chain: HUMAN_F1_PLACING_CHAIN,
    pointAt: (name: string): AutoMovieVector3Tuple =>
      humanF1PlacementPoint(name, built.frames),
    target,
    mesh,
    joints,
  });
}
