import type { AutoMovieArchetypePaymentHardware } from "../../../../templates/props/AutoMovieArchetypePaymentHardware";

export const PAYMENT_HARDWARE_REFERENCE = {
  paymentCard: {
    width: 0.0856,
    height: 0.05398,
    thickness: 0.00076,
    mass: 0.005,
  },
  cardTerminal: {
    width: 0.08,
    depth: 0.18,
    height: 0.035,
    keySize: 0.014,
    keyPitch: 0.019,
    travel: 0.001,
    slotWidth: 0.062,
    mass: 0.35,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypePaymentHardware.Kind, Readonly<Partial<Record<AutoMovieArchetypePaymentHardware.Dimension, number>>>>
>;
