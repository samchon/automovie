import type { IAutoMovieCompilerNode } from "../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieCompilerReference } from "../compiler/IAutoMovieCompilerReference";
import type { IAutoMovieDeclaration } from "../compiler/IAutoMovieDeclaration";
import type { IAutoMovieRig } from "../rig/IAutoMovieRig";
import type { IAutoMovieStagingBodyStart } from "./IAutoMovieStagingBodyStart";
import type { IAutoMovieStagingInterval } from "./term/IAutoMovieStagingInterval";

/** One body of a staging. */
export interface IAutoMovieStagingBody extends IAutoMovieCompilerNode {
  /**
   * Its rig, or another declaration of the module. The package that owns such a
   * declaration makes the rig from it, and one without a rig is refused.
   */
  readonly rig:
    | IAutoMovieRig
    | IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;

  /**
   * Where it is when it begins to exist. Absent, its first relation or path
   * places it, and a body that nothing places is refused.
   */
  readonly start?: IAutoMovieStagingBodyStart;

  /**
   * When it exists. Outside this time no reader gets a state of it, and nothing
   * meets it. Absent, it exists from begin to end.
   */
  readonly exists?: IAutoMovieStagingInterval;

  /**
   * Whether its root stays where `start` puts it unless a statement moves it.
   * Absent or false, the root moves by weight and by what holds it.
   */
  readonly fixed?: boolean;
}
