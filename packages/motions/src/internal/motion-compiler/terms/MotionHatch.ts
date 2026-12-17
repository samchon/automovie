import type { IMotionHatching } from "./IMotionHatching";
import type { IMotionTerm } from "./IMotionTerm";

/**
 * State one operation as terms, after TrajOpt's `TermInfo::hatch`.
 *
 * The terms name the instants, entities and bones the operand names and no
 * others. A hatch computes no geometry and refuses nothing.
 */
export type MotionHatch<Operand, Instant extends string = string> = (
  operand: Operand,
  hatching: IMotionHatching<Instant>,
) => readonly IMotionTerm<Instant>[];
