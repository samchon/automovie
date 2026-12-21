import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IRelease } from "../projectile-flight/IRelease";

export interface IPairedRelease extends IRelease {
  readonly marks: readonly {
    readonly time: number;
    readonly ball: Frame;
    readonly left: Frame;
    readonly right: Frame;
    readonly leftPole: Frame;
    readonly rightPole: Frame;
  }[];
}
