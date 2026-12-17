import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * A sedan's or a hatchback's boot: its floor, walls and lid on a hinge with a
 * grip at its free edge, and the `load` surface on its floor.
 */
export function bootCarRear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d" | "back" | "rear" | "kind" | "belt" | "top" | "floor" | "half">,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const contacts: typeof builder | undefined = emission === "parts"
    ? undefined
    : builder;
  const width: number = l.d.width!;
  const length: number = l.back - l.rear;
  const middle: number = (l.back + l.rear) / 2;
  if (parts !== undefined) {
    const rim: number = l.kind === "sedan" ? l.belt : l.top - 0.04;
    parts.box(
      "boot",
      AutoMovieCoreVector3.create(width, 0.1, length),
      AutoMovieCoreVector3.create(0, l.floor + 0.05, middle),
      {
        color: CAR_BODY_PAINT,
      },
    );
    for (const [name, x] of [
      ["boot-left", l.half - 0.02],
      ["boot-right", -l.half + 0.02],
    ] as const)
      parts.box(
        name,
        AutoMovieCoreVector3.create(0.04, rim - l.floor - 0.1, length),
        AutoMovieCoreVector3.create(x, (rim + l.floor + 0.1) / 2, middle),
        { color: CAR_BODY_PAINT },
      );

    // A sedan's lid lies on the boot and lifts at its rear edge; a hatchback's tailgate stands at the back and swings up from the roof.
    if (l.kind === "sedan") {
      parts.box(
        "boot-back",
        AutoMovieCoreVector3.create(width, l.belt - l.floor - 0.1, 0.04),
        AutoMovieCoreVector3.create(
          0,
          (l.belt + l.floor + 0.1) / 2,
          l.rear + 0.02,
        ),
        { color: CAR_BODY_PAINT },
      );
      parts.box(
        "boot-lid",
        AutoMovieCoreVector3.create(width - 0.04, SEDAN_LID, length),
        AutoMovieCoreVector3.create(0, l.belt + SEDAN_LID / 2, middle),
        { color: CAR_BODY_PAINT },
      );
    } else {
      parts.box(
        "boot-roof",
        AutoMovieCoreVector3.create(width, 0.04, length),
        AutoMovieCoreVector3.create(0, l.top - 0.02, middle),
        {
          color: CAR_BODY_PAINT,
        },
      );
      parts.box(
        "boot-lid",
        AutoMovieCoreVector3.create(
          width - 0.04,
          l.top - 0.04 - (l.floor + 0.1),
          HATCH_LID,
        ),
        AutoMovieCoreVector3.create(
          0,
          (l.top - 0.04 + l.floor + 0.1) / 2,
          l.rear + HATCH_LID / 2,
        ),
        { color: CAR_BODY_PAINT },
      );
    }
  }
  contacts?.affordance({
    id: "boot",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      l.kind === "sedan"
        ? AutoMovieCoreVector3.create(0, l.belt + SEDAN_LID, l.back)
        : AutoMovieCoreVector3.create(0, l.top - 0.04, l.rear + HATCH_LID / 2),
      AutoMovieCoreVector3.create(1, 0, 0),
      l.kind === "sedan"
        ? AutoMovieCoreVector3.create(0, 0, -1)
        : AutoMovieCoreVector3.create(0, -1, 0),
    ),
    extent: null,
    travel: l.d.bootSwing!,
    parts: ["boot-lid"],
  });
  // The opener stands behind the car and hooks the lid's free edge at its middle on the side facing them: a sedan lid's rear edge, a hatchback tailgate's bottom edge on its outer face, since that edge rests on the boot's floor. The grip rides the hinge.
  contacts?.affordance({
    id: "bootGrip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      l.kind === "sedan"
        ? AutoMovieCoreVector3.create(0, l.belt + SEDAN_LID / 2, l.rear)
        : AutoMovieCoreVector3.create(0, l.floor + 0.1, l.rear),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "hook",
    aperture: l.kind === "sedan" ? SEDAN_LID : HATCH_LID,
    length: CAR_RECIPE_HANDLE.length,
    rides: "boot",
  });
  contacts?.affordance({
    id: "load",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, l.floor + 0.1, middle),
    ),
    extent: null,
    width: width - 0.08,
    depth: length - 0.04,
  });
}

/** A sedan's boot lid's thickness, metres. */
const SEDAN_LID: number = 0.03;

/** A hatchback's tailgate's thickness, metres. */
const HATCH_LID: number = 0.04;
