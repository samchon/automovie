import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../architecture/building/AutoMovieArchetypeStairs";
import type { IStairsChoices } from "./IStairsChoices";
import { STAIRS_CLEARANCE } from "./STAIRS_CLEARANCE";
import { STAIRS_EXTENSION } from "./STAIRS_EXTENSION";
import { STAIRS_LANDING } from "./STAIRS_LANDING";

/**
 * A step for each riser but the last, which rises onto the landing. Each nosing
 * is the front edge of its step.
 *
 * A rail runs above the nosing line from one tread before the first nosing to
 * the last, then level past it, with a post under each end. Its gripping top
 * stands `railHeight` above the nosings, so its axis lies the bar's radius over
 * the slope's cosine lower.
 */
export function declareStairs(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStairs.Dimension,
    IStairsChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStairs.Affordance,
  AutoMovieArchetypeStairs.Dimension
> {
  const { riser, tread, width, railHeight, railDiameter, steps, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStairs.Dimension, number>
    >;
  const { rail } = dimensions.choices;
  const landing: number = Math.min(width, STAIRS_LANDING);
  const radius: number = railDiameter / 2;
  const slant: number = Math.hypot(riser, tread);
  const axis: number = railHeight - (radius * slant) / tread;

  const parts: IAutoMovieModelElement[] = [];
  const connections: IAutoMovieModelConnection[] = [];
  const sites: IAutoMovieModelSite<AutoMovieArchetypeStairs.Affordance>[] = [];
  for (let k: number = 1; k <= steps; ++k) {
    const part: string = k === steps ? "landing" : `step-${k}`;
    parts.push({
      id: part,
      color: "#b9b4a8",
      shape: {
        type: "box",
        width,
        height: k * riser,
        depth: k === steps ? landing : tread,
      },
    });
    connections.push({
      parent:
        k === 1
          ? { part: null }
          : { part: `step-${k - 1}`, align: { y: "min", z: "max" } },
      child: { part, align: { y: "min", z: "min" } },
    });
    sites.push({
      id: `step${k}`,
      kind: "ledge",
      at: {
        part,
        align: { y: "max", z: "min" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
      },
      length: width,
    });
  }
  sites.push({
    id: "landing",
    kind: "surface",
    at: { part: "landing", align: { y: "max" } },
    width,
    depth: landing,
  });

  for (const { side, sign, edge } of [
    { side: "left", sign: 1, edge: "max" },
    { side: "right", sign: -1, edge: "min" },
  ] as const) {
    if (rail !== "both" && rail !== side) continue;
    const x: number = -sign * (STAIRS_CLEARANCE + radius);
    const foot = {
      part: "step-1",
      align: { x: edge, y: "min", z: "min" },
    } as const;
    const head = {
      part: "landing",
      align: { x: edge, y: "max", z: "min" },
    } as const;
    const low = { ...foot, offset: { x, y: axis, z: -tread } };
    const high = { ...head, offset: { x, y: axis } };
    const end = { ...head, offset: { x, y: axis, z: STAIRS_EXTENSION } };
    for (const [name, from, to] of [
      ["rail", low, high],
      ["rail-top", high, end],
      ["post-low", { ...foot, offset: { x, z: -tread } }, low],
      ["post-high", { ...head, offset: { x, z: STAIRS_EXTENSION } }, end],
    ] as const)
      parts.push({
        id: `${name}-${side}`,
        color: "#55595f",
        shape: { type: "strut", radius, from, to },
      });
    sites.push({
      id: `${side}Rail`,
      kind: "bar",
      symmetry: "round",
      at: {
        part: `rail-${side}`,
        axes: "model",
        facing: {
          out: { x: 0, y: tread, z: -riser },
          along: { x: 0, y: riser, z: tread },
        },
      },
      grip: "power",
      aperture: railDiameter,
      length: steps * slant,
    });
  }
  return {
    id,
    name: "stairs",
    dimensions,
    parts,
    connections,
    sites,
    physics: { mass: mass * steps, material: "composite", acoustic: "wood" },
  };
}
