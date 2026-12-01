import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCrowdBarrier } from "../AutoMovieArchetypeCrowdBarrier";
import { CrowdBarrierRecipe } from "./CrowdBarrierRecipe";
import { ObstacleDraw } from "./ObstacleDraw";

/*
 * A steel crowd barrier with feet, pickets and an accessible upper rail.
 *
 * The frame's drawn height, tube size and picket spacing place a grip on its
 * real upper rail. The object stands on Y = 0 and is approached from +Z.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createCrowdBarrier(
  params: AutoMovieArchetypeCrowdBarrier.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCrowdBarrier.Affordance,
  AutoMovieArchetypeCrowdBarrier.Dimension
> {
  const {
    builder,
    d,
  }: ObstacleDraw.IObstacle<AutoMovieArchetypeCrowdBarrier.Affordance> =
    ObstacleDraw.begin("crowdBarrier", "crowd barrier", "steel", params, seed);
  const length: number = d.length!;
  const height: number = d.height!;
  const r: number = d.tube! / 2;
  const z: number = CrowdBarrierRecipe.ESTIMATES.foot / 2;
  const rail: number = height - r;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = sign * (length / 2 - r);
    builder.rod(
      `foot-${side}`,
      r,
      AutoMovieEngineVector3.create(x, r, 0),
      AutoMovieEngineVector3.create(x, r, CrowdBarrierRecipe.ESTIMATES.foot),
      {
        color: "#a7abb0",
      },
    );
    builder.rod(
      `post-${side}`,
      r,
      AutoMovieEngineVector3.create(x, 2 * r, z),
      AutoMovieEngineVector3.create(x, rail, z),
      {
        color: "#a7abb0",
      },
    );
  }
  builder.rod(
    "rail-top",
    r,
    AutoMovieEngineVector3.create(-length / 2 + r, rail, z),
    AutoMovieEngineVector3.create(length / 2 - r, rail, z),
    {
      color: "#a7abb0",
    },
  );
  builder.rod(
    "rail-bottom",
    r,
    AutoMovieEngineVector3.create(
      -length / 2 + r,
      CrowdBarrierRecipe.ESTIMATES.bottomRail,
      z,
    ),
    AutoMovieEngineVector3.create(
      length / 2 - r,
      CrowdBarrierRecipe.ESTIMATES.bottomRail,
      z,
    ),
    { color: "#a7abb0" },
  );
  const span: number = length - 2 * d.tube!;
  const count: number = Math.floor(span / d.spacing!) - 1;
  for (let k: number = 1; k <= count; k++) {
    const x: number = -span / 2 + (span * k) / (count + 1);
    builder.rod(
      `picket-${k}`,
      CrowdBarrierRecipe.ESTIMATES.picket / 2,
      AutoMovieEngineVector3.create(
        x,
        CrowdBarrierRecipe.ESTIMATES.bottomRail,
        z,
      ),
      AutoMovieEngineVector3.create(x, rail, z),
      {
        color: "#a7abb0",
      },
    );
  }
  builder.affordance({
    id: "rail",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, rail, z),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: d.tube!,
    length: length - 2 * d.tube!,
  });
  return builder.build(d.mass!);
}
