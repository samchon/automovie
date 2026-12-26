import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";

/** The dimensions across the three service-cabinet families. */
export type MachineDimension =
  | AutoMovieArchetypeVendingMachine.Dimension
  | AutoMovieArchetypePayStation.Dimension
  | AutoMovieArchetypeAtm.Dimension;
