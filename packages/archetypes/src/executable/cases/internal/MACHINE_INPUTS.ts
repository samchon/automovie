/** Authored service-cabinet masses in kilograms for machine test specimens. */
export const MACHINE_INPUTS = {
  vendingMachine: { kind: "vendingMachine", mass: 300 },
  payStation: { kind: "payStation", mass: 75 },
  atm: { kind: "atm", mass: 325 },
} as const;
