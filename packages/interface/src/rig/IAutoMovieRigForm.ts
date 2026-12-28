import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePartLeaf } from "../part-model/IAutoMoviePartLeaf";

/**
 * Changing solid descriptor carried on a rig link from an authored
 * {@link IAutoMoviePartForm} with `follows`.
 *
 * Stored as plain data so rig digests and caches remain deterministic and unread
 * forms construct no second solid. Evaluating at a control value interpolates
 * between adjacent {@link rows} and replaces the rest solids listed in
 * {@link replace}.
 */
export interface IAutoMovieRigForm {
  /** Id of the rig channel driving this changing form. */
  readonly channel: string;

  /** Ids of the link's rest solids replaced when this form is evaluated. */
  readonly replace: readonly string[];

  /** Base solid id assigned to the evaluated solid(s). */
  readonly solidId: string;

  /** Material id carried by the evaluated solid(s). */
  readonly material: string;

  /** Rigid transform placing the leaf's local frame into the owning link's frame. */
  readonly transform: IAutoMovieRigidTransform;

  /** Axis across which this leaf was mirrored in its local frame, if mirrored. */
  readonly mirror?: "x" | "y" | "z";

  /**
   * Mass rule while the solid changes: `"kept"` preserves rest mass across all
   * control values; `"volume"` scales mass in proportion to solid volume.
   */
  readonly mass: "kept" | "volume";

  /** Rest mass in kilograms, or `null` when unweighed/unknown. */
  readonly restMass: number | null;

  /** Rest physical volume in cubic metres. */
  readonly restVolume: number;

  /**
   * Strictly rising rows in leaf local axes. Between adjacent rows the surface
   * interpolates linearly in the channel value; beyond the outer rows it clamps.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMovieRigForm.IRow[];
}
export namespace IAutoMovieRigForm {
  /** One bound row of a changing form in leaf local axes. */
  export interface IRow {
    /** Value of {@link IAutoMovieRigForm.channel} at this row. */
    readonly at: number;

    /** Bound leaf shape at this row in leaf local axes. */
    readonly shape: IAutoMoviePartLeaf.Shape;

    /**
     * Upper bound in metres on the greatest displacement of any point on the
     * solid surface between this row and `rows[i + 1]`. `0` on the last row.
     *
     * @minimum 0
     */
    readonly travel: number;
  }
}
