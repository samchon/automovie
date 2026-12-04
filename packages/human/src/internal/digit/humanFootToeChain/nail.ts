import type { IAutoMovieHumanFootToeSpan, IAutoMovieHumanNailWindow } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";

import type { Vec3 } from "./Vec3";

export function nail(
  t: IAutoMovieHumanFootToeSpan.IToe,
  name: string,
  sign: 1 | -1,
): IAutoMovieHumanNailWindow {
  const lateral: Vec3 = AutoMovieHumanFootGeometry.unit(
    AutoMovieHumanFootGeometry.sub(
      t.lateral,
      AutoMovieHumanFootGeometry.scale(
        t.tangent,
        AutoMovieHumanFootGeometry.dot(t.lateral, t.tangent),
      ),
    ),
  );
  const dorsal: Vec3 = AutoMovieHumanFootGeometry.cross(t.tangent, lateral);
  const up: Vec3 = dorsal[1] >= 0
    ? dorsal
    : AutoMovieHumanFootGeometry.scale(dorsal, -1);
  return {
    chain: name,
    root: t.cap - t.nail.root,
    edge: Math.max(0, t.cap - t.nail.edge),
    width: t.nail.width,
    dorsal: AutoMovieHumanFootGeometry.sided(up, sign),
  };
}
