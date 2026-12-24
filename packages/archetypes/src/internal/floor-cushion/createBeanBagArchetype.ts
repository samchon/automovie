import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BEAN_BAG_SLUMP } from "./BEAN_BAG_SLUMP";
import { FLOOR_CUSHION_COLORS } from "./FLOOR_CUSHION_COLORS";
import { carryHandle } from "./carryHandle";
import { drawFloorCushion } from "./drawFloorCushion";

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;

/** Place of the back's contact, as a share of the bolster above the seat. */
const BACK = 0.25;

/**
 * A bean bag: a slumped round bag with a raised back bolster.
 *
 * @todo A filled bag takes its shape by its own weight. The compiler has no
 *   cloth shell that settles round a loose filling of a stated volume and density;
 *   one replaces the stated profile, so that a half-empty bag sags further than a
 *   full one.
 */
export function createBeanBagArchetype(
  params: AutoMovieArchetypeFloorCushion.IBeanBagParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  Dimension
> {
  const height = { dimension: "height" } as const;
  const bolsterHeight = { dimension: "bolsterHeight" } as const;
  const bolsterDepth = { dimension: "bolsterDepth" } as const;
  const radius = mul<Dimension>(0.5, { dimension: "diameter" });
  const slump = params.slump ?? BEAN_BAG_SLUMP;
  const top = mul<Dimension>(slump.at(-1)!.out, radius);
  const halfDepth = mul<Dimension>(0.5, bolsterDepth);
  const colors = { ...FLOOR_CUSHION_COLORS.beanBag, ...params.colors };
  const handle = carryHandle(colors.handle);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "bean bag",
    draw: drawFloorCushion(params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          segments: 48,
          stations: slump.map(({ up, out }) => ({
            y: mul<Dimension>(up, height),
            outer: mul<Dimension>(out, radius),
          })),
        },
        color: colors.cover,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      {
        id: "bolster",
        shape: {
          type: "ellipsoid",
          radii: { x: top, y: mul(0.5, bolsterHeight), z: halfDepth },
          latitudes: 16,
          longitudes: 32,
        },
        color: colors.cover,
      },
      handle.part,
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: height, z: sub(halfDepth, radius) },
        },
        child: { part: "bolster" },
      },
    ],
    stands: true,
    sites: touching([
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "body",
          axes: "model",
          offset: { y: height, z: top },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(2, top),
        depth: sub(add(top, radius), bolsterDepth),
      },
      {
        id: "backBolster",
        kind: "surface",
        // The compiler finds the sloping face; its frame looks up along +X.
        at: {
          part: "bolster",
          cast: {
            from: {
              part: null,
              offset: {
                y: add<Dimension>(height, mul(BACK, bolsterHeight)),
                z: radius,
              },
            },
            toward: { x: 0, y: 0, z: -1 },
            stop: "enter",
          },
          turn: { y: -90 },
        },
        width: top,
        depth: mul(BACK, bolsterHeight),
      },
      handle.site,
    ]),
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
