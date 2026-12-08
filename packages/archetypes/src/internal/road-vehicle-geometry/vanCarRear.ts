import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { bulkheadCarBody } from "./bulkheadCarBody";

/**
 * A van's body behind its front doors: a bulkhead behind the seats, the cargo
 * floor, the side walls with the sliding door's opening on the kerb side, and
 * the rear doors.
 */
export function vanCarRear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  const width: number = l.d.width!;
  const bulkhead: number = bulkheadCarBody(l);
  const opening: number = l.d.sideDoorWidth!;
  const cargo: number = l.d.cargoFloor!;
  builder.box(
    "bulkhead",
    AutoMovieEngineVector3.create(width, l.top - l.floor, 0.04),
    AutoMovieEngineVector3.create(0, (l.top + l.floor) / 2, bulkhead + 0.02),
    {
      color: CAR_BODY_PAINT,
    },
  );
  builder.box(
    "cargo-floor",
    AutoMovieEngineVector3.create(width, cargo - l.floor, bulkhead - l.rear),
    AutoMovieEngineVector3.create(
      0,
      (cargo + l.floor) / 2,
      (bulkhead + l.rear) / 2,
    ),
    { color: CAR_BODY_PAINT },
  );
  builder.box(
    "rear-doors",
    AutoMovieEngineVector3.create(width, l.top - cargo, 0.04),
    AutoMovieEngineVector3.create(0, (l.top + cargo) / 2, l.rear + 0.02),
    { color: CAR_BODY_PAINT },
  );

  // The kerb side's wall leaves the sliding door's opening behind the bulkhead, the middle pillar; the driver's side is closed from the middle pillar back.
  const kerb: number = -l.side;
  for (const [name, x, from, to] of [
    ["side-driver", l.side * (l.half - 0.02), l.pillar, l.rear],
    ["side-kerb-rear", kerb * (l.half - 0.02), bulkhead - opening, l.rear],
  ] as const)
    builder.box(
      name,
      AutoMovieEngineVector3.create(0.04, l.top - l.floor, from - to),
      AutoMovieEngineVector3.create(
        x,
        (l.top + l.floor) / 2,
        (from + to) / 2,
      ),
      { color: CAR_BODY_PAINT },
    );
  builder.affordance({
    id: "cargo",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, cargo, (bulkhead + l.rear) / 2),
    ),
    extent: null,
    width: width - 0.08,
    depth: bulkhead - l.rear - 0.04,
  });
}
