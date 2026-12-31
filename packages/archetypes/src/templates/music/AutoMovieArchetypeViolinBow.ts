import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareViolinBowPart } from "../../internal/templates/violin-bow/declareViolinBowPart";

/** Constructs the bow of a violin. */
export namespace AutoMovieArchetypeViolinBow {
  /** The affordance ids. */
  export type Affordance = "grip" | "hairFrog" | "hairTip";

  /** What is coloured. */
  export type Colored = "stick" | "frog" | "hair";

  /** The colour of each, where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    stick: "#5c3317",
    frog: "#222222",
    hair: "#e8e0d0",
  };

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Reference measurements in metres. */
  export const REFERENCE = {
    radius: 0.004,
    grip: 0.042,
    frogWidth: 0.038,
    frogDepth: 0.013,
    tipWidth: 0.01,
    ribbonThickness: 0.001,
    ribbonWidth: 0.008,
  } as const;

  /** What differs from {@link REFERENCE} and the catalogue's bow. */
  export interface IPartParams
    extends Readonly<Partial<Record<keyof typeof REFERENCE | "length" | "hair" | "head", PartMeasure>>> {
    /** Greatest bend of the stick's middle toward the hair, metres; exposes `stickSag`. Stiff when absent. */
    readonly give?: PartMeasure;
    readonly kg?: number;
  }

  /** The bow as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareViolinBowPart(params);
  }
}
