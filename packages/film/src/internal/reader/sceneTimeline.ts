import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IStages } from "../staged/IStages";

/** A scene with several grounds cannot borrow a namesake body's timeline. */
export function sceneTimeline(
  stages: IStages,
  { staging, environment }: IBinding,
  declaration: IAutoMovieEnvironmentDeclaration | null,
  motion: IAutoMovieStagedMotion,
  visit: (layout: IStages.ILayout) => void,
): readonly IStages.ISpan[] {
  const { grounds } = staging;
  const root = grounds.size === 1
    ? grounds.values().next().value
    : grounds.size === 0 && !staging.shadowedGround ? environment?.id : undefined;
  const states = motion.environmentStates;
  return root !== undefined && states?.length && declaration
    ? stages.timeline(declaration, root, states, visit)
    : [];
}
