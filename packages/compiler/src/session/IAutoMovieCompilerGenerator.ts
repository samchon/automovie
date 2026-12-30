import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IDeclarationKind } from "../internal/records/inputs/IDeclarationKind";
import type { IDrawnReader } from "../internal/rig-reading/IDrawnReader";
import type { IRigReader } from "../internal/rig-reading/IRigReader";

/**
 * A generator of bodies that a session takes beside its own.
 *
 * The kinds of declaration that it adds are those that `products` names, and their inputs
 * stand in `IAutoMovieGeneratorInputs`. Each kind has one owner. A staging uses the
 * registered reader or the owner's `rig` product when one is declared.
 */
export interface IAutoMovieCompilerGenerator extends IAutoMovieCompilerModelProvider {
  /**
   * Optional stable contract version for cross-session shared-store reuse.
   *
   * Generators with the same non-empty version promise equivalent query answers
   * for equal inputs, including staging readers and declaration schemas. Revise
   * it when the contract changes. Without a version only this generator object
   * can share invariant answers, and portable results are rebuilt.
   */
  readonly version?: string;

  /** The fields with named rows of each kind that has any. */
  readonly rows?: Readonly<Record<string, NonNullable<IDeclarationKind["rows"]>>>;

  /** Optional Salsa durability tier (`0` volatile, `1` environment, `2` asset) per added kind. */
  readonly durability?: Readonly<Record<string, NonNullable<IDeclarationKind["durability"]>>>;

  /** Bind staging capabilities by the same names as the generator's products. */
  readonly staging?: Readonly<Record<string, IAutoMovieCompilerGenerator.IStaging>>;
}

export declare namespace IAutoMovieCompilerGenerator {
  /** How a declaration supplies a body and its relationships to other bodies. */
  export interface IStaging<Target extends IAutoMovieDeclaration["type"] = IAutoMovieDeclaration["type"]> {
    /** Read the structural rig through the current request. */
    readonly rig?: IRigReader<Target>;

    /** Read the offsets beyond the physical solids when a check needs them. */
    readonly drawn?: IDrawnReader<Target>;

    /** Whether the owner's admission checks always require the drawn offsets. */
    readonly requiresDrawn?: boolean;

    /** Field referencing the body underneath this cover. */
    readonly coverField?: string;

    /** Field referencing the body carrying this attachment. */
    readonly wearerField?: string;
  }
}
