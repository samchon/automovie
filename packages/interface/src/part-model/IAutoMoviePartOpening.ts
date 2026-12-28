import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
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
   * Public port name on `use` aligned to the wall-center cut plane at the opening's bottom
   * midpoint, with `+Z` pointing toward the destination room or outdoors.
   */
  readonly mount: string;

  /**
   * Ordered rim vertices `[x, y]` of the wall cut in wall-plane metres (`+X` across, `+Y` up).
   */
  readonly cut: IAutoMovieModelDeclaration.IBind<readonly (readonly [number, number])[], string>;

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
