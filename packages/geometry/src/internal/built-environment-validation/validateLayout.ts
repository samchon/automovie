import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationLayout,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { VALIDATE_BUILT_POPULATION_AXES } from "./VALIDATE_BUILT_POPULATION_AXES";
import { populationRoom } from "../population-runtime/populationRoom";
import { positiveInteger } from "./positiveInteger";
import { unitQuaternion } from "./unitQuaternion";
import { validateBuiltPopulationPositive } from "./validateBuiltPopulationPositive";

export function validateLayout(
  layout: IAutoMoviePopulationLayout,
  count: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  function positive(value: number, at: string, name: string): void {
    validateBuiltPopulationPositive(
      value,
      `${path}.${at}`,
      `population ${name}`,
      collector,
    );
  }
  switch (layout.kind) {
    case "path": {
      const { along, spacing } = layout;
      if (spacing !== undefined) positive(spacing, "spacing", "path spacing");
      // The world that holds the route resolves it and tells a missing one.
      if ("route" in along) return;
      if ("radius" in along) positive(along.radius, "along.radius", "arc radius");
      const room: number = populationRoom(layout, []);
      if (room < count)
        collector.push(
          "range",
          `${path}.along`,
          `a population's path has places for ${room} members, which cannot carry its ${count}`,
          room,
        );
      return;
    }
    case "scatter": {
      const { over, apart } = layout;
      if (apart !== undefined) positive(apart, "apart", "scatter distance");
      if ("radius" in over)
        positive(over.radius, "over.radius", "scatter radius");
      else if (populationRoom(layout, []) === 0)
        collector.push(
          "range",
          `${path}.over`,
          "a scatter needs a region with an extent",
          over,
        );
      return;
    }
    case "explicit":
      if (layout.transforms.length < count)
        collector.push(
          "range",
          `${path}.transforms`,
          `an explicit population needs one transform per slot, but ${layout.transforms.length} were stated for ${count} slots`,
          layout.transforms.length,
        );
      layout.transforms.forEach(
        (
          transform: IAutoMovieExplicitInstanceTransform,
          index: number,
        ): void => {
          unitQuaternion(
            transform.rotation,
            `${path}.transforms[${index}].rotation`,
            "population slot rotation",
            collector,
          );
          for (const axis of VALIDATE_BUILT_POPULATION_AXES)
            positive(
              transform.scale[axis],
              `transforms[${index}].scale.${axis}`,
              `slot ${axis} scale`,
            );
        },
      );
      return;
    case "grid": {
      const layers: number = layout.layers ?? 1;
      for (const [at, value] of [
        ["rows", layout.rows],
        ["columns", layout.columns],
        ["layers", layers],
      ] as const)
        positiveInteger(
          value,
          `${path}.${at}`,
          `population layout ${at}`,
          collector,
        );
      positive(layout.spacing.x, "spacing.x", "layout x spacing");
      positive(layout.spacing.z, "spacing.z", "layout z spacing");
      if (layers > 1)
        positive(layout.spacing.y ?? 0, "spacing.y", "layout y spacing");
      const capacity: number = populationRoom(layout, []);
      if (capacity < count)
        collector.push(
          "range",
          path,
          `a grid population's own lattice holds ${capacity} slots, which cannot carry its ${count}`,
          capacity,
        );
    }
  }
}
