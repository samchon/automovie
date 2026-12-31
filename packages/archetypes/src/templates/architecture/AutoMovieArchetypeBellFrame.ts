import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBellFramePart } from "../../internal/templates/AutoMovieArchetypeBellFrame/declareBellFramePart";

/** Open timber bell frame with a hanging bell, clapper and lip */
export namespace AutoMovieArchetypeBellFrame {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one BellFrame construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly span?: Measure;
    readonly height?: Measure;
    readonly post?: Measure;
    readonly beam?: Measure;
    readonly bellDiameter?: Measure;
    readonly bellHeight?: Measure;
    readonly clapperDrop?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Open timber bell frame with a hanging bell, clapper and lip */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBellFramePart(input);
  }
}