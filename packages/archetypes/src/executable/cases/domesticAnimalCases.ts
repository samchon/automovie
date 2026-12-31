import { CAT_SPECIES } from "../../internal/quadruped-anatomy/CAT_SPECIES";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { AutoMovieArchetypeCat } from "../../templates/animals/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypeCamel } from "../../templates/animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../templates/animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypePony } from "../../templates/animals/AutoMovieArchetypePony";
import { AutoMovieArchetypeDonkey } from "../../templates/animals/AutoMovieArchetypeDonkey";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

const COLLAR = {
  width: 0.02,
  thickness: 0.003,
  leadLength: 0.6,
  leadRadius: 0.004,
} as const;

/** The hook that a yoke or a pack is tied to. */
const HOOK = { radius: 0.01, opening: 0.06, depth: 0.08 } as const;

/** A collar and the strap that leads the animal. */
const LEAD = { width: 0.02, thickness: 0.003, leadLength: 0.6, leadRadius: 0.004 } as const;

/** The model's lowest point is the ground at `y = 0`. */
const GROUND: IArchetypePromise = {
  name: "it stands on the ground",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-6,
};

/**
 * The four-legged animals: their stock bodies, what is reported, and the horns,
 * humps, antlers and heights an author states in place of the stock ones.
 */
