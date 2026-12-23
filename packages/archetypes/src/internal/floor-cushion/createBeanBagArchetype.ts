import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { BEAN_BAG_TOP } from "./BEAN_BAG_TOP";
import { carryHandle } from "./carryHandle";
import { drawFloorCushion } from "./drawFloorCushion";

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;

/**
 * The slumped bag from the floor to its top: the share of the height and the
 * share of the largest radius. Authored; the filling bulges below half height.
 *
 * @todo A filled bag takes this shape by its own weight. The compiler has no
 * cloth shell that settles round a loose filling of a stated volume and density;
 * one replaces this table, so that a half-empty bag sags further than a full one.
 */
const SLUMP = [
  { up: 0, out: 0.8 },
  { up: 0.06, out: 0.9 },
  { up: 0.2, out: 0.98 },
  { up: 0.42, out: 1 },
  { up: 0.62, out: 0.97 },
  { up: 0.8, out: 0.88 },
  { up: 0.92, out: 0.77 },
  { up: 1, out: BEAN_BAG_TOP },
] as const;

/** Place of the back's contact, as a share of the bolster above the seat. */
const BACK = 0.25;

/** A bean bag: a slumped round bag with a raised back bolster. */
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
  const top = mul<Dimension>(BEAN_BAG_TOP, radius);
  const halfDepth = mul<Dimension>(0.5, bolsterDepth);
  const handle = carryHandle("#2c5068");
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
          stations: SLUMP.map(({ up, out }) => ({
            y: mul<Dimension>(up, height),
            outer: mul<Dimension>(out, radius),
          })),
        },
        color: "#3f6f8f",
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
        color: "#3f6f8f",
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
    sites: [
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
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
