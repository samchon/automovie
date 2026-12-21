import type { IAutoMovieMotionPropLaunch, IAutoMoviePerformanceReader as Reader, IAutoMovieBodyMeasure, IAutoMovieSkeleton, AutoMovieHumanoidBone, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IBodyGeometry } from "./IBodyGeometry";

export interface IClockFacts {
  readonly attachments?: readonly {
    id: string;
    subject: string;
    side: "left" | "right";
    grip: Frame;
    sites: readonly { id: string; frame: Frame; aperture?: number }[];
  }[];
  readonly hinges?: readonly { id: string; site: string; radius: number }[];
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
    geometry?: IBodyGeometry;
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
