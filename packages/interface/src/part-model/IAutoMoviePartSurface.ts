import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelSite } from "../model/declaration/IAutoMovieModelSite";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";

/**
 * Usable contact or passage region declared in a part's local frame.
 *
 * Role surface and `+Y` direction:
 *
 * | Role | Surface | `+Y` |
 * | --- | --- | --- |
 * | `grip` | Handhold, with `supportGrip` for a second grip | Outward toward the palm |
 * | `push` | Contact for an open hand or foot | Outward |
 * | `wear` | Surface around or above the body | Toward the body |
 * | `seat` | Pelvic support | Up |
 * | `rest` | Surface the thing stands or lies on | Outward toward the ground |
 * | `top` | Support for another thing | Up |
 * | `inside` | Bottom of a hollow | Up into the hollow |
 * | `mouth` | Passage for material, liquid or a limb | Outward |
 * | `tip` | Working point | Beyond the tip |
 * | `edge` | Working line or foothold | Outward |
 * | `face` | Striking, display or bearing surface | Outward |
 * | `mount` | Attachment point | Outward |
 */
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
