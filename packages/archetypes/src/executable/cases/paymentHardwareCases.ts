import { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypePaymentHardware.create;
const layout = AutoMovieArchetypePaymentHardware.REFERENCE;
const file = "src/executable/cases/paymentHardwareCases.ts";

/** What a hand and a counter need of the payment hardware. */
export const paymentHardwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "paymentHardware-card": {
    create: () => create({ location: { file, line: 15, column: 19 }, kind: "paymentCard", ...layout.paymentCard }, 1),
    promises: [RESTING_PROMISE, facingPromise("chipEnd", "x", 180), facingPromise("tapFace", "y", 0), facingPromise("magstripe", "y", 180)],
  },
  "paymentHardware-terminal": {
    create: () => create({ location: { file, line: 19, column: 19 }, kind: "cardTerminal", ...layout.cardTerminal }, 1),
    promises: [RESTING_PROMISE, facingPromise("tapZone", "y", 0), facingPromise("chipSlot", "z", 0), facingPromise("swipeSlot", "x", 0)],
  },
  "paymentHardware-terminal-pressed": {
    create: () => create({ location: { file, line: 23, column: 19 }, kind: "cardTerminal", ...layout.cardTerminal }, 1),
    state: travelEndState("pinEnter"),
    promises: [travelPromise("pinEnter")],
  },
  "paymentHardware-keys-too-deep": {
    create: () => create({ location: { file, line: 28, column: 19 }, kind: "cardTerminal", ...layout.cardTerminal, depth: 0.1 }, 1),
    refused: true,
  },
};
