import type { IAutoMovieMotionOperandValue } from "./IAutoMovieMotionOperandValue";
import type { IAutoMovieMotionOperandSlot } from "./IAutoMovieMotionOperandSlot";

/** A scalar argument resolved by its discriminant. */
export type IAutoMovieMotionOperand =
  | IAutoMovieMotionOperandValue
  | IAutoMovieMotionOperandSlot;
