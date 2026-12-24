import type { IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";

import { stageSixLegged } from "./stageSixLegged";

/** A cord of three points that hangs on a post, beside a body with six legs. */
export function stageCord(statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging {
  const six: IAutoMovieStaging = stageSixLegged(statements);
  const { location } = six;
  const rig: IAutoMovieRig = {
    type: "rig", id: "line", location, materials: [{ id: "stuff" }], links: [{ id: "post", mass: null, solids: [] }],
    loose: [{
      type: "cord", id: "cord", material: "stuff", damping: 0.1, fixed: [{ link: "post", points: Uint32Array.of(0) }], closed: false, radius: 0.01,
      density: 0.2, stretch: null, bend: 0, twist: 0, rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0),
    }],
    sites: [{ id: "end", on: { type: "loose", id: "cord", points: [{ index: 2, weight: 1 }] }, surface: { type: "point" } }],
  };
  return {
    ...six,
    bodies: [...six.bodies, { id: "line", location, rig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
  };
}
