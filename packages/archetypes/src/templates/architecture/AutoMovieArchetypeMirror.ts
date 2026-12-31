import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareMirrorPart } from "../../internal/templates/AutoMovieArchetypeMirror/declareMirrorPart";

/** Wall or cheval mirror with frame, glass face and tilt site */
export namespace AutoMovieArchetypeMirror {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Mirror construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly bottom?: Measure;
    readonly frame?: Measure;
    readonly offset?: Measure;
    readonly depth?: Measure;
    readonly panel?: Measure;
    readonly foot?: Measure;
    readonly post?: Measure;
    readonly pivot?: Measure;
    readonly tilt?: Measure;
    readonly glass?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Wall or cheval mirror with frame, glass face and tilt site */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMirrorPart(input);
  }
}