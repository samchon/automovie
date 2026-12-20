/** Synthetic fixture inputs in metres and kilograms for blades, polearms, shields and pell. */
export const BLADE_PROP_INPUTS = {
  pell: {
    height: 1.83,
    diameter: 0.2,
    mass: 43,
  },
  polearm: {
    staff: { kind: "staff", length: 2.25, diameter: 0.032, mass: 1.4 },
    spear: { kind: "spear", length: 2.5, diameter: 0.02 },
    lance: {
      kind: "lance",
      headLength: 0.24,
      headWidth: 0.015,
      headMass: 0.18,
      diameter: 0.035,
    },
  },
  shield: {
    buckler: { kind: "buckler" },
    round: { kind: "round", diameter: 0.82, mass: 4.2 },
    strapped: { kind: "strapped", diameter: 0.82, mass: 0.45 },
  },
  sword: {
    longsword: { kind: "longsword" },
    armingSword: { kind: "armingSword" },
    sabre: {
      kind: "sabre",
      bladeLength: 0.835,
      bladeWidth: 0.036,
      hiltLength: 0.135,
      balance: 0.14,
    },
    katana: {
      kind: "katana",
      bladeLength: 0.72,
      bladeWidth: 0.031,
      hiltLength: 0.265,
      balance: 0.12,
      mass: 1.05,
    },
    rapier: {
      kind: "rapier",
      bladeLength: 1.04,
      bladeWidth: 0.025,
      hiltLength: 0.16,
      balance: 0.1,
      mass: 1,
    },
    dagger: {
      kind: "dagger",
      bladeLength: 0.33,
      bladeWidth: 0.022,
      hiltLength: 0.145,
      balance: 0.015,
      mass: 0.35,
    },
    knife: {
      kind: "knife",
      bladeLength: 0.178,
      bladeWidth: 0.031,
      hiltLength: 0.1236,
      balance: 0.01,
      mass: 0.32,
    },
  },
} as const;
