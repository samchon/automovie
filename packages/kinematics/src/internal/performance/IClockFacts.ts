import type { IAutoMovieMotionPropLaunch, IAutoMoviePerformanceReader as Reader, IAutoMovieBodyMeasure, IAutoMovieModelProducts, IAutoMovieSkeleton, AutoMovieHumanoidBone, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IBodyGeometry } from "./IBodyGeometry";
import type { IClockAttachment } from "./IClockAttachment";

export interface IClockFacts {
  readonly attachments?: readonly IClockAttachment[];
  readonly hinges?: readonly { id: string; site: string; radius: number }[];
  readonly withers?: Readonly<Record<string, number>>;
  readonly targets?: readonly { id: string; site?: string; frame: Frame; aperture?: number; rides?: string; fixed: boolean }[];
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
    geometry?: IBodyGeometry;
    segments?: IAutoMovieModelProducts.IHumanSegments;
    sites: readonly { name: string; bone: AutoMovieHumanoidBone; frame: Frame }[];
  }[];
  readonly measures: readonly { actor: string; name: keyof IAutoMovieBodyMeasure; value: number }[];
  readonly stations: readonly {
    id: string;
    site?: string;
    frame: Frame;
    depth?: number;
    aperture?: number;
    length?: number;
  }[];
}
