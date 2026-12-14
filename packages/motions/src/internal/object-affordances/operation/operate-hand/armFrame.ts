import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArmFrame } from "./IArmFrame";

/** Frame of the shoulder-to-wrist line, with world down made square to it. */
export function armFrame(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
): IArmFrame {
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(wrist, shoulder),
  );
  const below: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  let down: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    below,
    AutoMovieCoreVector3.scale(
      along,
      AutoMovieCoreVector3.dot(below, along),
    ),
  );
  if (AutoMovieCoreVector3.length(down) < 1e-6)
    down = AutoMovieCoreVector3.subtract(
      { x: 0, y: 0, z: 1 },
      AutoMovieCoreVector3.scale(along, along.z),
    );
  down = AutoMovieCoreVector3.normalize(down);
  return {
    shoulder,
    along,
    down,
    across: AutoMovieCoreVector3.cross(along, down),
  };
}
