import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeDoubleScull } from "../../vehicles/AutoMovieArchetypeDoubleScull";
import { UP } from "../world-axes/UP";
import { DOUBLE_SCULL_CARBON } from "./DOUBLE_SCULL_CARBON";
import { DOUBLE_SCULL_PLATE } from "./DOUBLE_SCULL_PLATE";
import { DOUBLE_SCULL_SEAT } from "./DOUBLE_SCULL_SEAT";
import type { DoubleScullBuilder } from "./DoubleScullBuilder";
import { scullDoubleScull } from "./scullDoubleScull";

/**
 * Build one seat on two rails, the angled feet and a pair of articulated
 * sculls.
 */
export function stationDoubleScull(
  builder: DoubleScullBuilder,
  id: AutoMovieArchetypeDoubleScull.Station,
  at: number,
  oarLength: number,
): void {
  const slide: AutoMovieArchetypeDoubleScull.Affordance = `${id}Slide`;
  const coaster: string = `${id}-seat`;
  const front: number = at - DOUBLE_SCULL_SEAT.depth / 2;
  const railY: number = DOUBLE_SCULL_SEAT.y - 0.045;
  for (const side of [-1, 1])
    builder.box(
      `${id}-rail-${side}`,
      AutoMovieEngineVector3.create(
        0.023,
        0.035,
        DOUBLE_SCULL_SEAT.travel + DOUBLE_SCULL_SEAT.depth,
      ),
      AutoMovieEngineVector3.create(
        side * 0.105,
        railY,
        at + DOUBLE_SCULL_SEAT.travel / 2,
      ),
      { color: DOUBLE_SCULL_CARBON },
    );
  builder.box(
    coaster,
    AutoMovieEngineVector3.create(
      DOUBLE_SCULL_SEAT.width,
      0.03,
      DOUBLE_SCULL_SEAT.depth,
    ),
    AutoMovieEngineVector3.create(0, DOUBLE_SCULL_SEAT.y - 0.015, at),
    {
      color: DOUBLE_SCULL_CARBON,
    },
  );
  builder.affordance({
    id: slide,
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, railY, at),
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: DOUBLE_SCULL_SEAT.travel,
    parts: [coaster],
  });
  builder.affordance({
    id: `${id}Seat`,
    kind: "seat",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, DOUBLE_SCULL_SEAT.y, front),
      UP,
      AutoMovieEngineVector3.create(-1, 0, 0),
    ),
    extent: null,
    depth: DOUBLE_SCULL_SEAT.depth,
    width: DOUBLE_SCULL_SEAT.width,
    rides: slide,
    workingSeat: true,
  });
  const footRotation = AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.create(1, 0, 0),
)(
    DOUBLE_SCULL_PLATE.tilt,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    footRotation,
    UP,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    footRotation,
    AutoMovieEngineVector3.create(0, 0, -1),
  );
  for (const [side, sign] of [
    ["Left", -1],
    ["Right", 1],
  ] as const) {
    const name: `${AutoMovieArchetypeDoubleScull.Station}${typeof side}` = `${id}${side}`;
    const foot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * 0.067,
      -0.015,
      at - 0.47,
    );
    builder.box(
      `${name}-footplate`,
      AutoMovieEngineVector3.create(
        DOUBLE_SCULL_PLATE.width,
        0.024,
        DOUBLE_SCULL_PLATE.depth,
      ),
      foot,
      {
        color: DOUBLE_SCULL_CARBON,
        rotation: footRotation,
      },
    );
    builder.affordance({
      id: `${name}Foot`,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.add(
          foot,
          AutoMovieEngineVector3.scale(normal, 0.012),
        ),
        normal,
        along,
      ),
      extent: null,
      width: DOUBLE_SCULL_PLATE.width,
      depth: DOUBLE_SCULL_PLATE.depth,
    });
    scullDoubleScull(builder, name, at - 0.035, sign, oarLength);
  }
}
