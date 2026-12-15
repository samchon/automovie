import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { buildCartGear } from "./buildCartGear";

/**
 * Builds the Army's six-mule wagon: an open body on the running gear, and a
 * tongue.
 */
export function buildCartWagon(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  buildCartGear(builder, d, {
    track: d.track!,
    pole: d.poleLength!,
    tip: AutoMovieArchetypeCart.WAGON.drop,
    lock: AutoMovieArchetypeCart.WAGON.lock,
    spokes: [12, 14],
    surface: "steel",
  });
  const floor: number =
    d.wheelDiameter! / 2 + AutoMovieArchetypeCart.WAGON.bed;
  const length: number = d.length!;
  const width: number = d.width!;
  const depth: number = d.bedDepth!;
  const middle: number = d.wheelbase! / 2;
  builder.box(
    "bed-floor",
    AutoMovieCoreVector3.create(width, 0.04, length),
    AutoMovieCoreVector3.create(0, floor - 0.02, middle),
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    builder.box(
      `bed-${side}`,
      AutoMovieCoreVector3.create(AutoMovieArchetypeCart.BOARD, depth, length),
      AutoMovieCoreVector3.create(
        sign * (width / 2 + AutoMovieArchetypeCart.BOARD / 2),
        floor + depth / 2,
        middle,
      ),
      {
        color: AutoMovieArchetypeCart.COLORS.coachPaint,
      },
    );
  for (const [end, sign] of [
    ["front", 1],
    ["rear", -1],
  ] as const)
    builder.box(
      `bed-${end}`,
      AutoMovieCoreVector3.create(
        width + 2 * AutoMovieArchetypeCart.BOARD,
        depth,
        AutoMovieArchetypeCart.BOARD,
      ),
      AutoMovieCoreVector3.create(
        0,
        floor + depth / 2,
        middle + sign * (length / 2 + AutoMovieArchetypeCart.BOARD / 2),
      ),
      {
        color: AutoMovieArchetypeCart.COLORS.coachPaint,
      },
    );
  builder.affordance({
    id: "bed",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, floor, middle),
    ),
    extent: null,
    width,
    depth: length,
  });
}