export const domesticAnimalCases: Readonly<Record<string, IArchetypeCase>> = {
  "dog-pet-collar-lead": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDog.part({ massKg: 22, cohort: "pet", collar: COLLAR }), { seed: 43 }),
    promises: [
      {
        name: "the lead is a contact the dog can be led by",
        read: { type: "distance", from: { at: {} }, to: { site: "lead" } },
        least: 0,
      },
      {
        name: "the lead is as long as the collar states",
        read: { type: "size", site: "lead", of: "length" },
        equals: 0.6,
        within: 1e-9,
      },
    ],
  },
  "dog-nonpositive-mass-faulty": {
    create: () => asPartCase("case", AutoMovieArchetypeDog.part({ massKg: 0 }), { seed: 43 }),
    faults: "Value outside Positive complete animal mass including tack",
  },
  "dog-nonpositive-collar-faulty": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDog.part({
          massKg: 22,
          collar: { width: 0, thickness: 0, leadLength: 0, leadRadius: 0 },
        }), { seed: 43 }),
    faults: "Value outside A physical part has positive length",
  },
  "pony-default-builds": {
    create: () => AutoMovieArchetypePony.part({ ...EQUID_INPUTS.pony, massKg: EQUID_INPUTS.pony.mass }),
    promises: [GROUND],
  },
  "donkey-default-builds": {
    create: () => AutoMovieArchetypeDonkey.part({ ...EQUID_INPUTS.donkey, massKg: EQUID_INPUTS.donkey.mass }),
    promises: [GROUND],
  },
  "ox-roping-targets": {
    create: () => AutoMovieArchetypeOx.part({ ...AutoMovieArchetypeOx.REFERENCE, massKg: 450 }),
    promises: [
      {
        name: "the horns' target stands above the head's",
        read: {
          type: "distance",
          from: { site: "poll" },
          to: { site: "horns" },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the hind target stands behind the head's",
        read: {
          type: "distance",
          from: { site: "poll" },
          to: { site: "hind" },
          along: "z",
        },
        most: 0,
      },
      {
        name: "the hind target stands lower than the head's",
        read: {
          type: "distance",
          from: { site: "poll" },
          to: { site: "hind" },
          along: "y",
        },
        most: 0,
      },
      {
        name: "the horns and the hind targets lie at least the head's run ahead of the hind apart",
        read: {
          type: "distance",
          from: { site: "horns" },
          to: { site: "hind" },
        },
        least: {
          read: {
            type: "distance",
            from: { site: "hind" },
            to: { site: "poll" },
            along: "z",
          },
        },
      },
    ],
  },
  "ox-yoked-packed-and-led": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeOx.part({
        ...AutoMovieArchetypeOx.REFERENCE,
        massKg: AutoMovieArchetypeOx.REFERENCE.mass,
        lead: LEAD,
        equipment: {
          yoke: { width: 0.8, radius: 0.04, neckAt: 0.3, clearance: 0.01, hook: HOOK },
          pack: { length: 0.5, width: 0.3, thickness: 0.06, railRadius: 0.02, clearance: 0.005, hook: HOOK },
        },
      }), { seed: 73 }),
    promises: [GROUND],
  },
  "ox-nonpositive-mass-faulty": {
    create: () => AutoMovieArchetypeOx.part({ ...AutoMovieArchetypeOx.REFERENCE, massKg: 0 }),
    faults: "Value outside Positive complete animal mass including tack",
  },
  "ox-long-upright-horns": {
    create: () =>
      AutoMovieArchetypeOx.part({
        ...AutoMovieArchetypeOx.REFERENCE,
        massKg: 450,
        horns: { length: 0.5, radius: 0.03, lean: 0 },
      }),
    promises: [
      GROUND,
      {
        name: "an upright horn stands its stated length tall",
        read: { type: "extent", parts: ["leftHorn"], along: "y" },
        equals: 0.5,
        within: 1e-6,
      },
      {
        name: "the right horn is as tall as the left",
        read: { type: "extent", parts: ["rightHorn"], along: "y" },
        equals: { read: { type: "extent", parts: ["leftHorn"], along: "y" } },
        within: 1e-9,
      },
    ],
  },
  "cat-adult-bare": {
    create: () =>
      AutoMovieArchetypeCat.part({
      }),
    promises: [
      GROUND,
      {
        name: "the head's radius is that of a circle its 23.04 cm tape runs round (Madrigal-Valverde et al. 2025, Table 6)",
        read: { type: "dimension", id: "headRadius" },
        equals: CAT_SPECIES.cohorts.adult.girths!.head! / (2 * Math.PI),
        within: 1e-6,
      },
      {
        name: "it weighs the reference sample's 4.5 kg",
        read: { type: "mass" },
        equals: CAT_SPECIES.cohorts.adult.bareMass,
        within: 1e-6,
      },
    ],
  },
  "deer-buck-antlers": {
    create: () =>
      AutoMovieArchetypeDeer.part({ cohort: "boso-adult-male" }),
    promises: [
      {
        name: "the left antler's beam rises more than it spreads, its 48.9 cm curve against half its 26.9 cm tip-to-tip width (Ochiai and Asada 1995)",
        read: { type: "extent", parts: ["leftAntler"], along: "y" },
        least: { read: { type: "extent", parts: ["leftAntler"], along: "x" } },
      },
      {
        name: "the right antler is as tall as the left",
        read: { type: "extent", parts: ["rightAntler"], along: "y" },
        equals: { read: { type: "extent", parts: ["leftAntler"], along: "y" } },
        within: 1e-9,
      },
    ],
  },
  "deer-led": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDeer.part({ ...AutoMovieArchetypeDeer.REFERENCE, massKg: 60.4, lead: LEAD }), { seed: 73 }),
    promises: [GROUND],
  },
  "deer-doe-with-antlers": {
    create: () =>
      AutoMovieArchetypeDeer.part({
        cohort: "boso-adult-female",
        antlers: true,
      }),
    promises: [
      GROUND,
      {
        name: "the right antler is as tall as the left",
        read: { type: "extent", parts: ["rightAntler"], along: "y" },
        equals: { read: { type: "extent", parts: ["leftAntler"], along: "y" } },
        within: 1e-9,
      },
    ],
  },
  "camel-hump-behind-the-back-centre": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeCamel.part({ massKg: 450, cohort: AutoMovieArchetypeCamel.REFERENCE.cohort }), { seed: 1 }),
    promises: [
      {
        name: "the hump's middle lies behind the back's centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["hump"] },
          along: "z",
        },
        most: 0,
      },
    ],
  },
  "camel-two-humps": {
    create: () =>
      AutoMovieArchetypeCamel.part({
        massKg: 500,
        cohort: AutoMovieArchetypeCamel.REFERENCE.cohort,
        humps: [
          { radius: 0.09, behind: -0.25 },
          { radius: 0.09, behind: 0.25 },
        ],
      }),
    promises: [
      GROUND,
      {
        name: "the second hump lies half the trunk's length behind the first, as stated",
        read: {
          type: "distance",
          from: { parts: ["hump"] },
          to: { parts: ["hump2"] },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "trunkLength" }, times: -0.5 },
        within: 1e-6,
      },
      {
        name: "both humps are as tall",
        read: { type: "extent", parts: ["hump2"], along: "y" },
        equals: { read: { type: "extent", parts: ["hump"], along: "y" } },
        within: 1e-9,
      },
    ],
  },
  "camel-two-humps-under-a-pack": {
    create: () =>
      AutoMovieArchetypeCamel.part({
        massKg: 560,
        cohort: AutoMovieArchetypeCamel.REFERENCE.cohort,
        humps: [
          { radius: 0.09, behind: -0.25 },
          { radius: 0.09, behind: 0.25 },
        ],
        equipment: {
          pack: {
            length: 0.5,
            width: 0.3,
            thickness: 0.06,
            railRadius: 0.02,
            clearance: 0.005,
            hook: { radius: 0.01, opening: 0.06, depth: 0.08 },
          },
        },
      }),
    promises: [
      {
        name: "the frame's crossbars pass over both humps with the stated clearance",
        read: {
          type: "gap",
          from: ["pack-bridge--1", "pack-bridge-1"],
          to: ["hump", "hump2"],
        },
        least: 0.005 - 1e-6,
      },
    ],
  },
  "deer-young-stag-spikes": {
    create: () =>
      AutoMovieArchetypeDeer.part({
        massKg: 40,
        cohort: "boso-adult-male",
        build: { withers: 0.7 },
        antlerForm: {
          curve: 0.15,
          tipWidth: 0.12,
          baseLong: 0.02,
          baseShort: 0.02,
          tines: 0,
        },
      }),
    promises: [
      GROUND,
      {
        name: "its height at the withers is the one stated",
        read: { type: "dimension", id: "withersHeight" },
        equals: 0.7,
        within: 1e-9,
      },
      {
        name: "a spike stands no taller than its stated curve and its base's diameter",
        read: { type: "extent", parts: ["leftAntler"], along: "y" },
        most: 0.15 + 0.02,
      },
    ],
  },
};
