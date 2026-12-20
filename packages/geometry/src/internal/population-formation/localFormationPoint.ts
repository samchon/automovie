import type {
  IAutoMovieFormationLayout,
  IAutoMovieFormationPlacement,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";
import type { ILocalFormationPoint } from "./ILocalFormationPoint";
import { dressedFormationPoint } from "./dressedFormationPoint";

/** One slot's point in the unit's own frame under the given layout. */
export function localFormationPoint(
  formation: IAutoMovieFormationPlacement,
  slot: number,
  layout: IAutoMovieFormationLayout,
  ratios?: IFormationDressingRatios,
): ILocalFormationPoint {
  if (layout.kind === "line" || layout.kind === "column") {
    const rank: number =
      layout.kind === "line"
        ? Math.floor(slot / layout.files)
        : slot % layout.ranks;
    const file: number =
      layout.kind === "line"
        ? slot % layout.files
        : Math.floor(slot / layout.ranks);
    return dressedFormationPoint(
      formation,
      slot,
      layout,
      {
        x: (file - (layout.files - 1) / 2) * layout.spacing.lateral,
        z: rank * layout.spacing.depth,
      },
      ratios,
    );
  }
  if (layout.kind === "wedge") {
    const row: number = Math.floor(Math.sqrt(slot));
    const column: number = slot - row * row - row;
    return dressedFormationPoint(
      formation,
      slot,
      layout,
      {
        x: column * layout.spacing.lateral,
        z: row * layout.spacing.depth,
      },
      ratios,
    );
  }
  if (layout.kind === "arc") {
    const ratio: number =
      formation.count === 1 ? 0.5 : slot / (formation.count - 1);
    const radians: number = ((ratio - 0.5) * layout.arcDegrees * Math.PI) / 180;
    return dressedFormationPoint(
      formation,
      slot,
      layout,
      {
        x: Math.sin(radians) * layout.radius,
        z: Math.cos(radians) * layout.radius,
      },
      ratios,
    );
  }
  const radius: number =
    Math.sqrt(seededValue(formation.seed, layout.seed, slot, 0)) *
      layout.radius;
  const angle: number =
    seededValue(formation.seed, layout.seed, slot, 1) * Math.PI * 2;
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
  };
}
