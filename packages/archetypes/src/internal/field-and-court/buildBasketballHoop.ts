import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import { BASKETBALL_HOOP_ARC_RODS } from "./BASKETBALL_HOOP_ARC_RODS";
import { BASKETBALL_HOOP_BOARD_BELOW_RING } from "./BASKETBALL_HOOP_BOARD_BELOW_RING";
import { BASKETBALL_HOOP_RING_RODS } from "./BASKETBALL_HOOP_RING_RODS";

/**
 * Build a basketball hoop: the backboard, the ring out from its face on a
 * bracket, the ring's top at the rule's height; `rim` is the ring's front, a
 * bar, `rimLeft` and `rimRight` the bars 45 degrees round from it on `+X` and
 * `-X`, and `board` the backboard's face.
 * Parameter builder: The goal builder to fill with the ring and board.
 * Parameter d: Dimensions in metres drawn from the basketball hoop bands.
 */
export function buildBasketballHoop(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGoal.Affordance,
    AutoMovieArchetypeGoal.Dimension
  >,
  d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>,
): void {
  const bottom: number = d.height! - BASKETBALL_HOOP_BOARD_BELOW_RING;
  const metal: number = d.bar!;
  const y: number = d.height! - metal / 2;
  const insideRadius: number = d.ring! / 2;
  const radius: number = insideRadius + metal / 2;
  const centre: number = d.offset! + insideRadius;
  builder.box(
    "backboard",
    AutoMovieEngineVector3.create(d.width!, d.board!, d.thickness!),
    AutoMovieEngineVector3.create(0, bottom + d.board! / 2, -d.thickness! / 2),
    { color: "#e8f1f5" },
  );
  builder.rod(
    "bracket",
    metal / 2,
    AutoMovieEngineVector3.create(0, y, 0),
    AutoMovieEngineVector3.create(0, y, d.offset!),
    {
      color: "#d9531e",
    },
  );

  // Each rod a tangent to the ring's circle at its middle, so the rods' middles lie on the circle.
  const step: number = (2 * Math.PI) / BASKETBALL_HOOP_RING_RODS;
  const corner: number = radius / Math.cos(step / 2);
  function at(angle: number): ReturnType<typeof AutoMovieEngineVector3.create> {
    return AutoMovieEngineVector3.create(
      corner * Math.sin(angle),
      y,
      centre + corner * Math.cos(angle),
    );
  }
  for (let k: number = 0; k < BASKETBALL_HOOP_RING_RODS; k++)
    builder.rod(
      `ring-${k + 1}`,
      metal / 2,
      at((k - 0.5) * step),
      at((k + 0.5) * step),
      {
        color: "#d9531e",
      },
    );
  // The front rod and the rods `ARC_RODS` round from it on either side, each
  // a bar on the metal's axis at its rod's middle, +Y out from the ring's
  // centre and +X along the tangent.
  for (const [id, k] of [
    ["rim", 0],
    ["rimLeft", BASKETBALL_HOOP_ARC_RODS],
    ["rimRight", -BASKETBALL_HOOP_ARC_RODS],
  ] as const) {
    const angle: number = k * step;
    builder.affordance({
      id,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          radius * Math.sin(angle),
          y,
          centre + radius * Math.cos(angle),
        ),
        AutoMovieEngineVector3.create(Math.sin(angle), 0, Math.cos(angle)),
        AutoMovieEngineVector3.create(Math.cos(angle), 0, -Math.sin(angle)),
      ),
      extent: null,
      grip: "hook",
      aperture: metal,
      length: 2 * radius * Math.tan(step / 2),
    });
  }
  builder.affordance({
    id: "board",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bottom + d.board! / 2, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: d.width!,
    depth: d.board!,
  });
  builder.affordance({
    id: "rimOpening",
    kind: "circular-aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, y, centre),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    radius: insideRadius,
  });
}
