import type { MachineDimension } from "./MachineDimension";
import type { MachineKind } from "./MachineKind";

/*
 * The shared measured rectangular cabinet and its two exterior contact frames.
 */
/**
 * Each kind's models with the width each gives, metres: a
 * vending machine's Merchant 4 and Merchant 6; the other kinds have one read
 * model.
 */
export const SERVICE_CABINET_MODELS = {
  vendingMachine: {
    "Merchant 4": { width: 0.895 },
    "Merchant 6": { width: 1.18 },
  },
} satisfies Readonly<
  Partial<
    Record<
      MachineKind,
      Readonly<
        Record<string, Readonly<Partial<Record<MachineDimension, number>>>>
      >
    >
  >
>;
