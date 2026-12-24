import type { IAutoMovieDeclaration } from "@automovie/interface";

export function declarationType(type: unknown): type is IAutoMovieDeclaration["type"] {
  switch (type) {
    case "model":
    case "supplied-model":
    case "human":
    case "skin":
    case "garment":
    case "dressing":
    case "environment":
    case "program":
    case "performance":
    case "rig":
    case "staging":
    case "scene":
    case "shot":
    case "sequence":
      return true;
    default:
      return false;
  }
}
