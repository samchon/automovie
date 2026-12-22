import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";

/** Units of the payment hardware measurements. */
export const PAYMENT_UNITS: Readonly<
  Record<AutoMovieArchetypePaymentHardware.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  depth: "m",
  keySize: "m",
  keyPitch: "m",
  travel: "m",
  slotWidth: "m",
  mass: "kg",
};
