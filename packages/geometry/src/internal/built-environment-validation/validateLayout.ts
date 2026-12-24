import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstanceSetDesign,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { VALIDATE_BUILT_POPULATION_AXES } from "./VALIDATE_BUILT_POPULATION_AXES";
import { positiveInteger } from "./positiveInteger";
import { unitQuaternion } from "./unitQuaternion";
import { validateBuiltPopulationPositive } from "./validateBuiltPopulationPositive";

export function validateLayout(
  set: IAutoMovieInstanceSetDesign,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const layout: IAutoMovieInstanceSetDesign["layout"] = set.layout;
  // The world that holds the route resolves it and tells a missing one.
  if (layout.kind === "along-route") return;
  if (layout.kind === "scatter") {
    validateBuiltPopulationPositive(
      layout.radius,
      `${path}.radius`,
      "population scatter radius",
      collector,
    );
    return;
  }
  if (layout.kind === "explicit") {
    if (layout.transforms.length < set.count)
      collector.push(
        "range",
        `${path}.transforms`,
        `an explicit population needs one transform per slot, but ${layout.transforms.length} were stated for ${set.count} slots`,
        layout.transforms.length,
      );
    layout.transforms.forEach(
      (transform: IAutoMovieExplicitInstanceTransform, index: number): void => {
        const at: string = `${path}.transforms[${index}]`;
        unitQuaternion(
          transform.rotation,
          `${at}.rotation`,
          "population slot rotation",
          collector,
        );
        for (const axis of VALIDATE_BUILT_POPULATION_AXES)
          validateBuiltPopulationPositive(
            transform.scale[axis],
            `${at}.scale.${axis}`,
            `population slot ${axis} scale`,
            collector,
          );
      },
    );
    return;
  }
  positiveInteger(
    layout.rows,
    `${path}.rows`,
    "population layout rows",
    collector,
  );
  positiveInteger(
    layout.columns,
    `${path}.columns`,
    "population layout columns",
    collector,
  );
  validateBuiltPopulationPositive(
    layout.spacing.x,
    `${path}.spacing.x`,
    "population layout x spacing",
    collector,
  );
  validateBuiltPopulationPositive(
    layout.spacing.z,
    `${path}.spacing.z`,
    "population layout z spacing",
    collector,
  );
  if (layout.kind === "lattice") {
    positiveInteger(
      layout.layers,
      `${path}.layers`,
      "population layout layers",
      collector,
    );
    validateBuiltPopulationPositive(
      layout.spacing.y,
      `${path}.spacing.y`,
      "population layout y spacing",
      collector,
    );
  }
  const capacity: number =
    layout.kind === "lattice"
      ? layout.rows * layout.columns * layout.layers
      : layout.rows * layout.columns;
  if (capacity < set.count)
    collector.push(
      "range",
      path,
      `a ${layout.kind} population's own lattice holds ${capacity} slots, which cannot carry its ${set.count}`,
      capacity,
    );
}
