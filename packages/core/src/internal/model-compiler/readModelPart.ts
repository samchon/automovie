import type {
  IAutoMovieGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import type { IModelSolid } from "./IModelSolid";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { findModelMember, type IModelName } from "./findModelMember";
import { publishModelIds } from "./publishModelIds";

/** What a name stands for, once its part has a form. */
export interface IModelPartReading {
  /** The part or line of this model that holds it. */
  readonly member: IModelMember;

  /** Its frame in that part's. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its published ids. */
  readonly ids: readonly string[];

  /** Its solids, each with its frame in the named part's. */
  readonly solids: readonly (readonly [IModelSolid, IAutoMovieRigidTransform])[];

  /** Its drawn surfaces, each with its frame in the named part's. */
  readonly drawn: readonly (readonly [
    IAutoMovieGeometry,
    IAutoMovieRigidTransform,
  ])[];

  /** The surface stations are read on. */
  readonly surface: IModelForm["surface"];

  /** The length of a straight bar between its anchors, metres. */
  readonly run?: number | undefined;

  /** Computes the frame of a station on it, when its shape has its own. */
  readonly station?: IModelForm["station"] | undefined;

  /** Computes a limb of it, when it is an extrusion. */
  readonly limb?: IModelForm["limb"] | undefined;

  /** The limbs it grew, when it is a `growth`. */
  readonly growth?: IModelForm["growth"] | undefined;
}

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
    surface: form.surface,
    run: form.run,
    station: form.station,
    limb: form.limb,
    growth: form.growth,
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
