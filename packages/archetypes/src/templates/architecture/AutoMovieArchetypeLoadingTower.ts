import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareLoadingTowerPart } from "../../internal/templates/AutoMovieArchetypeLoadingTower/declareLoadingTowerPart";

/** Wheeled loading tower with platform, boarding and gangway */
export namespace AutoMovieArchetypeLoadingTower {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one LoadingTower construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly platformHeight?: Measure;
    readonly gangwayDepth?: Measure;
    readonly boardingHeight?: Measure;
    readonly boardingDepth?: Measure;
    readonly thickness?: Measure;
    readonly doorWidth?: Measure;
    readonly doorHeight?: Measure;
    readonly parapetHeight?: Measure;
    readonly wheelRadius?: Measure;
    readonly wheelWidth?: Measure;
    readonly mass?: Measure;
    readonly drawings?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Wheeled loading tower with platform, boarding and gangway */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLoadingTowerPart(input);
  }
}