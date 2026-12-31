import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCrowdBarrierPart } from "../../internal/templates/AutoMovieArchetypeCrowdBarrier/declareCrowdBarrierPart";

/** Modular crowd control barrier with rail, posts and feet */
export namespace AutoMovieArchetypeCrowdBarrier {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one CrowdBarrier construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly height?: Measure;
    readonly length?: Measure;
    readonly spacing?: Measure;
    readonly tube?: Measure;
    readonly foot?: Measure;
    readonly bottomRail?: Measure;
    readonly picket?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Modular crowd control barrier with rail, posts and feet */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrowdBarrierPart(input);
  }
}