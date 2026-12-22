import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { carryHandle } from "./carryHandle";
import { drawFloorCushion } from "./drawFloorCushion";

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;

/**
 * A rim from its flat face to the side: the share of the rounding below the
 * face and the share out from the flat. Authored as a quarter round.
 */
const RIM = [
  { down: 0, out: 0 },
  { down: 0.04, out: 0.28 },
  { down: 0.15, out: 0.53 },
  { down: 0.29, out: 0.71 },
  { down: 0.47, out: 0.85 },
  { down: 0.72, out: 0.96 },
  { down: 1, out: 1 },
] as const;

/** A round stuffed pouf with rounded rims and a carry handle. */
export function createPoufArchetype(
  params: AutoMovieArchetypeFloorCushion.IPoufParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  Dimension
> {
  const height = { dimension: "height" } as const;
  const edgeRadius = { dimension: "edgeRadius" } as const;
  const flat = sub<Dimension>(
    mul<Dimension>(0.5, { dimension: "diameter" }),
    edgeRadius,
  );
  const handle = carryHandle("#8a5433");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "pouf",
    draw: drawFloorCushion(params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          segments: 48,
          stations: [
            ...RIM.map(({ down, out }) => ({
              y: mul<Dimension>(down, edgeRadius),
              outer: add(flat, mul<Dimension>(out, edgeRadius)),
            })),
            ...[...RIM].reverse().map(({ down, out }) => ({
              y: sub<Dimension>(height, mul(down, edgeRadius)),
              outer: add(flat, mul<Dimension>(out, edgeRadius)),
            })),
          ],
        },
        color: "#b5764a",
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      handle.part,
    ],
    stands: true,
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "body",
          axes: "model",
          offset: { y: height, z: flat },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(2, flat),
        depth: mul(2, flat),
      },
      handle.site,
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
