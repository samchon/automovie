import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { WasherDrum } from "../WasherDrum";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { DARK } from "./DARK";
import { METAL } from "./METAL";
import { sideHinge } from "./sideHinge";
import { WASHER_SWING } from "./WASHER_SWING";
import { rectangle } from "./rectangle";

/**
 * A front-loading washing machine: the body, a round door across it below the
 * control panel and hinged on its `-X` edge, a handle bar at the door's free
 * edge and the programme dial on the panel's `+X` side.
 *
 * The 160 degree door carries the handle at its free edge. Its opening and
 * stable drum floor remain fixed in the body.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function washingMachine(builder: Builder, d: Drawn): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const body: number = depth - ESTIMATES.door;
  const radius: number = d.door! / 2;
  const centre: number = height - ESTIMATES.panel - radius;
  WasherDrum(builder, width, height, body, centre);
  builder.rod(
    "door-ring",
    radius,
    AutoMovieEngineVector3.create(0, centre, body),
    AutoMovieEngineVector3.create(0, centre, depth),
    {
      color: "#c9ccd1",
    },
  );
  builder.rod(
    "door-handle",
    0.01,
    AutoMovieEngineVector3.create(radius - 0.04, centre - 0.05, depth + 0.01),
    AutoMovieEngineVector3.create(radius - 0.04, centre + 0.05, depth + 0.01),
    { color: DARK },
  );
  const dial: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    width / 2 - 0.1,
    height - ESTIMATES.panel / 2,
    body,
  );
  builder.rod(
    "dial",
    0.03,
    dial,
    AutoMovieEngineVector3.add(
      dial,
      AutoMovieEngineVector3.create(0, 0, 0.03),
    ),
    {
      color: METAL,
    },
  );
  builder.affordance({
    id: "door",
    kind: "hinge",
    frame: sideHinge(
      AutoMovieEngineVector3.create(-radius, centre, depth),
      -1,
    ),
    extent: null,
    travel: WASHER_SWING,
    parts: ["door-ring", "door-handle"],
  });
  builder.affordance({
    id: "doorHandle",
    kind: "handle",
    // The handle is a round bar wrapped alike from any side, like the fridge's.
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(radius - 0.04, centre, depth + 0.01),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    length: 0.1,
    aperture: 0.02,
    rides: "door",
  });
  builder.affordance({
    id: "top",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, depth / 2),
    ),
    extent: rectangle(width, depth),
  });
}
