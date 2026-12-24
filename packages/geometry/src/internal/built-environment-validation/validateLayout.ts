import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationLayout,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { VALIDATE_BUILT_POPULATION_AXES } from "./VALIDATE_BUILT_POPULATION_AXES";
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
    // The world that holds the route resolves it and tells a missing one.
    case "along-route":
      return;
    case "scatter":
      positive(layout.radius, "radius", "scatter radius");
      return;
    case "arc":
      positive(layout.radius, "radius", "arc radius");
      positive(layout.arcDegrees, "arcDegrees", "arc angle");
      return;
    case "wedge":
      positive(layout.spacing.x, "spacing.x", "layout x spacing");
      positive(layout.spacing.z, "spacing.z", "layout z spacing");
      return;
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
      const capacity: number = layout.rows * layout.columns * layers;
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
