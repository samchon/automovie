import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieClearanceBox,
  IAutoMoviePropRelation,
  IAutoMoviePropRelationTarget,
  IAutoMoviePropSpec,
} from "@automovie/interface";
import type { IAutoMovieViolationCollector } from "@automovie/interface";
import type { Environments } from "./Environments";
import type { IRegistryRecord } from "./IRegistryRecord";
import { locatedEnvironment } from "./locatedEnvironment";
import type { Props } from "./Props";
import { RELATION_TARGETS } from "./RELATION_TARGETS";
import { relationKey } from "./relationKey";
import { validateBox } from "./validateBox";
import { validateBuildingTarget } from "./validateBuildingTarget";
import { validatePropAffordanceTarget } from "./validatePropAffordanceTarget";

/*
 * The relation, box and clearance-id rules of one placement.
 */
export function validatePlacement(
  entry: IRegistryRecord<IAutoMoviePropSpec>,
  environments: Environments,
  unique: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
  props: Props,
  out: IAutoMovieViolationCollector,
): void {
  const prop: IAutoMoviePropSpec = entry.value;
  const path: string = `$input.props[${entry.index}]`;
  const placement: NonNullable<IAutoMoviePropSpec["placement"]> =
    prop.placement!;
  const located: IAutoMovieBuiltEnvironment | null = locatedEnvironment(
    prop,
    unique,
  );
  const seen: Set<string> = new Set<string>();
  let spaces: number = 0;
  let openings: number = 0;

  placement.relations.forEach(
    (relation: IAutoMoviePropRelation, index: number): void => {
      const rp: string = `${path}.placement.relations[${index}]`;
      const key: string = relationKey(relation);
      if (seen.has(key))
        out.push(
          "type",
          rp,
          `relation "${relation.kind}" is declared twice for the same target`,
          key,
        );
      seen.add(key);
      if (relation.kind === "in-space" && ++spaces > 1)
        out.push(
          "type",
          `${rp}.kind`,
          "a prop occupies at most one logical space",
          relation.kind,
        );
      if (relation.kind === "fill-opening" && ++openings > 1)
        out.push(
          "type",
          `${rp}.kind`,
          "a prop fills at most one opening",
          relation.kind,
        );
      if (!RELATION_TARGETS[relation.kind].includes(relation.target.kind)) {
        out.push(
          "type",
          `${rp}.target.kind`,
          `relation "${relation.kind}" does not accept a "${relation.target.kind}" target`,
          relation.target.kind,
        );
        return;
      }
      const target: IAutoMoviePropRelationTarget = relation.target;
      if (target.kind !== "prop-affordance") {
        validateBuildingTarget(target, rp, environments, out);
        if (located !== null && target.environment !== located.id)
          out.push(
            "type",
            `${rp}.target.environment`,
            `relation environment "${target.environment}" differs from occupied space environment "${located.id}"`,
            target.environment,
          );
        return;
      }
      const matches: readonly IRegistryRecord<IAutoMoviePropSpec>[] =
        props.get(target.prop) ?? [];
      validatePropAffordanceTarget(
        { relation, target, path: rp, node: prop.node, matches },
        out,
      );
      if (matches.length !== 1 || located === null) return;
      const supporting: IAutoMovieBuiltEnvironment | null = locatedEnvironment(
        matches[0]!.value,
        unique,
      );
      if (supporting !== null && supporting.id !== located.id)
        out.push(
          "type",
          `${rp}.target.prop`,
          `prop "${target.prop}" occupies environment "${supporting.id}" instead of "${located.id}"`,
          target.prop,
        );
    },
  );

  if (placement.footprint !== null)
    validateBox(placement.footprint, `${path}.placement.footprint`, out);
  const ids: Set<string> = new Set<string>();
  placement.clearance.forEach(
    (clearance: IAutoMovieClearanceBox, index: number): void => {
      const cp: string = `${path}.placement.clearance[${index}]`;
      if (ids.has(clearance.id))
        out.push(
          "type",
          `${cp}.id`,
          `clearance id "${clearance.id}" is duplicated`,
          clearance.id,
        );
      ids.add(clearance.id);
      validateBox(clearance, cp, out);
    },
  );
}
