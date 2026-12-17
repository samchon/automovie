import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { CarAffordance } from "./CarAffordance";

/** One group of a car's declaration, such as its doors or its wheels. */
export interface ICarGroup {
  /** The group's parts in their own frames. */
  parts: readonly IAutoMovieModelElement[];

  /** How the parts are placed. */
  connections?: readonly IAutoMovieModelConnection[];

  /** The group's joints. */
  joints?: readonly IAutoMovieModelJoint<CarAffordance>[];

  /** The group's contact sites. */
  sites?: readonly IAutoMovieModelSite<CarAffordance>[];
}
