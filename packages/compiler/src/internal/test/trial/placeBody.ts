import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";

/** A body of a staging where its root begins, in the world unless `start` names a frame. */
export const placeBody: (
  id: string,
  rig: IAutoMovieRig,
  start?: Partial<NonNullable<IAutoMovieStagingBody["start"]>>,
  fixed?: boolean,
) => IAutoMovieStagingBody = testInputs.placeBody;
