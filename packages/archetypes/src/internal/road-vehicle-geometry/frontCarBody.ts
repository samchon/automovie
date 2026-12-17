import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BODY_BUMPER } from "./CAR_BODY_BUMPER";
import { CAR_BODY_LEADING } from "./CAR_BODY_LEADING";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/** Floor, bumper and bonnet in model space. */
export function frontCarBody(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d" | "front" | "rear" | "floor" | "belt" | "firewall">,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const contacts: typeof builder | undefined = emission === "parts"
    ? undefined
    : builder;
  const width: number = l.d.width!;
  parts?.box(
    "floor",
    AutoMovieCoreVector3.create(width, 0.12, l.front - l.rear),
    AutoMovieCoreVector3.create(0, l.floor - 0.06, (l.front + l.rear) / 2),
    { color: CAR_BODY_PAINT },
  );
  // The front in profile: the bumper's face up to `BUMPER`, the bonnet's
  // leading edge as far below the belt as a sedan's `LEADING` sits below
  // its belt, and the bonnet rising from it to the belt at the
  // windscreen's foot.
  const lead: number =
    l.belt - (CAR_RECIPE_ROCKER + CAR_RECIPE_BELT - CAR_BODY_LEADING);
  const x: number = width / 2;
  parts?.box(
    "bumper",
    AutoMovieCoreVector3.create(width, CAR_BODY_BUMPER - l.floor, 0.12),
    AutoMovieCoreVector3.create(
      0,
      (CAR_BODY_BUMPER + l.floor) / 2,
      l.front - 0.06,
    ),
    { color: CAR_BODY_PAINT },
  );
  parts?.convex(
    "bonnet",
    [
      AutoMovieCoreVector3.create(-x, l.floor, l.front - 0.12),
      AutoMovieCoreVector3.create(x, l.floor, l.front - 0.12),
      AutoMovieCoreVector3.create(-x, lead, l.front),
      AutoMovieCoreVector3.create(x, lead, l.front),
      AutoMovieCoreVector3.create(-x, l.floor, l.firewall),
      AutoMovieCoreVector3.create(x, l.floor, l.firewall),
      AutoMovieCoreVector3.create(-x, l.belt, l.firewall),
      AutoMovieCoreVector3.create(x, l.belt, l.firewall),
    ],
    undefined,
    { color: CAR_BODY_PAINT },
  );
  // The lid's vertices about its own centre, so its frame is its middle
  // and the hinge turns it about its rear edge.
  const lid: number = 0.03;
  if (parts !== undefined) {
    const middle: IAutoMovieVector3 = AutoMovieCoreVector3.create(
      0,
      (lead + l.belt + lid) / 2,
      (l.front + l.firewall) / 2,
    );
    parts.convex(
      "bonnet-lid",
      [
        AutoMovieCoreVector3.create(-x + 0.02, lead, l.front),
        AutoMovieCoreVector3.create(x - 0.02, lead, l.front),
        AutoMovieCoreVector3.create(-x + 0.02, lead + lid, l.front),
        AutoMovieCoreVector3.create(x - 0.02, lead + lid, l.front),
        AutoMovieCoreVector3.create(-x + 0.02, l.belt, l.firewall),
        AutoMovieCoreVector3.create(x - 0.02, l.belt, l.firewall),
        AutoMovieCoreVector3.create(-x + 0.02, l.belt + lid, l.firewall),
        AutoMovieCoreVector3.create(x - 0.02, l.belt + lid, l.firewall),
      ].map(
        (point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieCoreVector3.subtract(point, middle),
      ),
      middle,
      { color: CAR_BODY_PAINT },
    );
  }
  contacts?.affordance({
    id: "bonnet",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, l.belt + 0.03, l.firewall),
      AutoMovieCoreVector3.create(-1, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: l.d.bonnetSwing!,
    parts: ["bonnet-lid"],
  });
  // The opener stands ahead of the car and hooks the lid's leading edge at its middle; the grip rides the hinge.
  contacts?.affordance({
    id: "bonnetGrip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, lead + lid / 2, l.front),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "hook",
    aperture: lid,
    length: CAR_RECIPE_HANDLE.length,
    rides: "bonnet",
  });
}
