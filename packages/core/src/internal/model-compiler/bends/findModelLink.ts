import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import type { IModelContext } from "../IModelContext";
import type { IModelName } from "../IModelName";
import type { IModelPartReading } from "../IModelPartReading";
import { findModelMember } from "../findModelMember";
import { readModelPart } from "../readModelPart";
import type { IModelBend } from "./IModelBend";

/**
 * Which link of a bending bar a frame stands on, by its place along the bar: the
 * nearest end's beyond it and the later one where two meet.
 *
 * @param name The named part, of this model or of a nested one.
 * @param place Computes the frame in the model; called for a bending bar only.
 * @returns The link's number among the part's published ids, or `null` for a
 *   part that does not bend.
 */
export function findModelLink(
  context: IModelContext,
  name: string,
  place: () => IAutoMovieRigidTransform,
): number | null {
  let owner: IModelContext = context;
  let named: IModelName = findModelMember(owner, name);
  while (named.inner !== null) {
    owner = named.member.form!.nested!.context;
    named = findModelMember(owner, named.inner);
  }
  const bend: IModelBend | undefined =
    named.cell === null ? owner.bends.get(named.member.id) : undefined;
  if (bend === undefined) return null;
  const { member, frame, run }: IModelPartReading = readModelPart(context, name);
  const { y }: IAutoMovieVector3 = prepareLocalPoint(
    prepareCompose(member.frame!)(frame),
  )(place().position);
  return Math.min(
    bend.links - 1,
    Math.max(0, Math.floor((y + run! / 2) / bend.link)),
  );
}
