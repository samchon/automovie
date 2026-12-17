import type { IAutoMovieMotionOperandSlot } from "./IAutoMovieMotionOperandSlot";
import type { IAutoMovieMotionOperandValue } from "./IAutoMovieMotionOperandValue";

/** A scalar argument resolved by its discriminant. */
export type IAutoMovieMotionOperand =
  | IAutoMovieMotionOperandValue
  | IAutoMovieMotionOperandSlot;
