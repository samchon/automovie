import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { LOADING_TOWER_UNITS } from "./LOADING_TOWER_UNITS";
import { declareLoadingTower } from "./declareLoadingTower";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;

/** Estimated: the running gear of a tower whose author states no measure of it. */
const WHEEL_LAWS = {
  wheelbase: scaled<Dimension>(0.5, quantity("depth")),
  hubRadius: scaled<Dimension>(0.24, quantity("wheelRadius")),
  hubReach: scaled<Dimension>(0.3, quantity("wheelWidth")),
} as const;

/** Declare a fictional timber loading tower. */
export function createLoadingTowerArchetype(
  params: AutoMovieArchetypeLoadingTower.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoadingTower.Affordance,
  Dimension
> {
  const { location, id, colors, ...fixed } = params;
  return declareLoadingTower(
    location,
    id,
    authoredDraw<Dimension>(
      "loading tower",
      LOADING_TOWER_UNITS,
      fixed,
      seed,
      [
        {
          terms: { wheelRadius: 1, hubRadius: -1 },
          minimum: 0,
          reason: "The hub is no wider than its wheel.",
        },
        {
          terms: { width: 1, thickness: -2, doorWidth: -1 },
          minimum: 0,
          reason: "The doorway opens between the side walls.",
        },
        {
          terms: { platformHeight: 1, boardingHeight: -1, thickness: -1 },
          minimum: 0,
          reason: "The platform lies over the boarding floor.",
        },
        {
          terms: { boardingHeight: 1, thickness: -1 },
          minimum: 0,
          reason: "The boarding floor lies above the ground.",
        },
        {
          terms: { wheelbase: 1, wheelRadius: -2 },
          minimum: 0,
          reason: "The wheels of one side stand apart.",
        },
      ],
      undefined,
      WHEEL_LAWS,
    ),
    { ...FIXTURE_COLORS.loadingTower, ...colors },
  );
}
