import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";

export interface ISelectedHinge<
  Link extends string,
> extends AutoMovieMotionProp.IVegetationHinge<Link> {
  axis: IAutoMovieVector3;
  path: string;
}
