import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { drawMachine } from "./drawMachine";

/**
 * The shelf, metres: its top 763 mm up, protruding 174 mm from the fascia (NCR
 * SS32 p. 9). Its thickness is an estimate.
 */
const SHELF = { top: 0.763, out: 0.174, thickness: 0.03 } as const;

/**
 * The No. 5 key on the centre line: its height from the base and depth from the
 * shelf's front (NCR SS32 pp. 14-15), metres.
 */
const KEY = { y: 0.786, depth: 0.089 } as const;

/**
 * The slots: heights from the base and depths from the shelf's front (NCR SS32
 * pp. 14-15), and how far each stands beside the No. 5 key, metres. NCR gives
 * straight distances from the key of 388, 152 and 472 mm at 2, 9 and 1 o'clock
 * on the front elevation (pp. 17-18).
 */
const SLOTS = [
  { id: "cardReader", x: 0.294168, y: 1.039, depth: 0.152 },
  { id: "cash", x: -0.147675, y: 0.822, depth: 0.152 },
  { id: "receipt", x: 0.295567, y: 1.154, depth: 0.17 },
] as const;

/**
 * The 15 in touchscreen: its height from the base (NCR SS32 pp. 14-15) and the
 * sides of its 381 mm diagonal at 4:3, the shape of a 1024 by 768 panel, metres.
 * NCR gives no aspect. It lies on the cabinet's front, though the real one is
 * recessed 244 mm behind the shelf's front.
 */
const SCREEN = { y: 1.126, width: 0.3048, height: 0.2286 } as const;

/**
 * A cash machine with a shelf, keypad button, card, cash and receipt sockets and
 * an exposed touchscreen.
 */
export function createAtmArchetype(
  params: AutoMovieArchetypeAtm.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeAtm.Affordance,
  AutoMovieArchetypeAtm.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMachine("atm", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const size = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeMachine.Dimension, number>
  >;
  const cabinet = declareServiceCabinet(size, "#b3202a");
  // A place `back` from the shelf's front edge, half the depth and the shelf out.
  const fromEdge = (back: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 0.5, powers: { depth: 1 } },
          { factor: SHELF.out - back },
        ],
      },
      { depth: size.depth },
    );
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeAtm.Affordance,
    AutoMovieArchetypeMachine.Dimension
  >({
    id: params.id,
    name: "cash machine",
    dimensions: dimensions.value,
    parts: [
      cabinet.part,
      {
        id: "shelf",
        shape: {
          type: "box",
          width: size.width,
          height: SHELF.thickness,
          depth: SHELF.out,
        },
        color: "#55595f",
      },
    ],
    connections: [
      cabinet.connection,
      {
        parent: {
          part: "cabinet",
          align: { y: "min", z: "max" },
          offset: { y: SHELF.top },
        },
        child: { part: "shelf", align: { y: "max", z: "min" } },
      },
    ],
    joints: [
      {
        id: "key5",
        kind: "button",
        at: {
          part: null,
          offset: { y: KEY.y, z: fromEdge(KEY.depth) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        carries: [],
      },
    ],
    sites: [
      ...cabinet.sites,
      ...SLOTS.map(
        ({
          id,
          x,
          y,
          depth,
        }): IAutoMovieModelSite<AutoMovieArchetypeAtm.Affordance> => ({
          id,
          kind: "socket",
          at: {
            part: null,
            offset: { x, y, z: fromEdge(depth) },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        }),
      ),
      {
        id: "screen",
        kind: "surface",
        at: {
          part: "cabinet",
          align: { y: "min", z: "max" },
          offset: { y: SCREEN.y },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: SCREEN.width,
        depth: SCREEN.height,
      },
    ],
    physics: { mass: size.mass, material: "composite", acoustic: "metal" },
  });
}
