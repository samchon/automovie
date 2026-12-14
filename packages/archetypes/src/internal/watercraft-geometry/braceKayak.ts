import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeKayak } from "../../vehicles/AutoMovieArchetypeKayak";
import { UP } from "../world-axes/UP";
import { KAYAK_FLOOR } from "./KAYAK_FLOOR";
import { KAYAK_POLYMER } from "./KAYAK_POLYMER";
import type { KayakBuilder } from "./KayakBuilder";

/**
 * Put one footbrace inside the coaming: a plate pitched 70 degrees back from
 * level, 0.16 m off the centreline, and the foot contact on its face.
 *
 * @param sign 1 for the left brace, -1 for the right.
 */
export function braceKayak(
  builder: KayakBuilder,
  id: AutoMovieArchetypeKayak.Brace,
  sign: number,
): void {
  const at: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sign * 0.16,
    KAYAK_FLOOR + 0.125,
    0.53,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.create(1, 0, 0),
  )(-70);
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    UP,
  );
  const toes: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    AutoMovieCoreVector3.create(0, 0, 1),
  );
  builder.box(
    `${id}-plate`,
    AutoMovieCoreVector3.create(0.105, 0.024, 0.21),
    at,
    {
      color: KAYAK_POLYMER,
      rotation,
    },
  );
  builder.affordance({
    id,
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.add(
        at,
        AutoMovieCoreVector3.scale(normal, 0.012),
      ),
      normal,
      toes,
    ),
    extent: null,
    width: 0.21,
    depth: 0.105,
  });
}
