import type { ICartridgeBoxTinsPart } from "./ICartridgeBoxTinsPart";

/** The `TINS`. */
export interface ICartridgeBoxTins {
  count: number;
  parts: readonly Readonly<ICartridgeBoxTinsPart>[];
}
