import type {
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mixSeed } from "../numeric-seeds/seedMixing/mixSeed";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { PopulationPointReader } from "./PopulationPointReader";
import { dressPopulationPoint } from "./dressPopulationPoint";
import { prepareRoutePoint } from "./prepareRoutePoint";

/** Prepare the places of one layout about its own origin. */
export function prepareLayoutPoint(
  population: IAutoMoviePopulationPlacement,
  layout: IAutoMoviePopulationLayout,
): PopulationPointReader {
  const { count, seed } = population;
  switch (layout.kind) {
    case "grid": {
      const { rows, columns, layers = 1, spacing, order, dressing } = layout;
      const perLayer: number = rows * columns;
      return (slot, ratios): IAutoMovieVector3 => {
        // One layer goes on past its last row or column, more go on upwards.
        const layer: number = layers > 1 ? Math.floor(slot / perLayer) : 0;
        const within: number = slot - layer * perLayer;
        const row: number =
          order === "columns" ? within % rows : Math.floor(within / columns);
        const column: number =
          order === "columns" ? Math.floor(within / rows) : within % columns;
        return dressPopulationPoint(
          seed,
          slot,
          dressing,
          {
            x: (column - (columns - 1) / 2) * spacing.x,
            y: layer * (spacing.y ?? 0),
            z: row * spacing.z,
          },
          ratios,
        );
      };
    }
    case "wedge":
      return (slot, ratios): IAutoMovieVector3 => {
        const row: number = Math.floor(Math.sqrt(slot));
        return dressPopulationPoint(
          seed,
          slot,
          layout.dressing,
          {
            x: (slot - row * row - row) * layout.spacing.x,
            y: 0,
            z: row * layout.spacing.z,
          },
          ratios,
        );
      };
    case "arc":
      return (slot, ratios): IAutoMovieVector3 => {
        const share: number = count === 1 ? 0.5 : slot / (count - 1);
        const radians: number =
          ((share - 0.5) * layout.arcDegrees * Math.PI) / 180;
        return dressPopulationPoint(
          seed,
          slot,
          layout.dressing,
          {
            x: Math.sin(radians) * layout.radius,
            y: 0,
            z: Math.cos(radians) * layout.radius,
          },
          ratios,
        );
      };
    case "scatter": {
      const own: number =
        layout.seed === undefined ? seed : mixSeed(seed, layout.seed);
      return (slot): IAutoMovieVector3 => {
        // The root spreads the members evenly over the area of the disk.
        const radius: number =
          Math.sqrt(seededValue(own, slot, 0x72616469)) * layout.radius;
        const angle: number =
          seededValue(own, slot, 0x616e676c) * Math.PI * 2;
        return {
          x: Math.cos(angle) * radius,
          y: 0,
          z: Math.sin(angle) * radius,
        };
      };
    }
    case "along-route":
      return prepareRoutePoint(population, layout);
    case "explicit":
      return (slot): IAutoMovieVector3 | null =>
        layout.transforms[slot]?.translation ?? null;
  }
}
