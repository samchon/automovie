import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartOpeningRectangle } from "./IAutoMoviePartOpeningRectangle";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/**
 * Installation of a part occurrence into a bare wall opening of a space's local layout.
 *
 * The enclosing space owns the sole model fill for the referenced bare opening.
 */
export interface IAutoMoviePartOpening {
  /**
   * Non-empty tuple of literal path segments (`[buildingEntry, level, opening]`) addressing
   * one bare wall opening within the local space layout.
   */
  readonly path: readonly [string, ...string[]];

  /** Part occurrence filling the bare opening. */
  readonly use: IAutoMoviePartUse;

  /**
   * Public port name on `use` aligned to the bare opening's bottom midpoint
   * in the wall's centre plane, with `+Z` toward the destination room or outdoors.
   */
  readonly mount: string;

  /**
   * Rectangle or ordered rim vertices `[x, y]` in metres from the mount
   * (+X across, +Y up). Either winding is valid for an explicit rim.
   */
  readonly cut: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartOpeningRectangle | readonly (readonly [number, number])[],
    string
  >;

  /**
   * Optional public site name on `use` identifying the passable region.
   * Absent uses the bare cut plane minus active solid blockers.
   */
  readonly passage?: string;

  /** Public control names on `use` governing the opening's moving leaves or shutters. */
  readonly controls: readonly string[];

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}
