import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import { EquineHeaded } from "../equine-body-placement/EquineHeaded";
import { EquineNodding } from "../equine-body-placement/EquineNodding";
import { EquineQuartered } from "../equine-body-placement/EquineQuartered";
import { idsAnnularFitting } from "../equine-equipment/idsAnnularFitting";
import { DONKEY_ARCHETYPE } from "./DONKEY_ARCHETYPE";
import { HORSE_PROFILE } from "./HORSE_PROFILE";
import { HORSE_STANCE } from "./HORSE_STANCE";
import { MULE_RECIPE_ARCHETYPE } from "./MULE_RECIPE_ARCHETYPE";
import { PONY_RECIPE_ARCHETYPE } from "./PONY_RECIPE_ARCHETYPE";
import { buildCamelBody } from "./buildCamelBody";
import { buildCatBody } from "./buildCatBody";
import { buildDeerBody } from "./buildDeerBody";
import { buildDogBody } from "./buildDogBody";
import { buildOxBody } from "./buildOxBody";

/**
 * Each kind's species. Every equid stands at the horse's angles, since no
 * pony's, donkey's or mule's were found. Every equid's neck carries the equid
 * head-carried vocabulary, `EquineNodding`, all of it on the head but the neck
 * (`EquineHeaded`).
 */
export const QUADRUPED_SPECIES: Readonly<
  Record<
    AutoMovieArchetypeQuadruped.Kind,
    AutoMovieArchetypeQuadruped.ISpecies
  >
> = {
  horse: {
    archetype: HORSE_PROFILE.archetype,
    stance: HORSE_STANCE,
    foot: "hoof",
    nodding: EquineNodding,
    headed: EquineHeaded,
    quartered: EquineQuartered,
    noddingContacts: [],
  },
  pony: {
    archetype: PONY_RECIPE_ARCHETYPE,
    stance: HORSE_STANCE,
    foot: "hoof",
    nodding: EquineNodding,
    headed: EquineHeaded,
    quartered: EquineQuartered,
    noddingContacts: [],
  },
  donkey: {
    archetype: DONKEY_ARCHETYPE,
    stance: HORSE_STANCE,
    foot: "hoof",
    nodding: EquineNodding,
    headed: EquineHeaded,
    quartered: EquineQuartered,
    noddingContacts: [],
  },
  mule: {
    archetype: MULE_RECIPE_ARCHETYPE,
    stance: HORSE_STANCE,
    foot: "hoof",
    nodding: EquineNodding,
    headed: EquineHeaded,
    quartered: EquineQuartered,
    noddingContacts: [],
  },
  dog: {
    archetype: "dog",

    // The pet cohort's stance; each built dog publishes its own cohort's.
    stance: buildDogBody("pet").stance,
    foot: "paw",
    nodding: ["neck", "head", ...idsAnnularFitting("collar"), "lead"],
    noddingContacts: ["lead"],
  },
  cat: {
    archetype: "cat",
    stance: buildCatBody().stance,
    foot: "paw",
    nodding: ["neck", "head"],
  },
  ox: {
    archetype: "ox",
    stance: buildOxBody().stance,
    foot: "hoof",
    nodding: [
      "neck",
      "head",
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
    headed: ["leftHorn", "rightHorn"],
    // The lead and the yoke's hitch nod with the neck; the roper's head and horns targets ride the head itself; the heel target between the hocks keeps trunk carriage.
    noddingContacts: ["lead", "hitch", "head", "horns"],
    headedContacts: ["head", "horns"],
  },
  camel: {
    archetype: "camel",
    stance: buildCamelBody().stance,
    foot: "paw",
    nodding: ["neck", "head", ...idsAnnularFitting("collar"), "lead"],
    noddingContacts: ["lead"],
  },
  deer: {
    archetype: "deer",
    stance: buildDeerBody().stance,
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
    headed: [
      "leftAntler",
      "rightAntler",
      "leftAntlerTine1",
      "leftAntlerTine2",
      "rightAntlerTine1",
      "rightAntlerTine2",
    ],
    noddingContacts: ["lead"],
  },
};
