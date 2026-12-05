import { AutoMovieArchetypeDonkey } from "../../animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { CAMEL_GAIT_TABLE } from "../quadruped-gait/CAMEL_GAIT_TABLE";
import { buildCamelBody } from "./buildCamelBody";
import { CatBody } from "./CatBody";
import { CAT_GAIT_TABLE } from "../quadruped-gait/CAT_GAIT_TABLE";
import { DEER_GAIT_TABLE } from "../quadruped-gait/DEER_GAIT_TABLE";
import { buildDeerBody } from "./buildDeerBody";
import { DOG_GAIT_TABLE } from "../quadruped-gait/DOG_GAIT_TABLE";
import { buildDogBody } from "./buildDogBody";
import { EquineNodding } from "../equine-body-placement/EquineNodding";
import { idsAnnularFitting } from "../equine-equipment/idsAnnularFitting";
import { OX_GAIT_TABLE } from "../quadruped-gait/OX_GAIT_TABLE";
import { buildOxBody } from "./buildOxBody";

/** Every kind, for a caller that reads one at run time. */
const KINDS: readonly AutoMovieArchetypeQuadruped.Kind[] = [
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

/**
 * Equid head-carried vocabulary: neck, head, bridle, optional ear plates, the
 * optional jaw, upper lip and nostrils.
 */
const BRIDLED: readonly string[] = EquineNodding;

/**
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
const SPECIES: Readonly<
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
    table: DOG_GAIT_TABLE,
    foot: "paw",
    nodding: [
      "neck",
      "head",
      "leftEar",
      "rightEar",
      ...idsAnnularFitting("collar"),
      "lead",
    ],
    noddingContacts: ["lead"],
  },
  cat: {
    archetype: "cat",
    stance: CatBody().stance,
    table: CAT_GAIT_TABLE,
    foot: "paw",
    nodding: ["neck", "head", "leftEar", "rightEar"],
  },
  ox: {
    archetype: "ox",
    stance: buildOxBody().stance,
    table: OX_GAIT_TABLE,
    foot: "hoof",
    nodding: [
      "neck",
      "head",
      "leftEar",
      "rightEar",
      "leftHorn",
      "rightHorn",
      ...idsAnnularFitting("collar"),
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
    table: CAMEL_GAIT_TABLE,
    foot: "paw",
    nodding: ["neck", "head", ...idsAnnularFitting("collar"), "lead"],
    noddingContacts: ["lead"],
  },
  deer: {
    archetype: "deer",
    stance: buildDeerBody().stance,
    table: DEER_GAIT_TABLE,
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
      ...idsAnnularFitting("collar"),
      "lead",
    ],
    noddingContacts: ["lead"],
  },
};

/**
 * The recipe values `AutoMovieArchetypeQuadruped` publishes. Its builders
 * read them here, so no builder imports the owner that imports it.
 */
export const QuadrupedRecipe = {
  KINDS,
  BRIDLED,
  SPECIES,
} as const;
