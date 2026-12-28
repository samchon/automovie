import type { IAutoMovieCompilerModelProvider } from "@automovie/interface";

import type { IDeclarationKind } from "../internal/records/inputs/IDeclarationKind";

/**
 * A generator of bodies that a session takes beside its own.
 *
 * The kinds of declaration that it adds are those that `products` names, and their inputs
 * stand in `IAutoMovieGeneratorInputs`. A staging moves such a body by its product `rig`.
 * A kind that the session has already stays as it is.
 */
export interface IAutoMovieCompilerGenerator extends IAutoMovieCompilerModelProvider {
  /**
   * Optional stable contract version for cross-session shared-store reuse.
   *
   * Generators supplying the same non-empty `version` declare that their pure invariant
   * queries produce equivalent answers for equal inputs. When omitted, cross-session
   * sharing is scoped to this generator object's identity.
   */
  readonly version?: string;

  /** The fields with named rows of each kind that has any. */
  readonly rows?: Readonly<Record<string, NonNullable<IDeclarationKind["rows"]>>>;

  /** Optional Salsa durability tier (`0` volatile, `1` environment, `2` asset) per added kind. */
  readonly durability?: Readonly<Record<string, NonNullable<IDeclarationKind["durability"]>>>;
}
