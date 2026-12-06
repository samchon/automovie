import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IOneFootWindow } from "./IOneFootWindow";

/** A one-foot landing that absorbs an incoming flight. */
export interface IOneFootLanding extends IOneFootWindow {
  type: "landing";
  depth?: number;
  target?: IAutoMovieRigidTransform;
}
