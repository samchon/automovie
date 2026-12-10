import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { skinnedArchetypePart } from "../model-assembly/skinnedArchetypePart";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import type { IQuadrupedCarriageOfResult } from "./IQuadrupedCarriageOfResult";
import { selectorsQuadrupedCarriage } from "./selectorsQuadrupedCarriage";

/*
 * Explicit rigid carriers for a quadruped's accessories and contacts. Species
 * nod selectors describe optional producer vocabulary: an absent tack selector
 * creates no attachment and does not require an unbuilt accessory.
 */
/**
 * Bind every accessory/contact to the declared head, neck, hindquarters or
 * trunk carrier.
 *
 * The bone parts carry themselves and have no carrier in parts; the face
 * bones are bones only where the species lays them. A part-skinned coat has
 * none either: it follows its joint parts from where the model has it
 * (`skinnedArchetypePart`), so a carrier would move it twice. Accessories
 * named by species.nodding follow the common neck nod: those species.headed
 * also names ride the head, so they stay on it where the head turns on the
 * neck, and the others ride the neck. Accessories species.quartered names ride
 * the hindquarters; every remaining accessory follows trunk. Contacts follow
 * the same split: those headedContacts names ride the head, the other
 * noddingContacts the neck, and the remaining contacts retain trunk carriage,
 * including the current equid held-rein policy. Flexible two-end spans are
 * another owner. Optional producer vocabulary may name absent tack, but
 * duplicate selectors and declarations assigning another bone to neck refuse.
 * @param animal The source parts and original affordances, unchanged.
 * @param species Its declared nod-part/contact selectors and trunk default.
 * @returns The carrier of each accessory part and of each contact, at its place
 * in the animal's parts and affordances; a bone part and a part-skinned part
 * have none.
 * @throws {RangeError} For duplicate identities or selectors, a missing bone
 * other than a face bone, a nod selector
 * conflicting with a self-carried bone, a headed selector that is not nodding,
 * a headed contact that is not a nodding contact, or a quartered selector
 * that is a bone or nodding.
 */
export function ofQuadrupedCarriage(
  animal: {
    readonly parts: readonly (Pick<IAutoMovieModelPart, "id"> &
      Partial<Pick<IAutoMovieModelPart, "geometry">>)[];
    readonly affordances: readonly Pick<IAutoMovieAffordance, "id">[];
  },
  species: Pick<
    AutoMovieArchetypeQuadruped.ISpecies,
    "nodding" | "headed" | "quartered" | "noddingContacts" | "headedContacts"
  >,
): IQuadrupedCarriageOfResult {
  const bones: readonly string[] = QUADRUPED_SKELETON_BONES;
  const nodding: readonly string[] = selectorsQuadrupedCarriage(
    species.nodding,
    "nodding",
  );
  const headed: readonly string[] = selectorsQuadrupedCarriage(
    species.headed ?? [],
    "headed",
  );
  for (const id of headed)
    if (!nodding.includes(id))
      throw new RangeError(
        `Headed quadruped part ${id} is not nodding`,
      );
  const quartered: readonly string[] = selectorsQuadrupedCarriage(
    species.quartered ?? [],
    "quartered",
  );
  for (const id of quartered)
    if (bones.includes(id) || nodding.includes(id))
      throw new RangeError(
        `Quartered quadruped part ${id} is a bone or nodding`,
      );
  const noddingContacts: readonly string[] = selectorsQuadrupedCarriage(
    species.noddingContacts ?? [],
    "noddingContacts",
  );
  const headedContacts: readonly string[] = selectorsQuadrupedCarriage(
    species.headedContacts ?? [],
    "headedContacts",
  );
  for (const id of headedContacts)
    if (!noddingContacts.includes(id))
      throw new RangeError(
        `Headed quadruped contact ${id} is not a nodding contact`,
      );
  for (const id of nodding)
    if (bones.includes(id) && id !== "neck" && id !== "head")
      throw new RangeError(
        `Self-carried quadruped bone ${id} cannot be a neck accessory`,
      );

  const partIds: string[] = [];
  const contactIds: string[] = [];
  const parts: (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[] = [];
  const contacts: AutoMovieArchetypeQuadrupedBody.Bone[] = [];
  for (const { id, geometry } of animal.parts) {
    if (partIds.includes(id))
      throw new RangeError(`Duplicate quadruped part identity ${id}`);
    partIds.push(id);
    parts.push(
      bones.includes(id) ||
        (geometry !== undefined && skinnedArchetypePart({ geometry }))
        ? undefined
        : headed.includes(id)
          ? "head"
          : nodding.includes(id)
            ? "neck"
            : quartered.includes(id)
              ? "hindquarters"
              : "trunk",
    );
  }
  for (const bone of bones)
    if (
      !partIds.includes(bone) &&
      !(AutoMovieArchetypeQuadrupedBody.FACE as readonly string[]).includes(bone)
    )
      throw new RangeError(
        `Quadruped carriage is missing actual bone ${bone}`,
      );

  for (const { id } of animal.affordances) {
    if (contactIds.includes(id))
      throw new RangeError(`Duplicate quadruped contact identity ${id}`);
    contactIds.push(id);
    contacts.push(
      headedContacts.includes(id)
        ? "head"
        : noddingContacts.includes(id)
          ? "neck"
          : "trunk",
    );
  }
  return { parts, contacts };
}
