/** Shared hand-bow reference specs. */
export const BOW_HAND_SPECS = {
  longbow: { name: "longbow", brace: 0.16, riser: null, surface: "wood", drawLength: 0.71, string: 0.002 },
  recurve: { name: "recurve", brace: 0.22, riser: 1.8, surface: "wood", drawLength: 0.71, string: 0.002 },
  horseBow: { name: "horse bow", brace: 0.17, riser: 1.6, surface: "wood", drawLength: 0.71, string: 0.002 },
} as const;
