import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { buildCartWheelPair } from "./buildCartWheelPair";
import { UP } from "../world-axes/UP";

/**
 * Builds a runner's rickshaw: a seat over the axle, a footboard ahead of it,
 * and two shafts reaching forward to the runner's hands.
 */
export function buildCartRickshaw(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const radius: number = d.wheelDiameter! / 2;
  const track: number = d.width! - AutoMovieArchetypeUnits.INCH;
  const half: number = AutoMovieArchetypeCart.RICKSHAW_SEAT_WIDTH / 2;
  const front: number = 0.2;
  const board: number = front + AutoMovieArchetypeCart.RICKSHAW_FOOTBOARD;
  const tip: number = d.length! - radius;
  const grip: number = d.gripHeight!;
  builder.box(
    "floor",
    AutoMovieEngineVector3.create(2 * half, 0.04, board + 0.25),
    AutoMovieEngineVector3.create(0, radius + 0.02, (board - 0.25) / 2),
    {
      color: AutoMovieArchetypeCart.COLORS.paint,
    },
  );
  builder.box(
    "seat-box",
    AutoMovieEngineVector3.create(
      2 * half,
      AutoMovieArchetypeCart.RICKSHAW_SEAT - 0.05 - radius,
      0.45,
    ),
    AutoMovieEngineVector3.create(
      0,
      (AutoMovieArchetypeCart.RICKSHAW_SEAT - 0.05 + radius) / 2,
      front - 0.225,
    ),
    {
      color: AutoMovieArchetypeCart.COLORS.paint,
    },
  );
  builder.box(
    "cushion",
    AutoMovieEngineVector3.create(2 * half, 0.05, 0.45),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeCart.RICKSHAW_SEAT - 0.025,
      front - 0.225,
    ),
    { color: AutoMovieArchetypeCart.COLORS.cloth, density: 0.2 },
  );
  builder.box(
    "backrest",
    AutoMovieEngineVector3.create(2 * half, 0.45, 0.05),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeCart.RICKSHAW_SEAT + 0.225,
      front - 0.475,
    ),
    { color: AutoMovieArchetypeCart.COLORS.cloth, density: 0.2 },
  );
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeCart.RICKSHAW_SEAT,
        front,
      ),
    ),
    extent: null,
    depth: 0.45,
    width: 2 * half,
    back: 0.45,
  });
  builder.affordance({
    id: "footboard",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, radius + 0.04, (front + board) / 2),
    ),
    extent: null,
    width: 2 * half,
    depth: board - front,
  });
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = (sign * AutoMovieArchetypeCart.RICKSHAW_SHAFTS) / 2;
    builder.rod(
      `shaft-${side}`,
      AutoMovieArchetypeCart.SHAFT_RADIUS,
      AutoMovieEngineVector3.create(x, grip, board),
      AutoMovieEngineVector3.create(x, grip, tip),
      {
        color: AutoMovieArchetypeCart.COLORS.wood,
      },
    );
    builder.rod(
      `strut-${side}`,
      AutoMovieArchetypeCart.SHAFT_RADIUS,
      AutoMovieEngineVector3.create(sign * half, radius + 0.04, board),
      AutoMovieEngineVector3.create(x, grip, board),
      { color: AutoMovieArchetypeCart.COLORS.wood },
    );
    builder.affordance({
      id: `${side}Shaft`,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x,
          grip,
          tip - AutoMovieArchetypeCart.RICKSHAW_HOLD / 2,
        ),
        UP,
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * AutoMovieArchetypeCart.SHAFT_RADIUS,
      length: AutoMovieArchetypeCart.RICKSHAW_HOLD,
    });
  }
  builder.affordance({
    id: "coupling",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        grip,
        tip - AutoMovieArchetypeCart.RICKSHAW_HOLD / 2,
      ),
    ),
    extent: null,
  });
  buildCartWheelPair(builder, {
    track: track,
    radius,
    spokes: 12,
    z: 0,
    prefix: "",
    spins: ["leftSpin", "rightSpin"],
  });
}
