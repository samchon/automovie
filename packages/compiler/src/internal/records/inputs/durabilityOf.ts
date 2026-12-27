/**
 * Salsa durability tier of a declaration kind:
 * - `2` (high): static asset declarations (models, rigs, figures, garments, dressings)
 * - `1` (medium): environments
 * - `0` (low): volatile declarations (stagings, films, sequences, shots, other kinds)
 *
 * @reference [Salsa](https://github.com/salsa-rs/salsa): durability tiers for O(1)
 *   validation of unchanged asset subgraphs.
 */
export function durabilityOf(type: string): 0 | 1 | 2 {
  switch (type) {
    case "model":
    case "supplied-model":
    case "part-model":
    case "rig":
    case "human":
    case "skin":
    case "garment":
    case "dressing":
      return 2;
    case "environment":
      return 1;
    default:
      return 0;
  }
}
