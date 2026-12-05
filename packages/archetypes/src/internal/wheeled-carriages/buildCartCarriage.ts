import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { buildCartGear } from "./buildCartGear";

/**
 * Builds a brougham: a closed body behind a driver's box, on the running gear
 * with a pole.
 */
export function buildCartCarriage(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const track: number = d.width! - AutoMovieArchetypeCart.CARRIAGE.hubs;
  const wheelbase: number = d.wheelbase!;
  const front: number = d.frontWheelDiameter! / 2;
  buildCartGear(builder, d, {
    track,
    pole: AutoMovieArchetypeCart.CARRIAGE.pole,
    tip: front,
    lock: AutoMovieArchetypeCart.CARRIAGE.lock,
    spokes: [12, 12],
  });

  // The body: from the rear to behind the front wheels' reach, between the rear wheels.
  const rear: number = wheelbase / 2 - d.length! / 2;
  const ahead: number = wheelbase - front - 0.05;
  const half: number = track / 2 - 0.15;
  const top: number = d.height!;
  const length: number = ahead - rear;
  const middle: number = (rear + ahead) / 2;
  builder.box(
    "body-floor",
    AutoMovieEngineVector3.create(2 * half, 0.05, length),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeCart.CARRIAGE.floor - 0.025,
      middle,
    ),
    { color: AutoMovieArchetypeCart.COLORS.coachPaint },
  );
  builder.box(
    "body-roof",
    AutoMovieEngineVector3.create(2 * half, 0.05, length),
    AutoMovieEngineVector3.create(0, top - 0.025, middle),
    { color: AutoMovieArchetypeCart.COLORS.coachPaint },
  );
  for (const [end, z] of [
    ["back", rear],
    ["front", ahead],
  ] as const)
    builder.box(
      `body-${end}`,
      AutoMovieEngineVector3.create(
        2 * half,
        top - AutoMovieArchetypeCart.CARRIAGE.floor,
        0.04,
      ),
      AutoMovieEngineVector3.create(
        0,
        (top + AutoMovieArchetypeCart.CARRIAGE.floor) / 2,
        z,
      ),
      { color: AutoMovieArchetypeCart.COLORS.coachPaint },
    );
  const hinge: number =
    middle + AutoMovieArchetypeCart.CARRIAGE.door.width / 2;
  const latch: number =
    middle - AutoMovieArchetypeCart.CARRIAGE.door.width / 2;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = sign * half;
    for (const [panel, z0, z1] of [
      ["front", hinge, ahead],
      ["back", rear, latch],
    ] as const)
      builder.box(
        `body-${side}-${panel}`,
        AutoMovieEngineVector3.create(
          0.04,
          top - AutoMovieArchetypeCart.CARRIAGE.floor,
          z1 - z0,
        ),
        AutoMovieEngineVector3.create(
          x,
          (top + AutoMovieArchetypeCart.CARRIAGE.floor) / 2,
          (z0 + z1) / 2,
        ),
        {
          color: AutoMovieArchetypeCart.COLORS.coachPaint,
        },
      );
    const leaf: string = `door-${side}`;
    builder.box(
      leaf,
      AutoMovieEngineVector3.create(
        0.04,
        AutoMovieArchetypeCart.CARRIAGE.door.height,
        AutoMovieArchetypeCart.CARRIAGE.door.width,
      ),
      AutoMovieEngineVector3.create(
        x,
        AutoMovieArchetypeCart.CARRIAGE.floor +
          AutoMovieArchetypeCart.CARRIAGE.door.height / 2,
        middle,
      ),
      { color: AutoMovieArchetypeCart.COLORS.coachPaint },
    );
    builder.affordance({
      id: `${side}Door`,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeCart.CARRIAGE.floor +
            AutoMovieArchetypeCart.CARRIAGE.door.height / 2,
          hinge,
        ),
        AutoMovieEngineVector3.create(0, -sign, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
      ),
      extent: null,
      travel: AutoMovieArchetypeCart.CARRIAGE.door.swing,
      parts: [leaf],
    });
    builder.affordance({
      id: `${side}Aperture`,
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeCart.CARRIAGE.floor,
          middle,
        ),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, sign),
      ),
      extent: null,
      width: AutoMovieArchetypeCart.CARRIAGE.door.width,
      height: AutoMovieArchetypeCart.CARRIAGE.door.height,
    });
  }

  // The seat across the body's back, and the driver's box over the front axle.
  const seat: number =
    AutoMovieArchetypeCart.CARRIAGE.floor + AutoMovieArchetypeCart.CARRIAGE.seat;
  builder.box(
    "seat",
    AutoMovieEngineVector3.create(
      2 * half - 0.1,
      AutoMovieArchetypeCart.CARRIAGE.seat,
      0.5,
    ),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeCart.CARRIAGE.floor +
        AutoMovieArchetypeCart.CARRIAGE.seat / 2,
      rear + 0.3,
    ),
    { color: AutoMovieArchetypeCart.COLORS.cloth, density: 0.2 },
  );
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, seat, rear + 0.55),
    ),
    extent: null,
    depth: 0.5,
    width: 2 * half - 0.1,
    back: top - seat - 0.2,
  });
  builder.box(
    "box",
    AutoMovieEngineVector3.create(1, 0.3, 0.45),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeCart.CARRIAGE.box - 0.15,
      wheelbase,
    ),
    {
      color: AutoMovieArchetypeCart.COLORS.coachPaint,
    },
  );
  builder.affordance({
    id: "box",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeCart.CARRIAGE.box,
        wheelbase + 0.225,
      ),
    ),
    extent: null,
    depth: 0.45,
    width: 1,
  });

  // The box driver's two rein hand stations, ahead of the box's front edge at ANSUR II's elbow rest height above it, `BOX_HANDS` apart and ahead, provisional; a team's reins run from the bits to them.
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    builder.affordance({
      id: `${side}LineGrip`,
      kind: "rein",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          (sign * AutoMovieArchetypeCart.BOX_HANDS.apart) / 2,
          AutoMovieArchetypeCart.CARRIAGE.box +
            AutoMovieArchetypeCart.REST.elbow,
          wheelbase + 0.225 + AutoMovieArchetypeCart.BOX_HANDS.ahead,
        ),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypeCart.LINE,
    });
}
