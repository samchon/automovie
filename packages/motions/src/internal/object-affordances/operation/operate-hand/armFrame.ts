import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArmFrame } from "./IArmFrame";

/** Frame of the shoulder-to-wrist line, with world down made square to it. */
export function armFrame(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
): IArmFrame {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(wrist, shoulder),
  );
  const below: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  let down: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    below,
    AutoMovieEngineVector3.scale(
      along,
      AutoMovieEngineVector3.dot(below, along),
    ),
  );
  if (AutoMovieEngineVector3.length(down) < 1e-6)
    down = AutoMovieEngineVector3.subtract(
      { x: 0, y: 0, z: 1 },
      AutoMovieEngineVector3.scale(along, along.z),
    );
  down = AutoMovieEngineVector3.normalize(down);
  return {
    shoulder,
    along,
    down,
    across: AutoMovieEngineVector3.cross(along, down),
  };
}
