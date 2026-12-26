import { HUMAN_SKIN_ANYWHERE } from "./HUMAN_SKIN_ANYWHERE";
import type { HumanSkinMarkName } from "./HumanSkinMarkName";
import type { IHumanSkinMarkKind } from "./IHumanSkinMarkKind";

/**
 * Every kind of skin mark as data. A new kind is a new row with a stream of its
 * own; no law reads a kind by name.
 *
 * Diameters and places follow the cited descriptions. ESTIMATE: every number per
 * area or body, onset, softness, unevenness, variation and pigment change, since no
 * measurement of them was found. They were judged by eye on one drawn face and
 * body at the full amount.
 *
 * - `freckle`: usually under 3 mm, on the face, arms, upper chest, neck and back.
 * - `lentigo`: 3 to 20 mm, on the face, arms, backs of the hands and upper trunk.
 * - `mole`: 1 to 6 mm, on any skin.
 * - `blemish`: under 5 mm. The back and the chest take the share of acne
 *   patients affected there over those affected on the face, 61 and 45 over 92
 *   percent.
 * - `scar`: 1.5 to 4 mm wide and 0.1 to 0.5 mm deep, on the cheeks.
 * - `angioma`: usually 1 to 5 mm, on the trunk and the upper arms and legs, rarely on
 *   the hands and feet.
 * - `cafeAuLait`: few and large, below the head. Spots of one person share one
 *   depth, so two that meet show no edge between them.
 * - `portWine`: few and large, mostly on the face and neck. How severe one is
 *   lies in how far it spreads, so it grows with the amount. A stain is one patch
 *   of one depth, however many marks form it.
 * - `vitiligo`: patches without melanin.
 * - `melasma`: on the forehead, cheeks, nose and upper lip. ESTIMATE: its size.
 * - `mottling`: the cones of skin that one small artery feeds, 10 to 30 mm wide, on any
 *   skin. ESTIMATE: its shares of the places.
 *
 * @reference DermNet, "Brown spots and freckles",
 *   https://dermnetnz.org/topics/brown-spots-and-freckles
 * @reference University of Utah, "Solar lentigos",
 *   https://utahderm.med.utah.edu/diagnoses/solar-lentigos
 * @reference [StatPearls](https://www.ncbi.nlm.nih.gov/books/NBK563207/): size and places of cherry angiomas
 * @reference [DermNet](https://dermnetnz.org/topics/melasma): the places of its commonest pattern
 * @reference [DermNet](https://dermnetnz.org/topics/livedo-reticularis): width of the skin's vascular cones
 * @reference J Drugs Dermatol 2008;7(6):551-556, 965 acne patients.
 * @reference Fife 2011 as reviewed in PMC5749614, the types of acne scars,
 *   https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5749614/
 * @reference American Family Physician 2008;77(1):56-60, birthmarks,
 *   https://www.aafp.org/pubs/afp/issues/2008/0101/p56.html
 * @reference Dermatol Ther (Heidelb) 2022, melanocytic nevi size and distribution,
 *   https://doi.org/10.1007/s13555-022-00806-x
 * @reference ClinicalTrials.gov NCT04052425 and NCT04057573: vitiligo depigmentation scale
 */
export const HUMAN_SKIN_MARK_KINDS: Readonly<
  Record<HumanSkinMarkName, IHumanSkinMarkKind>
