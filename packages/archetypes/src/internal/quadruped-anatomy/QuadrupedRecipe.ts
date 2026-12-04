import { AutoMovieArchetypeDonkey } from "../../animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { CamelGait } from "../quadruped-gait/CamelGait";
import { buildCamelBody } from "./buildCamelBody";
import { CatBody } from "./CatBody";
import { CatGait } from "../quadruped-gait/CatGait";
import { DeerGait } from "../quadruped-gait/DeerGait";
import { buildDeerBody } from "./buildDeerBody";
import { DogGait } from "../quadruped-gait/DogGait";
import { buildDogBody } from "./buildDogBody";
import { EquineNodding } from "../equine-body-placement/EquineNodding";
import { AnnularFitting } from "../equine-equipment/AnnularFitting";
import { OxGait } from "../quadruped-gait/OxGait";
import { buildOxBody } from "./buildOxBody";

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
  export const BRIDLED: readonly string[] = EquineNodding;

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
      foot: "hoof",
      nodding: BRIDLED,
      noddingContacts: [],
    },
    pony: {
      archetype: AutoMovieArchetypePony.ARCHETYPE,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      foot: "hoof",
      nodding: BRIDLED,
      noddingContacts: [],
    },
    donkey: {
      archetype: AutoMovieArchetypeDonkey.ARCHETYPE,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      foot: "hoof",
      nodding: BRIDLED,
      noddingContacts: [],
    },
    mule: {
      archetype: AutoMovieArchetypeMule.ARCHETYPE,
      stance: AutoMovieArchetypeHorse.STANCE,
      table: AutoMovieArchetypeEquineGait.TABLE,
      foot: "hoof",
      nodding: BRIDLED,
      noddingContacts: [],
    },
    dog: {
      archetype: "dog",

      // The pet cohort's stance; each built dog publishes its own cohort's.
      stance: buildDogBody("pet").stance,
      table: DogGait.TABLE,
      foot: "paw",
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
      foot: "paw",
      nodding: ["neck", "head", "leftEar", "rightEar"],
    },
    ox: {
      archetype: "ox",
      stance: buildOxBody().stance,
      table: OxGait.TABLE,
      foot: "hoof",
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
      foot: "paw",
      nodding: ["neck", "head", ...AnnularFitting.ids("collar"), "lead"],
      noddingContacts: ["lead"],
    },
    deer: {
      archetype: "deer",
      stance: buildDeerBody().stance,
      table: DeerGait.TABLE,
      foot: "hoof",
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
}
