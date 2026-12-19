import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelPhysics,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import type { ModelFormCache } from "./ModelFormCache";
import { ModelTable } from "./ModelTable";
import { attemptModel } from "./attemptModel";
import type { IModelBend } from "./bends/IModelBend";
import { hingeModelBend } from "./bends/hingeModelBend";
import { prepareModelBend } from "./bends/prepareModelBend";
import { createModelError } from "./createModelError";
import { shareModelPieces } from "./properties/shareModelPieces";
import type { IModelRepetition } from "./repeats/IModelRepetition";
import { repeatModelParts } from "./repeats/repeatModelParts";

/**
 * Index a declaration's parts, lines, joints and sites, refusing a repeated id
 * as `mjCModel::CheckRepeat` of MuJoCo `da8449a12f`
 * (`src/user/user_model.cc`) does within each kind. The hinges of a bending bar
 * stand among the joints.
 *
 * A ball joint is published as a bone and a site as an affordance, so an ox has
 * both a `head` that turns and a `head` to rope. Any other joint is published
 * beside the sites and shares no name with them.
 */
export function createModelContext(
  declaration: IAutoMovieModelDeclaration,
  forms: ModelFormCache,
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
  const { declaration: whole, frames }: IModelRepetition = repeatModelParts(
    declaration,
    errors,
  );
  for (const element of whole.parts)
    admit("parameter", members, element.id, {
      id: element.id,
      element,
      line: null,
      form: null,
      frame: null,
    });
  for (const line of whole.lines ?? [])
    admit("parameter", members, line.id, {
      id: line.id,
      element: null,
      line,
      form: null,
      frame: null,
    });
  const bends: Map<string, IModelBend> = new Map();
  for (const bend of whole.bends ?? [])
    attemptModel(
      { declaration, errors },
      "articulation",
      bend.id,
      bend,
      (): void => {
        if (members.get(bend.part)?.element?.shape.type !== "strut")
          throw new Error(`"${bend.part}" is no strut of the model, so it has no links`);
        if (bends.has(bend.part))
          throw new Error(`"${bend.part}" already bends`);
        bends.set(bend.part, prepareModelBend(bend));
      },
    );
  const joints: readonly IAutoMovieModelJoint[] = [
    ...(whole.joints ?? []),
    ...[...bends.values()].flatMap(hingeModelBend),
  ];
  for (const joint of joints) admit("articulation", contacts, joint.id, joint);
  const balls: ReadonlySet<string> = new Set(
    joints
      .filter(({ kind }: IAutoMovieModelJoint): boolean => kind === "ball")
      .map(({ id }: IAutoMovieModelJoint): string => id),
  );
  const sites: Set<string> = new Set();
  for (const site of [...(whole.sites ?? []), ...frames]) {
    if (balls.has(site.id) && !sites.has(site.id)) contacts.set(site.id, site);
    else admit("site", contacts, site.id, site);
    sites.add(site.id);
  }
  let physics: IAutoMovieModelPhysics | null = whole.physics;
  if (physics !== null)
    attemptModel({ declaration, errors }, "parameter", "mass", physics, () => {
      physics = shareModelPieces(physics!);
    });
  return {
    declaration: { ...whole, joints, physics },
    members,
    left: new Set(),
    contacts,
    bends,
    forms,
    surfaces: new Map(),
    rises: new ModelTable(),
    scales: new Map(),
    errors,
  };
}
