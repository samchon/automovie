import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IStandingBodies } from "../part-templates/IStandingBodies";

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

/** Drop a post from the pad or rail to a floor tube and run the tube to that foot. */
export function floorSupport(
  top: Anchor,
  [x, y, z]: IStandingBodies.Point,
  radius: IStandingBodies.Measure,
): { readonly post: IStandingBodies.ISolid["shape"]; readonly tube: IStandingBodies.ISolid["shape"] } {
  const foot: Anchor = {
    part: null,
    cast: {
      from: top,
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null, offset: { y } } },
    },
  };
  const end = { outer: radius, inner: 0 };
  const wall = { from: end, to: end };
  return {
    post: { type: "strut", from: foot, to: top, wall },
    tube: { type: "strut", from: { part: null, offset: { x, y, z } }, to: foot, wall },
  };
}
