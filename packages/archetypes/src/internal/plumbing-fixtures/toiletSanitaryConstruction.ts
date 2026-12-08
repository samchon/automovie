import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { SANITARY_CONSTRUCTION_CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_ESTIMATES } from "./SANITARY_CONSTRUCTION_ESTIMATES";
import { SANITARY_CONSTRUCTION_LIFT } from "./SANITARY_CONSTRUCTION_LIFT";
import type { SanitaryConstructionBuilder } from "./SanitaryConstructionBuilder";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";

/**
 * A close-coupled toilet: the bowl as one block up to the seat ring, the
 * ring, the lid standing open on its hinge at the seat holes, and the tank 19
 * mm off the wall as the maker's sheet sets it.
 *
 * The lid's hinge turns about `+X`, so its quarter-turn travel lays the
 * standing lid forward onto the ring. The trip lever is not drawn: the sheet
 * does not place it.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function toiletSanitaryConstruction(builder: SanitaryConstructionBuilder, d: SanitaryConstructionDrawn): void {
  const seat: number = d.seat!;
  const width: number = d.width!;
  const front: number = d.length!;
  const hinge: number = front - d.seatDepth!;
  const tankBack: number = 0.019;
  const tankFront: number = tankBack + d.tankDepth!;
  const bowlTop: number = seat - SANITARY_CONSTRUCTION_ESTIMATES.ring;
  builder.box(
    "bowl",
    AutoMovieEngineVector3.create(width, bowlTop, front - tankBack),
    AutoMovieEngineVector3.create(0, bowlTop / 2, (front + tankBack) / 2),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );
  builder.box(
    "ring",
    AutoMovieEngineVector3.create(
      width,
      SANITARY_CONSTRUCTION_ESTIMATES.ring,
      d.seatDepth!,
    ),
    AutoMovieEngineVector3.create(
      0,
      seat - SANITARY_CONSTRUCTION_ESTIMATES.ring / 2,
      (front + hinge) / 2,
    ),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );

  // The lid stands open, upright on the hinge line just in front of the tank, and its travel lays it on the ring.
  builder.box(
    "lid",
    AutoMovieEngineVector3.create(
      width,
      d.seatDepth!,
      SANITARY_CONSTRUCTION_ESTIMATES.lid,
    ),
    AutoMovieEngineVector3.create(
      0,
      seat + d.seatDepth! / 2,
      hinge - SANITARY_CONSTRUCTION_ESTIMATES.lid / 2,
    ),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );
  builder.box(
    "tank",
    AutoMovieEngineVector3.create(
      d.tankWidth!,
      d.tankTop! - bowlTop,
      d.tankDepth!,
    ),
    AutoMovieEngineVector3.create(
      0,
      (d.tankTop! + bowlTop) / 2,
      (tankBack + tankFront) / 2,
    ),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, seat, front),
    ),
    extent: null,
    width,
    depth: d.seatDepth!,
  });
  builder.affordance({
    id: "lid",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, seat, hinge),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: SANITARY_CONSTRUCTION_LIFT,
    parts: ["lid"],
  });
}
