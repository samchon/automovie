import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import { createModelError } from "./createModelError";

/**
 * Index a declaration's parts, lines, joints and sites, refusing a repeated id
 * as `mjCModel::CheckRepeat` of MuJoCo `da8449a12f`
 * (`src/user/user_model.cc`) does.
 */
export function createModelContext(
  declaration: IAutoMovieModelDeclaration,
  forms: Map<string, IModelForm>,
): IModelContext {
  const errors: IAutoMovieArchetypeError[] = [];
  const members: Map<string, IModelMember> = new Map();
  const contacts: Map<string, IAutoMovieModelJoint | IAutoMovieModelSite> =
    new Map();
  function admit<T>(
    kind: IAutoMovieArchetypeError["kind"],
    table: Map<string, T>,
    id: string,
    value: T,
  ): void {
    if (table.has(id))
      errors.push(
        createModelError({
          kind,
          archetype: declaration.dimensions.family,
          axis: id,
          value: id,
          reason: `two entries are named "${id}"`,
          fix: "give each its own id",
        }),
      );
    else table.set(id, value);
  }
  for (const element of declaration.parts)
    admit("parameter", members, element.id, {
      id: element.id,
      element,
      line: null,
      form: null,
      frame: null,
    });
  for (const line of declaration.lines ?? [])
    admit("parameter", members, line.id, {
      id: line.id,
      element: null,
      line,
      form: null,
      frame: null,
    });
  for (const joint of declaration.joints ?? [])
    admit("articulation", contacts, joint.id, joint);
  for (const site of declaration.sites ?? [])
    admit("site", contacts, site.id, site);
  return {
    declaration,
    members,
    contacts,
    forms,
    rises: new Map(),
    errors,
  };
}
