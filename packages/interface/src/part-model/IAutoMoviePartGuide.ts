import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Two ports that stay together over the whole travel of the joints between them, such as
 * a second bearing on one shaft.
 *
 * It checks the axes that the joins declare and adds none of its own. A second joint there
 * would give the moving part two owners.
 */
export interface IAutoMoviePartGuide {
  /** Port on one side. */
  readonly a: IAutoMoviePartRef;

  /** Port on the other side. */
  readonly b: IAutoMoviePartRef;

  /** Greatest distance in metres, 0 or more, between the origins of the two ports. */
  readonly gap: IAutoMovieModelDeclaration.IExpression<string>;

  /** Draw choice conditions gating whether this guide applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
