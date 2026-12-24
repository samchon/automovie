import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";

export interface IClearanceSolid extends AutoMovieGeometryPhysicsGjkTypes.ISolid {
  readonly name: string;
  readonly min: IAutoMovieVector3;
  readonly max: IAutoMovieVector3;
  readonly box?: IAutoMoviePhysicalShapeBox;
}
