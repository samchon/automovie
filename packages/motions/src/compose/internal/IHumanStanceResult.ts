import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/*
 * The stance's writers: each moving leg's primitive, the root's carry and
 * the neck's tuck as modifiers, and the feet's plants.
 */
export interface IHumanStanceResult {
  primitives: IAutoMovieMotionHumanPrimitive[];
  modifiers: IAutoMovieMotionHumanModifier[];
  contacts: IAutoMovieMotionHumanContactWindow[];
}
