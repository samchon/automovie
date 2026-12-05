import type { IAutoMovieHit } from "@automovie/interface";

import type { ISceneHitData } from "./ISceneHitData";

export const sceneHits: WeakMap<IAutoMovieHit, ISceneHitData> = new WeakMap();
