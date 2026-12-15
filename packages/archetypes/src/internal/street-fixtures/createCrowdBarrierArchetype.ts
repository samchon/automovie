import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeCrowdBarrier } from "../../architecture/structure/AutoMovieArchetypeCrowdBarrier";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { beginObstacleDraw } from "../mounted-fixtures/beginObstacleDraw";
import { CROWD_BARRIER_ESTIMATES } from "./CROWD_BARRIER_ESTIMATES";

/** A steel crowd barrier with feet, pickets and an accessible upper rail. */
export function createCrowdBarrierArchetype(
  params: AutoMovieArchetypeCrowdBarrier.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCrowdBarrier.Affordance,
  AutoMovieArchetypeCrowdBarrier.Dimension
> {
  const admitted = beginObstacleDraw<AutoMovieArchetypeCrowdBarrier.Affordance>(
    "crowdBarrier",
    "crowd barrier",
    "steel",
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { builder, d } = admitted.value;
  const length: number = d.length!;
  const height: number = d.height!;
  const r: number = d.tube! / 2;
  const z: number = CROWD_BARRIER_ESTIMATES.foot / 2;
  const rail: number = height - r;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = sign * (length / 2 - r);
    builder.rod(
      `foot-${side}`,
      r,
      AutoMovieCoreVector3.create(x, r, 0),
      AutoMovieCoreVector3.create(x, r, CROWD_BARRIER_ESTIMATES.foot),
      {
        color: "#a7abb0",
      },
    );
    builder.rod(
      `post-${side}`,
      r,
      AutoMovieCoreVector3.create(x, 2 * r, z),
      AutoMovieCoreVector3.create(x, rail, z),
      {
        color: "#a7abb0",
      },
    );
  }
  builder.rod(
    "rail-top",
    r,
    AutoMovieCoreVector3.create(-length / 2 + r, rail, z),
    AutoMovieCoreVector3.create(length / 2 - r, rail, z),
    {
      color: "#a7abb0",
    },
  );
  builder.rod(
    "rail-bottom",
    r,
    AutoMovieCoreVector3.create(
      -length / 2 + r,
      CROWD_BARRIER_ESTIMATES.bottomRail,
      z,
    ),
    AutoMovieCoreVector3.create(
      length / 2 - r,
      CROWD_BARRIER_ESTIMATES.bottomRail,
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
      CROWD_BARRIER_ESTIMATES.picket / 2,
      AutoMovieCoreVector3.create(x, CROWD_BARRIER_ESTIMATES.bottomRail, z),
      AutoMovieCoreVector3.create(x, rail, z),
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
      AutoMovieCoreVector3.create(0, rail, z),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: d.tube!,
    length: length - 2 * d.tube!,
  });
  return { success: true, value: builder.build(d.mass!) };
}
