import type { IAutoMovieSuppliedEntity } from "./IAutoMovieSuppliedEntity";

/** A physical subject without display geometry. */
export interface IAutoMovieSuppliedRig {
  readonly type: "rig";
  /** The declaration supplies the entity id. Links, sites and bodies keep their local ids. */
  readonly entity: Omit<IAutoMovieSuppliedEntity, "id">;
  readonly model?: never;
}
