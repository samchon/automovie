import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";

/** The three service-cabinet families that share the machine draw namespace. */
export type MachineKind = "vendingMachine" | "payStation" | "atm";

/** The dimensions across the three service-cabinet families. */
export type MachineDimension =
  | AutoMovieArchetypeVendingMachine.Dimension
  | AutoMovieArchetypePayStation.Dimension
  | AutoMovieArchetypeAtm.Dimension;

/** The read model names of the vending machine family. */
export type MachineModel = "Merchant 4" | "Merchant 6";
