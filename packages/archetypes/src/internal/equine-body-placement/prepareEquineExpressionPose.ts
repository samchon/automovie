import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";

import type { IEquineExpressionPosePrepared } from "./IEquineExpressionPosePrepared";
import type { IEquineExpressionPosePart } from "./IEquineExpressionPosePart";

/**
 * Resolve the source's rest frames and the carrier of each part and contact
 * to their places.
 * Parameter animal: The source animal, whose parts and affordances every
 * sample keeps in order.
 * Parameter nodding: The ids of the parts that turn with the head.
 * Parameter noddingContacts: The ids of the contacts that turn with the neck.
 * Parameter rest: The source's own bone frames at rest.
 * Returns: The prepared source.
 */
export function prepareEquineExpressionPose(
  animal: {
    readonly parts: readonly IAutoMovieModelPart[];
    readonly affordances: readonly IAutoMovieAffordance[];
  },
  nodding: readonly string[],
  noddingContacts: readonly string[],
  rest: readonly (IAutoMovieTransform | undefined)[],
): IEquineExpressionPosePrepared {
  return {
    trunk: rest[QUADRUPED_SKELETON_INDEX.trunk]!.rotation,
    head: rest[QUADRUPED_SKELETON_INDEX.head]!.rotation,
    parts: animal.parts.map((part: IAutoMovieModelPart): IEquineExpressionPosePart => {
      const own: AutoMovieArchetypeQuadrupedBody.Bone | undefined = QUADRUPED_SKELETON_BONES.find(
        (bone: AutoMovieArchetypeQuadrupedBody.Bone): boolean =>
          bone === part.id,
      );
      const role: IEquineExpressionPosePart["role"] =
        part.id === "leftEar" ||
        part.id === "rightEar" ||
        part.id === "jaw" ||
        part.id === "lip"
          ? part.id
          : undefined;
      return {
        carrier: own ?? (nodding.includes(part.id) ? "head" : "trunk"),
        ...(role === undefined ? {} : { role }),
      };
    }),
    contacts: animal.affordances.map(
      (contact: IAutoMovieAffordance): AutoMovieArchetypeQuadrupedBody.Bone =>
        noddingContacts.includes(contact.id) ? "neck" : "trunk",
    ),
  };
}
