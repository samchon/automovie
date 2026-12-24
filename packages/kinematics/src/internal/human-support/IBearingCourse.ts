import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IArmTrack } from "../human-custody/IArmTrack";

/** The gait and all gripping hands share one tip trajectory. */
export interface IBearingCourse {
  readonly prop: string;
  /** A cuff locates the grip away from the handle centre. */
  readonly handle?: Frame;
  readonly knots: readonly number[];
  readonly start: number;
  /** Horizontal root station for the posed prop, before the legs limit height. */
  anchor(pose: Frame): Vector | undefined;
  readonly transfers: readonly { start: number; end: number; at(
    second: number,
  ): Frame
  }[];
  at(second: number): Frame;
  readonly bend?: IArmTrack["bend"];
}
