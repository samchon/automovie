import type { IAutoMovieDeclaration } from "@automovie/interface";

// Salsa 72657530fc98 src/durability.rs:63–103. Registered constants alone have high durability.
export function durability(type: IAutoMovieDeclaration["type"]): number {
  switch (type) {
    case "program":
    case "performance":
    case "staging":
    case "scene":
    case "shot":
    case "sequence":
      return 0;
    case "dressing":
    case "environment":
    case "garment":
    case "human":
    case "model":
    case "rig":
    case "skin":
    case "supplied-model":
      return 1;
  }
}
