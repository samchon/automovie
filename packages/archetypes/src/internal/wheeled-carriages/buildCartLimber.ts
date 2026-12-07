import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { UP } from "../world-axes/UP";
import type { ICartLimberChest } from "./ICartLimberChest";
import { buildCartWheelPair } from "./buildCartWheelPair";

/**
 * Builds an artillery limber on one axle: a frame carrying the ammunition
 * chest, a pole ahead and the pintle hook behind.
 */
export function buildCartLimber(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const radius: number = d.wheelDiameter! / 2;
  const rear: number = -AutoMovieArchetypeCart.LIMBER.rear;
  const front: number = rear + d.length!;
  const tip: number = front + d.poleLength!;
  const chest: ICartLimberChest = AutoMovieArchetypeCart.LIMBER.chest;
  const board: number = AutoMovieArchetypeCart.LIMBER.board;
  const width: number = chest.width + 2 * board;
  const across: number = chest.length + 2 * board;
  const base: number = radius + 0.08;
  const lid: number = base + chest.depth + 2 * board;
  builder.box(
    "frame",
    AutoMovieEngineVector3.create(0.5, 0.08, d.length!),
    AutoMovieEngineVector3.create(0, radius + 0.04, (rear + front) / 2),
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );
  builder.box(
    "chest",
    AutoMovieEngineVector3.create(across, lid - base - board, width),
    AutoMovieEngineVector3.create(0, (base + lid - board) / 2, 0),
    { color: AutoMovieArchetypeCart.COLORS.paint },
  );
  builder.box(
    "chest-lid",
    AutoMovieEngineVector3.create(across, board, width),
    AutoMovieEngineVector3.create(0, lid - board / 2, 0),
    { color: AutoMovieArchetypeCart.COLORS.paint, density: 0.5 },
  );
  builder.affordance({
    id: "chest",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, lid, -width / 2),
      AutoMovieEngineVector3.create(-1, 0, 0),
      UP,
    ),
    extent: null,
    travel: 90,
    parts: ["chest-lid"],
  });
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, lid, width / 2),
    ),
    extent: null,
    depth: width,
    width: across,
  });
  builder.rod(
    "pole",
    0.04,
    AutoMovieEngineVector3.create(0, radius + 0.04, front),
    AutoMovieEngineVector3.create(0, radius + 0.04, tip),
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );
  builder.affordance({
    id: "coupling",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, radius + 0.04, tip),
    ),
    extent: null,
  });
  const pintle: number = AutoMovieArchetypeCart.LIMBER.pintle;
  builder.rod(
    "pintle",
    0.02,
    AutoMovieEngineVector3.create(0, pintle, rear),
    AutoMovieEngineVector3.create(0, pintle, rear - 0.1),
    {
      color: AutoMovieArchetypeCart.COLORS.metal,
    },
  );
  builder.affordance({
    id: "pintle",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, pintle, rear - 0.08),
    ),
    extent: null,
  });
  buildCartWheelPair(builder, {
    track: d.track!,
    radius,
    spokes: 12,
    z: 0,
    prefix: "",
    spins: ["leftSpin", "rightSpin"],
  });
}
