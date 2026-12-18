import type {
  IAutoMovieRigidTransform,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import type { IModelSolid } from "./IModelSolid";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import type { IModelName } from "./IModelName";
import { findModelMember } from "./findModelMember";
import { publishModelIds } from "./publishModelIds";
import type { IModelPartReading } from "./IModelPartReading";

/**
 * Read what a name stands for.
 *
 * @throws {Error} If no part or cell has the name, or its form is not built yet.
 */
export function readModelPart(
  context: IModelContext,
  name: string,
): IModelPartReading {
  const { member, cell, inner }: IModelName = findModelMember(context, name);
  const { form }: IModelMember = member;
  if (form === null)
    throw new Error(
      `this asks the shape of "${member.id}", whose points wait for its own place`,
    );
  if (inner !== null) {
    const nested: IModelPartReading = readModelPart(
      form.nested!.context,
      inner,
    );
    return {
      ...nested,
      member,
      frame: prepareCompose(nested.member.frame!)(nested.frame),
      ids: nested.ids.map((id: string): string => `${member.id}/${id}`),
    };
  }
  if (cell !== null) {
    const solid: IModelSolid | undefined = form.solids[cell];
    if (solid === undefined || form.solids.length === 1)
      throw new Error(
        `no part is named "${name}"; "${member.id}" has ${form.solids.length} cells`,
      );
    return {
      member,
      frame: solid.local,
      ids: [name],
      solids: [[solid, MODEL_ORIGIN]],
      drawn: [],
      surface: null,
    };
  }
  if (form.nested !== null) {
    const parts: IModelPartReading[] = [
      ...form.nested.context.members.keys(),
    ].map((id: string): IModelPartReading =>
      readModelPart(form.nested!.context, id),
    );
    return {
      member,
      frame: MODEL_ORIGIN,
      ids: publishModelIds(member),
      solids: parts.flatMap((part) => placed(part.member, part.solids)),
      drawn: parts.flatMap((part) => placed(part.member, part.drawn)),
      surface: null,
    };
  }
  return {
    member,
    frame: MODEL_ORIGIN,
    ids: publishModelIds(member),
    solids: form.solids.map((solid: IModelSolid) => [solid, solid.local]),
    drawn: form.drawn === null ? [] : [[form.drawn, MODEL_ORIGIN]],
    surface: surfaceOf(context, form),
    run: form.run,
    station: form.station,
    limb: form.limb,
    growth: form.growth,
  };
}

/** Read a surface through the compilation-lived store of its context. */
function surfaceOf(
  context: IModelContext,
  form: IModelForm,
): (() => IAutoMovieSweepSurface) | null {
  if (form.surface === null) return null;
  return (): IAutoMovieSweepSurface => {
    const known: IAutoMovieSweepSurface | undefined = context.surfaces.get(form);
    if (known !== undefined) return known;
    const compiled: IAutoMovieSweepSurface = form.surface!();
    context.surfaces.set(form, compiled);
    return compiled;
  };
}

function placed<T>(
  member: IModelMember,
  shapes: readonly (readonly [T, IAutoMovieRigidTransform])[],
): [T, IAutoMovieRigidTransform][] {
  const compose: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(member.frame!);
  return shapes.map(([shape, frame]) => [shape, compose(frame)]);
}
