import type { IAutoMovieEntity } from "../entity";

/** A physical subject without display geometry. */
export interface IAutoMovieSuppliedRig {
  readonly type: "rig";
  /** The declaration supplies the entity id. Links, sites and bodies keep their local ids. */
  readonly entity: Omit<IAutoMovieEntity, "id">;
  readonly model?: never;
}
