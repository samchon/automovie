import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/** Roof and its supports, independently of the bonnet geometry. */
export function roofCarBody(
  builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>,
  l: Pick<ICarBodyLayout, "kind" | "half" | "firewall" | "back" | "top" | "belt" | "d">,
): void {
  const width: number = l.d.width!;
  builder.box(
    "roof",
    AutoMovieCoreVector3.create(width, 0.04, l.firewall - 0.35 - l.back),
    AutoMovieCoreVector3.create(
      0,
      l.top - 0.02,
      (l.firewall - 0.35 + l.back) / 2,
    ),
    { color: CAR_BODY_PAINT },
  );
  // The van walls and pickup cab partition already carry the roof.
  // A separate rear post at the van's inner door plane cuts into the leaf.
  const rearPosts: readonly (readonly [string, number, number, number])[] =
    l.kind === "van" || l.kind === "pickup"
      ? []
      : [
          ["pillar-rear-left", l.half - 0.03, l.back, l.back],
          ["pillar-rear-right", -l.half + 0.03, l.back, l.back],
        ];
  for (const [name, x, z0, z1] of [
    ["pillar-front-left", l.half - 0.03, l.firewall, l.firewall - 0.35],
    ["pillar-front-right", -l.half + 0.03, l.firewall, l.firewall - 0.35],
    ...rearPosts,
  ] as const)
    builder.rod(
      name,
      0.03,
      AutoMovieCoreVector3.create(x, l.belt, z0),
      AutoMovieCoreVector3.create(x, l.top - 0.04, z1),
      {
        color: CAR_BODY_PAINT,
      },
    );
}
