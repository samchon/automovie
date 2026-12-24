import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";

/** Authored colors of a vending machine; none was matched to a product. */
export const VENDING_MACHINE_COLORS: Readonly<
  Record<AutoMovieArchetypeVendingMachine.Colored, string>
> = {
  cabinet: "#b3202a",
  trim: "#2c2f33",
  glass: "#cfe3e8",
  display: "#26332c",
  key: "#c9ccd0",
  tray: "#8d9196",
};
