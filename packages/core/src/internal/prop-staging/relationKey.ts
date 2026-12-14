import {
  IAutoMoviePropRelation,
  IAutoMoviePropRelationTarget,
} from "@automovie/interface";

import { targetId } from "./targetId";

/**
 * JSON-encode the relation kind and its closed target fields without delimiter
 * ambiguity in authored string identities.
 */
export function relationKey(relation: IAutoMoviePropRelation): string {
  const target: IAutoMoviePropRelationTarget = relation.target;
  return JSON.stringify(
    target.kind === "prop-affordance"
      ? [relation.kind, target.kind, target.prop, target.affordance]
      : [relation.kind, target.kind, target.environment, targetId(target)],
  );
}
