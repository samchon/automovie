import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Give callers a writable motion without lending the identity or a cached row. */
export function copyMotionArticulation(
  value: AutoMovieArchetypeFrame.IMotion,
): AutoMovieArchetypeFrame.IMotion {
  return {
    rotation: { ...value.rotation },
    translation: { ...value.translation },
  };
}
