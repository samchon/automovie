import type { IAutoMovieStagingBody } from "@automovie/interface";

import { placeBox } from "../../../internal/test/staging/placeBox";

/** The ground of every staged case: its site `top` lies at the origin of the world. */
export const GROUND: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 10, y: 0.5, z: 10 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
