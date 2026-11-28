import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeDonkey } from "../AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeEquineGait } from "../AutoMovieArchetypeEquineGait";
import { AutoMovieArchetypeEquineGaitedProfile } from "../AutoMovieArchetypeEquineGaitedProfile";
import { AutoMovieArchetypeHorse } from "../AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../AutoMovieArchetypeMule";
import { AutoMovieArchetypePony } from "../AutoMovieArchetypePony";
import type { AutoMovieArchetypeQuadruped } from "../AutoMovieArchetypeQuadruped";
import { CamelGait } from "../camel/CamelGait";
import { buildCamelBody } from "../camel/buildCamelBody";
import { CatBody } from "../cat/CatBody";
import { CatGait } from "../cat/CatGait";
import { DeerGait } from "../deer/DeerGait";
import { buildDeerBody } from "../deer/buildDeerBody";
import { DogGait } from "../dog/DogGait";
import { buildDogBody } from "../dog/buildDogBody";
import { EquineHarness } from "../equine/EquineHarness";
import { EquineIcelandicProfile } from "../equine/EquineIcelandicProfile";
import { AnnularFitting } from "../fittings/AnnularFitting";
import { OxGait } from "../ox/OxGait";
import { buildOxBody } from "../ox/buildOxBody";

/*
 * The recipe values AutoMovieArchetypeQuadruped publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace QuadrupedRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeQuadruped.Kind[] = [
    "horse",
    "pony",
    "donkey",
    "mule",
    "dog",
    "cat",
    "ox",
    "camel",
    "deer",
  ];

  /*
   * Equid head-carried vocabulary: neck, head, bridle, optional ear plates, the
   * optional jaw, upper lip and nostrils.
   */
  export const BRIDLED: readonly string[] = [
    "neck",
    ...EquineHarness.HEAD,
    "leftEar",
    "rightEar",
    "jaw",
    "lip",
    "leftNostril",
    "rightNostril",
  ];

  /*
   * Each kind's species. Every equid stands at the horse's angles
   * (`createHorse.STANCE`; no pony's, donkey's or mule's were found) and rides
   * the horse's measured gaits, `AutoMovieArchetypeEquineGait.TABLE`, scaled to
   * its height by dynamic similarity, which Bullimore and Burn 2006 (J Exp Biol
   * 209:455, abstract) found to hold across trotting horses of 86 to 714 kg:
   * relative stride length and duty factor at equal Froude number were not
   * related to body mass. For the donkey and the mule the table is provisional:
   * no study gives their duty factors, limb phases or transitions (the searches
   * are in the sources record).
   */
  export const SPECIES: Readonly<
    Record<
      AutoMovieArchetypeQuadruped.Kind,
      AutoMovieArchetypeQuadruped.ISpecies
    >
  > = {
    horse: {
      archetype: AutoMovieArchetypeHorse.PROFILE.archetype,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      nodding: BRIDLED,
      noddingContacts: [],
    },
    pony: {
      archetype: AutoMovieArchetypePony.ARCHETYPE,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      nodding: BRIDLED,
      noddingContacts: [],
    },
    donkey: {
      archetype: AutoMovieArchetypeDonkey.ARCHETYPE,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      nodding: BRIDLED,
      noddingContacts: [],
    },
    mule: {
      archetype: AutoMovieArchetypeMule.ARCHETYPE,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      nodding: BRIDLED,
      noddingContacts: [],
    },
    dog: {
      archetype: "dog",

      // Each cohort has its own constructed stance; species() reads it below.
      stance: buildDogBody("pet").stance,
      table: DogGait.TABLE,
      nodding: [
        "neck",
        "head",
        "leftEar",
        "rightEar",
        ...AnnularFitting.ids("collar"),
        "lead",
      ],
      noddingContacts: ["lead"],
    },
    cat: {
      archetype: "cat",
      stance: CatBody().stance,
      table: CatGait.TABLE,
      nodding: ["neck", "head", "leftEar", "rightEar"],
    },
    ox: {
      archetype: "ox",
      stance: buildOxBody().stance,
      table: OxGait.TABLE,
      nodding: [
        "neck",
        "head",
        "leftEar",
        "rightEar",
        "leftHorn",
        "rightHorn",
        ...AnnularFitting.ids("collar"),
        "lead",
        "yoke-beam",
        "yoke-bearing",
        "yoke-bearing-link",
        "yoke-hitch-link",
        "yoke-hitch-base",
        "yoke-hitch-upright--1",
        "yoke-hitch-upright-1",
      ],
      // The roper's head and horns targets ride the head with the nod; the heel target between the hocks keeps trunk carriage.
      noddingContacts: ["lead", "hitch", "head", "horns"],
    },
    camel: {
      archetype: "camel",
      stance: buildCamelBody().stance,
      table: CamelGait.TABLE,
      nodding: ["neck", "head", ...AnnularFitting.ids("collar"), "lead"],
      noddingContacts: ["lead"],
    },
    deer: {
      archetype: "deer",
      stance: buildDeerBody().stance,
      table: DeerGait.TABLE,
      nodding: [
        "neck",
        "head",
        "leftAntler",
        "rightAntler",
        "leftAntlerTine1",
        "leftAntlerTine2",
        "rightAntlerTine1",
        "rightAntlerTine2",
        ...AnnularFitting.ids("collar"),
        "lead",
      ],
      noddingContacts: ["lead"],
    },
  };

  /*
   * The species of an animal, found by its producer's name.
   *
   * @param animal The animal.
   * @returns Its species.
   * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's,
   *   listing the kinds.
   */
  export function species(
    animal: AutoMovieArchetypeQuadruped.ISpeciesAnimal,
  ): AutoMovieArchetypeQuadruped.ISpecies {
    const kind: AutoMovieArchetypeQuadruped.Kind | undefined = KINDS.find(
      (k: AutoMovieArchetypeQuadruped.Kind): boolean =>
        SPECIES[k].archetype === animal.archetype,
    );
    if (kind === undefined)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: animal.archetype,
        axis: "animal",
        value: animal.archetype,
        feasible: { kind: "alternatives", values: [...KINDS] },
        reason: `a ${animal.archetype} is no quadruped`,
        fix: "ride an animal createQuadruped builds",
      });
    if (kind === "dog") {
      const cohort: string | undefined = animal.provenance?.models.cohort;
      if (cohort === "pet" || cohort === "show" || cohort === "sled")
        return {
          ...SPECIES.dog,
          stance: buildDogBody(cohort).stance,
        };
    }
    if (kind === "horse" && animal.provenance?.models.breed === "icelandic")
      return { ...SPECIES.horse, table: EquineIcelandicProfile.TABLE };
    const gaited: AutoMovieArchetypeEquineGaitedProfile.Breed | undefined =
      AutoMovieArchetypeEquineGaitedProfile.BREEDS.find(
        (breed: AutoMovieArchetypeEquineGaitedProfile.Breed): boolean =>
          breed === animal.provenance?.models.breed,
      );
    if (kind === "horse" && gaited !== undefined)
      return {
        ...SPECIES.horse,
        table: AutoMovieArchetypeEquineGaitedProfile.table(gaited),
      };
    return SPECIES[kind];
  }
}
