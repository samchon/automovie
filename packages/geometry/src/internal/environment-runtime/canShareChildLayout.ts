import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * Only local construction, static placed models and room furnishings have all
 * their occurrence-dependent fields accounted for by bindChildLayout.
 */
export function canShareChildLayout(input: IEnvironmentInput, state: IEnvironmentState): boolean {
  if (input.source.couplings?.length ||
    input.source.lightSets?.length || state.props.length || state.grounds.length ||
    state.sweeps.leaves.length) return false;
  return input.source.entries.every(({ content }) => {
    switch (content.type) {
      case "mass":
      case "furnishing":
        return true;
      case "object":
        return !content.space && !content.grounds?.length && !content.ways?.length;
      case "building":
        return !content.stairs?.length && !content.roofs?.length && content.levels.every((level) =>
          !level.openings?.some(({ fill }) => fill.type !== "void"));
      case "carrier":
      case "enclosed":
      case "light":
      case "passage":
      case "terrain":
        return false;
    }
  });
}
