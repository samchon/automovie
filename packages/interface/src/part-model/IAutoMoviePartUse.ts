import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieCompilerReference } from "../compiler/IAutoMovieCompilerReference";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDraw } from "../model/declaration/IAutoMovieModelDraw";
import type { IAutoMoviePart } from "./IAutoMoviePart";
import type { IAutoMoviePartCoat } from "./IAutoMoviePartCoat";
import type { IAutoMoviePartCopy } from "./IAutoMoviePartCopy";
import type { IAutoMoviePartCourse } from "./IAutoMoviePartCourse";
import type { IAutoMoviePartLaws } from "./IAutoMoviePartLaws";
import type { IAutoMoviePartSlot } from "./IAutoMoviePartSlot";

/**
 * One instantiation of an inline part or registered part-model reference.
 *
 * Carries occurrence-scoped detail intent, draw specification, quantity bindings,
 * seed and explicit value overrides without mutating the referenced part definition.
 */
export interface IAutoMoviePartUse extends IAutoMoviePartLaws {
  /** Inline part declaration or reference to a registered `"part-model"` root. */
  readonly part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">;

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;

  /** Draw choice conditions gating whether this occurrence is active. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];

  /**
   * For a child of an assembly, read this unitless condition in the enclosing
   * draw before resolving the child. One includes it, zero omits it and the
   * joins and exports that depend on it. Absent, only choices decide.
   */
  readonly enabled?: IAutoMovieModelDeclaration.IExpression<string>;

  /** Visual detail intent for appearance generation; defaults to `"low"` when absent. */
  readonly detail?: "low" | "high";

  /**
   * Appearance by relative occurrence path. A string sets only the colour.
   * Use `.` for this leaf, a local use name for a child and `/` between
   * nested names. A repeated name selects every copy, `name[key]` one.
   * A specific copy wins over a shared coat, and outer uses override inner
   * uses field by field. Report unknown paths at their keys in declaration
   * order and apply the remaining entries. Omission or an empty map keeps
   * the original appearance.
   */
  readonly coats?: Readonly<Record<string, string | IAutoMoviePartCoat>>;

  /** Explicit deterministic seed overriding the enclosing stream for this occurrence. */
  readonly seed?: number;

  /** Explicit named quantity overrides in their declared units. */
  readonly values?: Readonly<Record<string, number>>;

  /**
   * Explicit option selections by axis of the effective occurrence draw,
   * including a draw inherited from an assembly or a referenced root.
   * Takes precedence over seeded or unseeded choice resolution while leaving unrelated
   * draws unchanged.
   */
  readonly choices?: Readonly<Record<string, string>>;

  /**
   * Replaces the referenced root or assembly draw. The occurrence's seed,
   * values and choices override the effective draw's corresponding inputs.
   */
  readonly draw?: IAutoMovieModelDraw;

  /** Typed expressions binding local named quantities from the enclosing draw. */
  readonly bindings?: Readonly<Record<string, IAutoMovieModelDeclaration.IExpression<string>>>;

  /**
   * Keyed occurrences that stand in place of the single one, each with a key of its own.
   * Absent, the use stands once and is named without a key. Empty, it stands nowhere.
   * Mutually exclusive with {@link course}.
   */
  readonly copies?: readonly IAutoMoviePartCopy[];

  /**
   * Repetition of this occurrence along a geometric course, optionally driven along it.
   * Mutually exclusive with {@link copies}.
   */
  readonly course?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartCourse, string>;

  /**
   * Reflects this occurrence across its local coordinate plane normal to the named axis
   * (`x = 0`, `y = 0`, or `z = 0`): solid geometry, drawing, ports, sites, boundaries and
   * joint senses mirror across that plane, reversing triangle winding so outward normals
   * remain outward. Absent, unreflected.
   */
  readonly mirror?: "x" | "y" | "z";

  /**
   * Optional positive relative mass share of an open child assembly (one without its own
   * `totalKg`) within its enclosing assembly's `totalKg` residual (#8822). Normalizes the
   * child assembly's internal allocated leaves locally so scaling inner shares leaves the
   * parent sibling split invariant.
   *
   * @exclusiveMinimum 0
   */
  readonly share?: IAutoMovieModelDeclaration.IExpression<string>;

  /**
   * Optional constant positive finite uniform scale factor applied to this occurrence's
   * local coordinates and physical dimensions while preserving its parent placement frame,
   * angles, normals, keys, clocks, and world units. Nested scale factors multiply; absent
   * defaults to `1`.
   *
   * @exclusiveMinimum 0
   */
  readonly scale?: number;

  /**
   * Optional slot capability demand (authored by the receiving slot) and explicit
   * name map (authored by the caller filling the slot). Supplied models satisfy
   * slot demands through an {@link IAutoMoviePartImport}. Absent, no slot check
   * or remapping applies.
   */
  readonly slot?: IAutoMoviePartSlot;
}
