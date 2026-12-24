/** What a four-legged animal and its tack have on either side, without the side. */
const SIDED = [
  // The feet and the bones of the limbs.
  "Fore", "ForeScapula", "ForeHumerus", "ForeRadius", "ForeCannon", "ForePastern", "ForeHoof",
  "Hind", "HindFemur", "HindTibia", "HindCannon", "HindPastern", "HindHoof",
  // The head.
  "Antler", "Ear", "Horn", "Nostril",
  // Where it rests its weight.
  "Flank", "Carpus", "Stifle", "Hock",
  // The tack.
  "Bit", "Cuff", "Draft", "Handhold", "Handle", "Load", "Rein", "Ring", "Stirrup",
  "StirrupLeather", "StirrupLevel", "StirrupSwing", "Strap", "Terret",
] as const;

/**
 * Each id on the left of a four-legged animal with its counterpart on the right, of
 * every joint, site and foot that its kinds and its tack can have.
 */
export const QUADRUPED_PAIRS: readonly (readonly [left: string, right: string])[] =
  [
    ...SIDED.map((part) => [`left${part}`, `right${part}`] as const),
    ["groomLeft", "groomRight"],
  ];
