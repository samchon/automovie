import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * Only local construction, static placed models and room furnishings have all
 * their occurrence-dependent fields accounted for by bindChildLayout.
 */
export function canShareChildLayout(input: IEnvironmentInput, state: IEnvironmentState): boolean {
  if (input.source.couplings?.length ||
    input.source.lightSets?.length || state.props.length || state.grounds.length ||
    state.sweeps.leaves.length || state.mechanism.joints.length || state.mechanism.laws.length ||
    state.mechanism.slides.length || state.mechanism.ways.length) return false;
  return input.source.entries.every(({ content }) => {
    if (content.type === "object")
      return !content.space && !content.grounds?.length && !content.ways?.length;
    if (content.type === "building")
      return !content.stairs?.length && !content.roofs?.length && content.levels.every((level) =>
        !level.openings?.some(({ fill }) => fill.type !== "void"));
    // Registered kinds can depend on the occurrence too.
    return content.type === "mass" || content.type === "furnishing";
  });
}
