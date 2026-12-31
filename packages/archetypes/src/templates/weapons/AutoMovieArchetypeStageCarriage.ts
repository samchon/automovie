import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareStageCarriagePart } from "../../internal/templates/weapons/declareStageCarriagePart";
import { declareStageWheelPart } from "../../internal/templates/weapons/declareStageWheelPart";
import type { AutoMovieArchetypeMatter } from "../../primitives/physics/AutoMovieArchetypeMatter";

/** A spoked carriage wheel and a wheeled stage carriage with an elevating cradle. */
export namespace AutoMovieArchetypeStageCarriage {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Matter = AutoMovieArchetypeMatter.Kind | "wood";
  export interface IWheelParams {
    readonly radius: Measure;
    readonly boreRadius: Measure;
    readonly width: Measure;
    readonly naveRadius?: Measure;
    readonly naveLength?: Measure;
    readonly spokeRadius?: Measure;
    readonly spokes?: number;
    readonly kg: Measure;
    readonly colors?: Readonly<Partial<Record<"tire" | "wood" | "iron", string>>>;
  }
  export interface ICarriageParams {
    readonly track: Measure;
    readonly axleRadius: Measure;
    readonly chassisWidth: Measure;
    readonly chassisHeight: Measure;
    readonly chassisLength: Measure;
    readonly cradleHeight: Measure;
    readonly cradleLength: Measure;
    readonly cradleKg?: Measure;
    readonly elevationRange: readonly [Measure, Measure];
    readonly wheelRadius: Measure;
    readonly wheelWidth: Measure;
    readonly leftWheel: IAutoMoviePart | IAutoMoviePartUse;
    readonly rightWheel: IAutoMoviePart | IAutoMoviePartUse;
    readonly chassisMatter?: Matter;
    readonly cradleMatter?: Matter;
    readonly treadMatter?: Matter;
    readonly shoulder?: Measure;
    readonly kg?: Measure;
    readonly displayTrim?: IAutoMoviePart | IAutoMoviePartUse;
    readonly [key: string]: unknown;
  }

  /** Declare one wheel on its axle with its rim place and measured mass. */
  export function wheel(params: IWheelParams): IAutoMoviePartAssembly {
    return declareStageWheelPart(params);
  }

  /** Declare a carriage on the ground with its two wheel controls and cradle elevation. */
  export function part(params: ICarriageParams): IAutoMoviePartAssembly {
    return declareStageCarriagePart(params);
  }
}
