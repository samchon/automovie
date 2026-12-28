import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelSite } from "../model/declaration/IAutoMovieModelSite";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";

/** Usable contact or passage region declared in a part's local frame. */
export interface IAutoMoviePartSurface {
  /** Local frame of the region in its owning part. */
  readonly frame: IAutoMoviePartDeclaredFrame;

  /** Contact surface geometry descriptor reusing the shared site surface contract. */
  readonly surface: IAutoMovieModelSite["surface"];

  /** Span along local `+X` in metres when applicable. */
  readonly width?: number;

  /** Span along local `+Z` in metres when applicable. */
  readonly depth?: number;

  /** Clear height along local `+Y` in metres when applicable. */
  readonly height?: number;

  /** Contact holding constraints from the shared site contract. */
  readonly holds?: IAutoMovieModelSite["holds"];

  /** Named surface material identifier when overriding the part material. */
  readonly material?: string;

  /** Draw choice conditions gating whether this site is declared. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
