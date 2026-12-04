import type { IAutoMovieTransform } from "@automovie/interface";

import type { IGeometry } from "./IGeometry";

/** Read only the displayed solids and their live world placement. */
export type Verify = (animal: IGeometry, placement: IAutoMovieTransform) => void;
