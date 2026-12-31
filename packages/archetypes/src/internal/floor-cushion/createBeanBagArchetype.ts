import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { BEAN_BAG_SLUMP } from "./BEAN_BAG_SLUMP";
import { FLOOR_CUSHION_BUILD } from "./FLOOR_CUSHION_BUILD";
import { FLOOR_CUSHION_COLORS } from "./FLOOR_CUSHION_COLORS";
import { carryHandle } from "./carryHandle";
import { drawFloorCushion } from "./drawFloorCushion";

/**
 * A bean bag: a slumped round bag with a raised back bolster. With a `laden` outline the
 * channel `load` lets the bag, its `seat` and the bolster down from the empty one's.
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
  const radius = scaled<Dimension>(0.5, { dimension: "diameter" });
  const slump = params.slump ?? BEAN_BAG_SLUMP;
  const { laden } = params;
  const top = scaled<Dimension>(slump.at(-1)!.out, radius);
  const halfDepth = scaled<Dimension>(0.5, bolsterDepth);
  const colors = { ...FLOOR_CUSHION_COLORS.beanBag, ...params.colors };
  const { handleFree, back } = { ...FLOOR_CUSHION_BUILD, ...params.build };
  const handle = carryHandle(colors.handle, handleFree);
  const bag = (outline: readonly AutoMovieArchetypeFloorCushion.ISlump[]) =>
    ({
      type: "tube",
      stations: outline.map(({ up, out }) => ({
        y: scaled<Dimension>(up, height),
        outer: scaled<Dimension>(out, radius),
      })),
    }) as const;
  /** How far the seat goes down under its whole load. */
  const sunk = scaled<Dimension>(difference<Dimension>(1, laden?.at(-1)?.up ?? 1), height);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "bean bag",
    draw: drawFloorCushion(params, seed),
    parts: [
      {
        id: "body",
        shape: bag(slump),
        color: colors.cover,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      {
        id: "bolster",
        shape: {
          type: "ellipsoid",
          radii: { x: top, y: scaled(0.5, bolsterHeight), z: halfDepth },
        },
        color: colors.cover,
      },
      handle.part,
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: height, z: difference(halfDepth, radius) },
        },
        child: { part: "bolster" },
      },
    ],
    fits: [
      // The bolster's lower half blends into the top of the bag.
      { parts: ["body", "bolster"], depth: scaled(0.5, bolsterHeight) },
      // The carry handle's round ends are sewn into the bag's side.
      {
        parts: ["body", "handle"],
        depth: scaled(0.5, { dimension: "handleThickness" }),
      },
    ],
    ...(laden === undefined
      ? {}
      : {
          formings: [
            {
              id: "sitting",
              part: "body",
              by: { of: "load" },
              rows: [
                { at: 0 },
                {
                  at: 1,
                  shape: bag(laden),
                  sites: [
                    {
                      site: "seat",
                      at: { part: null, offset: { y: difference(height, sunk), z: top } },
                    },
                  ],
                },
              ],
            },
          ],
          joints: [
            {
              id: "bolsterSink" as const,
              kind: "slider" as const,
              at: {
                part: null,
                offset: { y: height },
                facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
              },
              travel: sunk,
              carries: ["bolster"],
              rides: null,
            },
          ],
          rig: {
            channels: [
              {
                id: "load",
                unit: "share" as const,
                range: { least: 0, most: 1 },
                rest: 0,
              },
            ],
            couplings: [
              {
                type: "table" as const,
                id: "settling",
                leader: { of: "load" },
                follower: { of: "bolsterSink" },
                rows: [
                  { leader: 0, follower: 0 },
                  { leader: 1, follower: sunk },
                ],
              },
            ],
          },
        }),
    stands: true,
    sites: touching([
      sitting({
        id: "seat",
        at: {
          part: "body",
          axes: "model",
          offset: { y: height, z: top },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(2, top),
        depth: difference(sum(top, radius), bolsterDepth),
      }),
      {
        id: "backBolster",
        // The compiler finds the sloping face; its frame looks up along +X.
        at: {
          part: "bolster",
          cast: {
            from: {
              part: null,
              offset: {
                y: sum<Dimension>(height, scaled(back, bolsterHeight)),
                z: radius,
              },
            },
            toward: { x: 0, y: 0, z: -1 },
            stop: "enter",
          },
          turn: { y: -90 },
        },
        width: top,
        depth: scaled(back, bolsterHeight),
      },
      handle.site,
    ]),
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;
