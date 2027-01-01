import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypePaymentHardware } from "../../../../templates/props/AutoMovieArchetypePaymentHardware";

export const PAYMENT_HARDWARE_CHOICES = {
  kind: kindsOf<AutoMovieArchetypePaymentHardware.Kind>({
    paymentCard: true,
    cardTerminal: true,
  }),
} as const;
