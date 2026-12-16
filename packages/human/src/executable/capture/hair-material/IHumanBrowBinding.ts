import type { IHumanBrowPaint } from "../../../internal/brow-appearance/IHumanBrowPaint";
import type { IHumanBrowPiece } from "./IHumanBrowPiece";

/** Sparse triples of drawn region, local vertex and borrowed coverage index. */
export interface IHumanBrowBinding {
  readonly paint: IHumanBrowPaint;
  readonly slots: [IHumanBrowPiece, number, number][];
}
