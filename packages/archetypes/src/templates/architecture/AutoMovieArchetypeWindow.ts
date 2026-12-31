import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { WINDOW_CONSTANTS } from "../../internal/templates/window/WINDOW_CONSTANTS";
import { declareWindowPart } from "../../internal/templates/window/declareWindowPart";

const { WINDOW_BANDS, WINDOW_BUILD, WINDOW_COLORS, WINDOW_UNITS } = WINDOW_CONSTANTS;

/** A window in its frame, whose glazed sash turns about a stile or slides. */
export namespace AutoMovieArchetypeWindow {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "casement" | "hung" | "sliding";
  export type Affordance = "sash" | "grip" | "sillEdge" | "aperture";
  export type Dimension = "width" | "height" | "sillHeight" | "handleHeight" | "swing" | "travel" | "mass" | "fractureEnergy";
  export type DrawDimension = Dimension | "stilesWidth" | "railsHeight";

  export interface IHandle {
    readonly radius: number;
    readonly length: number;
    readonly inset: number;
    readonly rise: number;
    readonly stand: number;
    readonly mount: number;
  }
  export interface IBuild {
    readonly rail: number;
    readonly depth: number;
    readonly pane: number;
    readonly wall: number;
    readonly frame: number;
    readonly handle: IHandle;
  }

  export const BUILD: Readonly<IBuild> = WINDOW_BUILD;
  export type Colored = "frame" | "glass" | "handle";
  export const COLORS: Readonly<Record<Colored, string>> = WINDOW_COLORS;
  export const KINDS: readonly Kind[] = ["casement", "hung", "sliding"];
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = WINDOW_UNITS;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = WINDOW_BANDS;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    casement: { width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, swing: 90 },
    hung: { width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.4 },
    sliding: { width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.25 },
  } as const;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a casement, hung or sliding window as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWindowPart(params);
  }
}
