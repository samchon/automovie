import type { AutoMovieArchetypePaymentHardware } from "../../../../templates/props/AutoMovieArchetypePaymentHardware";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { PAYMENT_BUILD } from "../payment-hardware/PAYMENT_BUILD";
import { declarePaymentCardPart } from "./declarePaymentCardPart";
import { PAYMENT_HARDWARE_REFERENCE } from "./PAYMENT_HARDWARE_REFERENCE";
import { declareCardTerminalPart } from "./declareCardTerminalPart";

export function selectPaymentHardwarePart(params: AutoMovieArchetypePaymentHardware.IPartParams): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypePaymentHardware.IBuild = { ...PAYMENT_BUILD, ...params.build };
  return params.kind === "paymentCard"
    ? declarePaymentCardPart(params, PAYMENT_HARDWARE_REFERENCE.paymentCard, build)
    : declareCardTerminalPart(params, PAYMENT_HARDWARE_REFERENCE.cardTerminal, build);
}
