import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * A sedan's or a hatchback's boot: its floor, walls and lid on a hinge, and
 * the `load` surface on its floor.
 */
export function bootCarRear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  const width: number = l.d.width!;
  const length: number = l.back - l.rear;
  const middle: number = (l.back + l.rear) / 2;
  const rim: number = l.kind === "sedan" ? l.belt : l.top - 0.04;
  builder.box(
    "boot",
    AutoMovieEngineVector3.create(width, 0.1, length),
    AutoMovieEngineVector3.create(0, l.floor + 0.05, middle),
    {
      color: CAR_BODY_PAINT,
    },
  );
  for (const [name, x] of [
    ["boot-left", l.half - 0.02],
    ["boot-right", -l.half + 0.02],
  ] as const)
    builder.box(
      name,
      AutoMovieEngineVector3.create(0.04, rim - l.floor - 0.1, length),
      AutoMovieEngineVector3.create(x, (rim + l.floor + 0.1) / 2, middle),
      { color: CAR_BODY_PAINT },
    );

  // A sedan's lid lies on the boot and lifts at its rear edge; a hatchback's tailgate stands at the back and swings up from the roof.
  if (l.kind === "sedan") {
    builder.box(
      "boot-back",
      AutoMovieEngineVector3.create(width, l.belt - l.floor - 0.1, 0.04),
      AutoMovieEngineVector3.create(
        0,
        (l.belt + l.floor + 0.1) / 2,
        l.rear + 0.02,
      ),
      { color: CAR_BODY_PAINT },
    );
    builder.box(
      "boot-lid",
      AutoMovieEngineVector3.create(width - 0.04, 0.03, length),
      AutoMovieEngineVector3.create(0, l.belt + 0.015, middle),
      { color: CAR_BODY_PAINT },
    );
  } else {
    builder.box(
      "boot-roof",
      AutoMovieEngineVector3.create(width, 0.04, length),
      AutoMovieEngineVector3.create(0, l.top - 0.02, middle),
      {
        color: CAR_BODY_PAINT,
      },
    );
    builder.box(
      "boot-lid",
      AutoMovieEngineVector3.create(
        width - 0.04,
        l.top - 0.04 - (l.floor + 0.1),
        0.04,
      ),
      AutoMovieEngineVector3.create(
        0,
        (l.top - 0.04 + l.floor + 0.1) / 2,
        l.rear + 0.02,
      ),
      { color: CAR_BODY_PAINT },
    );
  }
  builder.affordance({
    id: "boot",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      l.kind === "sedan"
        ? AutoMovieEngineVector3.create(0, l.belt + 0.03, l.back)
        : AutoMovieEngineVector3.create(0, l.top - 0.04, l.rear + 0.02),
      AutoMovieEngineVector3.create(1, 0, 0),
      l.kind === "sedan"
        ? AutoMovieEngineVector3.create(0, 0, -1)
        : AutoMovieEngineVector3.create(0, -1, 0),
    ),
    extent: null,
    travel: l.d.bootSwing!,
    parts: ["boot-lid"],
  });
  builder.affordance({
    id: "load",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, l.floor + 0.1, middle),
    ),
    extent: null,
    width: width - 0.08,
    depth: length - 0.04,
  });
}
