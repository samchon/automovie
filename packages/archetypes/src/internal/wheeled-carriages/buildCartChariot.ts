import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { buildCartWheelPair } from "./buildCartWheelPair";

/**
 * Builds a pair's chariot: a floor on the axle with a siding round its front,
 * and a pole rising from the axle to the yoke on the horses' withers.
 */
export function buildCartChariot(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const radius: number = d.wheelDiameter! / 2;
  const width: number = d.floorWidth!;
  const depth: number = d.floorDepth!;
  const floor: number = radius + 0.03;
  const rail: number = floor + d.railHeight!;
  builder.box(
    "floor",
    AutoMovieEngineVector3.create(width, 0.03, depth),
    AutoMovieEngineVector3.create(0, radius + 0.015, depth / 2),
    { color: AutoMovieArchetypeCart.COLORS.wood, density: 0.4 },
  );
  builder.box(
    "siding-front",
    AutoMovieEngineVector3.create(width, d.railHeight!, 0.02),
    AutoMovieEngineVector3.create(0, (floor + rail) / 2, depth),
    {
      color: AutoMovieArchetypeCart.COLORS.paint,
      density: 0.3,
    },
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    builder.box(
      `siding-${side}`,
      AutoMovieEngineVector3.create(0.02, d.railHeight!, depth),
      AutoMovieEngineVector3.create(
        (sign * width) / 2,
        (floor + rail) / 2,
        depth / 2,
      ),
      {
        color: AutoMovieArchetypeCart.COLORS.paint,
        density: 0.3,
      },
    );
  builder.rod(
    "rim",
    0.015,
    AutoMovieEngineVector3.create(-width / 2, rail, depth),
    AutoMovieEngineVector3.create(width / 2, rail, depth),
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );
  builder.affordance({
    id: "floor",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, floor, depth / 2),
    ),
    extent: null,
    width,
    depth,
  });
  builder.affordance({
    id: "rim",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, rail, depth),
    ),
    extent: null,
    grip: "power",
    aperture: 0.03,
    length: width,
  });
  const yoke: number = d.withersHeight!;
  const rise: number = yoke - radius;
  const reach: number = Math.sqrt(d.poleLength! ** 2 - rise ** 2);
  builder.rod(
    "pole",
    0.028,
    AutoMovieEngineVector3.create(0, radius, 0),
    AutoMovieEngineVector3.create(0, yoke, reach),
    {
      color: AutoMovieArchetypeCart.COLORS.wood,
    },
  );
  builder.affordance({
    id: "coupling",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, yoke, reach),
    ),
    extent: null,
  });
  buildCartWheelPair(builder, {
    track: d.track!,
    radius,
    spokes: 6,
    z: 0,
    prefix: "",
    spins: ["leftSpin", "rightSpin"],
  });
}
