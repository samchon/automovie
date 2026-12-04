import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedScapula } from "../quadruped-anatomy/QuadrupedScapula";

/*
 * Explicit rigid carriers for a quadruped's accessories and contacts. Species
 * nod selectors describe optional producer vocabulary: an absent tack selector
 * creates no attachment and does not require an unbuilt accessory.
 */
export namespace QuadrupedCarriage {
  /*
   * Bind every accessory/contact to the declared neck or trunk carrier.
   *
   * The 21 bone parts carry themselves and have no carrier in parts. Accessories
   * named by species.nodding follow the common neck nod; every remaining
   * accessory follows trunk. Contacts named by noddingContacts follow neck,
   * while remaining contacts retain trunk carriage, including the current equid
   * held-rein policy. Flexible two-end spans are another owner. Optional
   * producer vocabulary may name absent tack, but duplicate/empty selectors and
   * declarations assigning another bone to neck refuse.
   * Parameter animal: The source parts and original affordances, unchanged.
   * Parameter species: Its declared nod-part/contact selectors and trunk default.
   * Returns: The carrier of each accessory part and of each contact, at its place
   * in the animal's parts and affordances; a bone part has none.
   * For missing/sparse arrays, empty/duplicate identities
   * or selectors, a missing bone or a nod selector conflicting with a
   * self-carried bone.
   */
  export function of(
    animal: Pick<AutoMovieArchetype, "parts" | "affordances">,
    species: AutoMovieArchetypeQuadruped.ISpecies,
  ): IOfResult {
    const bones: readonly string[] = [
      "trunk",
      "hindquarters",
      "neck",
      "head",
      "tail",
      ...Object.values(QuadrupedScapula.BONES),
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
        (
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
          ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
        ],
      ),
    ];
    const nodding: readonly string[] = selectors(
      species.nodding,
      "nodding",
      true,
    );
    const noddingContacts: readonly string[] = selectors(
      species.noddingContacts,
      "noddingContacts",
      false,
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
    for (let index: number = 0; index < animal.parts.length; index++) {
      const part: IAutoMovieModelPart | undefined = animal.parts[index];
      const id: string = identity(part?.id, `part ${index}`);
      if (partIds.includes(id))
        throw new RangeError(`Duplicate quadruped part identity ${id}`);
      partIds.push(id);
      parts.push(
        bones.includes(id) ? undefined : nodding.includes(id) ? "neck" : "trunk",
      );
    }
    for (const bone of bones)
      if (!partIds.includes(bone))
        throw new RangeError(
          `Quadruped carriage is missing actual bone ${bone}`,
        );

    for (let index: number = 0; index < animal.affordances.length; index++) {
      const contact: IAutoMovieAffordance | undefined =
        animal.affordances[index];
      const id: string = identity(contact?.id, `contact ${index}`);
      if (contactIds.includes(id))
        throw new RangeError(`Duplicate quadruped contact identity ${id}`);
      contactIds.push(id);
      contacts.push(noddingContacts.includes(id) ? "neck" : "trunk");
    }
    return { parts, contacts };
  }

  /** The result of `of`. */
  export interface IOfResult {
    /** The carrier of each part, at the part's place; a bone part has none. */
    parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[];

    /** The carrier of each contact, at the contact's place. */
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
  }

  /*
   * A missing identity cannot name an explicit carrier.
   */
  function identity(value: string | undefined, label: string): string {
    if (value === undefined)
      throw new RangeError(`Quadruped ${label} requires an identity`);
    return value;
  }

  /*
   * Optional producer selectors are a vocabulary, not an assertion that tack
   * was built.
   */
  function selectors(
    values: readonly string[] | undefined,
    label: string,
    required: boolean,
  ): readonly string[] {
    if (values === undefined && !required) return [];
    if (values === undefined)
      throw new RangeError(`Quadruped ${label} must be an identity array`);

    const result: string[] = [];
    for (let index: number = 0; index < values.length; index++) {
      const id: string = identity(values[index], `${label} selector ${index}`);
      if (result.includes(id))
        throw new RangeError(`Duplicate quadruped ${label} selector ${id}`);
      result.push(id);
    }
    return result;
  }
}
