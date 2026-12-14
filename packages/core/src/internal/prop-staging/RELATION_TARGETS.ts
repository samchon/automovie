import {
  IAutoMoviePropRelation,
  IAutoMoviePropRelationTarget,
} from "@automovie/interface";

/**
 * Which target kinds each relation kind accepts.
 */
export const RELATION_TARGETS: Readonly<
  Record<
    IAutoMoviePropRelation["kind"],
    readonly IAutoMoviePropRelationTarget["kind"][]
  >
> = {
  "in-space": ["space"],
  "on-support": ["surface", "prop-affordance"],
  "against-boundary": ["boundary"],
  "fill-opening": ["opening"],
  attached: ["element", "prop-affordance"],
  suspended: ["element", "prop-affordance"],
};
