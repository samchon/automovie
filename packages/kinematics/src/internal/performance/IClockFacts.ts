import type { IAutoMovieMotionPropLaunch, IAutoMoviePerformanceReader as Reader, IAutoMovieBodyMeasure, IAutoMovieSkeleton, AutoMovieHumanoidBone, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

export interface IClockFacts {
  readonly withers?: Readonly<Record<string, number>>;
  readonly targets?: readonly { id: string; site?: string; frame: Frame; aperture?: number; fixed: boolean }[];
  readonly forces?: IPerformanceSnapshot["forces"];
  readonly balances?: readonly {
    actor: string;
    mass: number;
    center: Frame["position"];
    left: Frame["position"];
    right: Frame["position"];
  }[];
  readonly releases?: readonly {
    action: string; event: Reader.IInteraction; launch: IAutoMovieMotionPropLaunch;
  }[];
  readonly bars?: readonly {
    actor: string;
    skeleton: IAutoMovieSkeleton;
    sites: readonly { name: string; bone: AutoMovieHumanoidBone; frame: Frame }[];
  }[];
  readonly measures: readonly { actor: string; name: keyof IAutoMovieBodyMeasure; value: number }[];
  readonly stations: readonly { id: string; site?: string; frame: Frame }[];
}
