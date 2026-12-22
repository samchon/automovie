import { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeWallet.create;
const wallet = AutoMovieArchetypeWallet.REFERENCE;
const file = "src/executable/cases/walletCases.ts";

/** What two hands and a pocket need of the wallet. */
export const walletCases: Readonly<Record<string, IArchetypeCase>> = {
  "wallet-closed": {
    create: () => create({ location: { file, line: 15, column: 19 }, ...wallet }, 1),
    promises: [RESTING_PROMISE, facingPromise("billSlot", "y", 0), facingPromise("spine", "x", 180)],
  },
  "wallet-open": {
    create: () => create({ location: { file, line: 19, column: 19 }, ...wallet }, 1),
    state: travelEndState("foldHinge"),
    promises: [travelPromise("foldHinge")],
  },
  "wallet-no-thickness": {
    create: () => create({ location: { file, line: 24, column: 19 }, ...wallet, thickness: 0 }, 1),
    refused: true,
  },
};
