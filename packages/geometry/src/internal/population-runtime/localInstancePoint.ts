import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstanceSetLayout,
  IAutoMovieInstanceSetPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

const seededValue = AutoMovieGeometryMath.seededValue;

/** One member's point of a local layout in the set frame. */
export function localInstancePoint(
  instanceSet: IAutoMovieInstanceSetPlacement,
  layout: Exclude<IAutoMovieInstanceSetLayout, { kind: "along-route" }>,
  slot: number,
): IAutoMovieVector3 {
  if (layout.kind === "grid") {
    const row: number = Math.floor(slot / layout.columns);
    const column: number = slot % layout.columns;
    return {
      x: (column - (layout.columns - 1) / 2) * layout.spacing.x,
      y: 0,
      z: row * layout.spacing.z,
    };
  }
  if (layout.kind === "scatter") {
    const radius: number =
      Math.sqrt(seededValue(instanceSet.seed, slot, 0x72616469)) *
        layout.radius;
    const angle: number =
      seededValue(instanceSet.seed, slot, 0x616e676c) * Math.PI * 2;
    return {
      x: Math.cos(angle) * radius,
      y: 0,
      z: Math.sin(angle) * radius,
    };
  }
  if (layout.kind === "lattice") {
    const perLayer: number = layout.rows * layout.columns;
    const layer: number = Math.floor(slot / perLayer);
    const within: number = slot % perLayer;
    const row: number = Math.floor(within / layout.columns);
    const column: number = within % layout.columns;
    return {
      x: (column - (layout.columns - 1) / 2) * layout.spacing.x,
      y: layer * layout.spacing.y,
      z: row * layout.spacing.z,
    };
  }
  const transform: IAutoMovieExplicitInstanceTransform = layout.transforms[slot];
  if (transform === undefined)
    throw new Error(
      `Instance set "${instanceSet.id}" slot ${slot} has no explicit transform.`,
    );
  return transform.translation;
}