> = {
  freckle: {
    stream: 4,
    population: { type: "density", perSquareCm: 14 },
    diameterMm: 3,
    spread: 3,
    variation: 0.7,
    softness: 0.35,
    irregularity: 0.35,
    relief: 0,
    pigment: {
      melanin: { scale: 1.6, add: 0.035 },
      haemoglobin: { scale: 1, add: 0 },
    },
    sites: {
      forehead: 0.7,
      nose: 1,
      cheeks: 1,
      perioral: 0.45,
      scalp: 0.1,
      neck: 0.25,
      chest: 0.4,
      back: 0.4,
      abdomen: 0.05,
      arms: 0.45,
      hands: 0.35,
      legs: 0.15,
      feet: 0.05,
    },
  },
  lentigo: {
    stream: 5,
    population: { type: "density", perSquareCm: 0.35 },
    diameterMm: 10,
    spread: 3.3,
    variation: 0.6,
    softness: 0.3,
    irregularity: 0.35,
    relief: 0,
    pigment: {
      melanin: { scale: 1.6, add: 0.04 },
      haemoglobin: { scale: 1, add: 0 },
    },
    sites: {
      forehead: 0.8,
      nose: 0.4,
      cheeks: 1,
      perioral: 0.3,
      scalp: 0.3,
      neck: 0.3,
      chest: 0.4,
      back: 0.5,
      arms: 0.6,
      hands: 1,
      legs: 0.15,
    },
  },
  mole: {
    stream: 6,
    population: { type: "ranked", count: 400 },
    diameterMm: 5,
    spread: 5,
    variation: 0.5,
    softness: 0.25,
    irregularity: 0.15,
    relief: 0,
    pigment: {
      melanin: { scale: 1, add: 0.25 },
      haemoglobin: { scale: 1, add: 0 },
    },
    sites: HUMAN_SKIN_ANYWHERE,
  },
  blemish: {
    stream: 7,
    population: { type: "density", perSquareCm: 0.7 },
    diameterMm: 5,
    spread: 3,
    variation: 0.6,
    softness: 0.6,
    irregularity: 0.2,
    relief: 0,
    pigment: {
      melanin: { scale: 1, add: 0 },
      haemoglobin: { scale: 2.5, add: 0.05 },
    },
    sites: {
      forehead: 1,
      nose: 0.6,
      cheeks: 1,
      perioral: 1,
      neck: 0.3,
      chest: 45 / 92,
      back: 61 / 92,
    },
  },
  scar: {
    stream: 8,
    population: { type: "density", perSquareCm: 3 },
    diameterMm: 4,
    spread: 2.7,
    variation: 0.6,
    softness: 0.5,
    irregularity: 0.3,
    relief: -0.0003,
    pigment: {
      melanin: { scale: 1, add: 0 },
      haemoglobin: { scale: 1.3, add: 0 },
    },
    sites: { forehead: 0.3, nose: 0.2, cheeks: 1, perioral: 0.4 },
  },
  angioma: {
    stream: 9,
    population: { type: "density", perSquareCm: 0.05 },
    diameterMm: 5,
    spread: 5,
    variation: 0.3,
    softness: 0.15,
    irregularity: 0.1,
    relief: 0,
    pigment: {
      melanin: { scale: 1, add: 0 },
      haemoglobin: { scale: 1, add: 0.25 },
    },
    sites: { neck: 0.2, chest: 1, back: 1, abdomen: 1, arms: 0.4, legs: 0.2 },
  },
  cafeAuLait: {
    stream: 10,
    population: { type: "ranked", count: 24 },
    diameterMm: 60,
    spread: 4,
    variation: 0,
    softness: 0.05,
    irregularity: 0.4,
    relief: 0,
    pigment: {
      melanin: { scale: 1.5, add: 0.035 },
      haemoglobin: { scale: 1, add: 0 },
    },
    sites: { neck: 0.5, chest: 1, back: 1, abdomen: 1, arms: 1, legs: 1 },
  },
  portWine: {
    stream: 11,
    population: { type: "ranked", count: 4 },
    onset: 0.25,
    diameterMm: 90,
    spread: 2,
    variation: 0,
    softness: 0.08,
    irregularity: 0.5,
    relief: 0,
    pigment: {
      melanin: { scale: 1, add: 0 },
      haemoglobin: { scale: 4, add: 0.1 },
    },
    sites: {
      forehead: 1,
      cheeks: 1,
      neck: 1,
      chest: 0.02,
      back: 0.02,
      arms: 0.02,
      legs: 0.02,
    },
  },
  vitiligo: {
    stream: 12,
    population: { type: "ranked", count: 160 },
    diameterMm: 100,
    spread: 8,
    variation: 0,
    softness: 0.04,
    irregularity: 0.5,
    relief: 0,
    pigment: {
      melanin: { scale: 0, add: 0 },
      haemoglobin: { scale: 1, add: 0 },
    },
    sites: {
      forehead: 0.6,
      nose: 0.4,
      cheeks: 0.8,
      perioral: 1,
      scalp: 0.2,
      neck: 0.7,
      chest: 0.5,
      back: 0.5,
      abdomen: 0.6,
      arms: 0.8,
      hands: 1,
      legs: 0.7,
      feet: 1,
    },
  },
  melasma: {
    stream: 13,
    population: { type: "density", perSquareCm: 0.4 },
    diameterMm: 26,
    spread: 3,
    variation: 0.6,
    softness: 0.4,
    irregularity: 0.5,
    relief: 0,
    pigment: {
      melanin: { scale: 1.4, add: 0.018 },
      haemoglobin: { scale: 1, add: 0 },
    },
    sites: { forehead: 0.7, nose: 0.3, cheeks: 1, perioral: 0.4 },
  },
  mottling: {
    stream: 14,
    population: { type: "density", perSquareCm: 0.15 },
    diameterMm: 30,
    spread: 3,
    variation: 0.7,
    softness: 0.8,
    irregularity: 0.5,
    relief: 0,
    pigment: {
      melanin: { scale: 1, add: 0 },
      haemoglobin: { scale: 1.7, add: 0.01 },
    },
    sites: {
      forehead: 0.6,
      nose: 0.6,
      cheeks: 1,
      perioral: 0.6,
      scalp: 0.3,
      neck: 0.8,
      chest: 1,
      back: 0.7,
      abdomen: 0.7,
      arms: 1,
      hands: 1,
      legs: 1,
      feet: 1,
    },
  },
};
