import { compileDelayedStroke } from "../motion-compiler/composition/compileDelayedStroke";

/** The cue's stroke enters under its own gesture, then plays after the stagger over the entered support. */
export const placeGroupReactionStroke: ReturnType<typeof compileDelayedStroke> = compileDelayedStroke();
