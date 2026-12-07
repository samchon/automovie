import type {
  AutoMovieAffordanceKind,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

/**
 * The articulation kinds each mechanism moves: a hinge's leaf, a knob's turn
 * (a crank and a wheel turn alike), a slider's travel, a button's press (a
 * trigger's pull and a pedal's press alike).
 */
export const KINDS: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanOperate.IMechanism["kind"], "insert">,
    readonly AutoMovieAffordanceKind[]
  >
> = {
  hinge: ["hinge"],
  knob: ["knob", "crank", "wheel"],
  slider: ["slider"],
  button: ["button", "trigger", "pedal"],
};
