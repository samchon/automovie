import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { ICarScene } from "./ICarScene";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";

export function createCarScene(drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>): ICarScene {
  return {
    uses: {},
    joins: {},
    controls: {},
    sites: {},
    ports: {},
    bands: {},
    channels: [],
    couplings: [],
    lights: {},
    outputs: [],
    drawings,
    framePorts: { body: { base: mkPort(identityFrame(), "both") } },
    frameSites: { body: {} },
  };
}
