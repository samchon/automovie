import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { LARIAT_COIL_SLACK } from "./LARIAT_COIL_SLACK";
import { LARIAT_SEGMENTS } from "./LARIAT_SEGMENTS";

/**
 * A loop, the hondo it runs through at its +Z point, the spoke to the swinging
 * hand and, beyond the hand, the rest of the rope wound in coils.
 */
export function declareLariat(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeLariat.Dimension>,
  params: AutoMovieArchetypeLariat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLariat.Affordance,
  AutoMovieArchetypeLariat.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const loop = { dimension: "loop" } as const;
  const spoke = { dimension: "spoke" } as const;
  const mass = { dimension: "mass" } as const;
  const rope: string = "#c9b48a";
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  const eye = ({ operator: "*", left: loop, right: 1 / 2 } as const);
  const rim = { part: "loop", align: { z: "max" } } as const;
  /** A hole or a span as a multiple of the rope's diameter. */
  const ropes = (factor: number) => ({ operator: "*", left: diameter, right: factor } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lariat",
    name: "lariat",
    draw,
    parts: [
      {
        id: "loop",
        color: rope,
        shape: {
          type: "torus",
          radius: eye,
          tube: radius,
          segments: LARIAT_SEGMENTS,
        },
      },
      {
        id: "hondo",
        color: "#b09a70",
        shape: {
          type: "strut",
          radius: ropes(0.75),
          // Out from the loop's far side, along its rope's middle.
          from: { ...rim, offset: { z: ropes(-0.5) } },
          to: { ...rim, offset: { z: { operator: "-", left: params.hondoLength, right: radius } } },
        },
      },
      {
        id: "spoke",
        color: rope,
        shape: {
          type: "strut",
          radius,
          from: { part: "hondo", align: { z: "max" } },
          to: {
            part: "hondo",
            align: { y: "max" },
            axes: "model",
            offset: { z: spoke },
          },
        },
      },
      {
        // The tail, wound in whole turns that lie one on another.
        id: "coil",
        color: rope,
        shape: {
          type: "torus",
          radius: params.coilRadius,
          tube: radius,
          segments: LARIAT_SEGMENTS,
          winds: { turns: params.turns, length, after: ["loop", "hondo", "spoke"] },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "loop", align: { y: "min" } } },
      {
        parent: {
          part: "spoke",
          align: { y: "min", z: "max" },
          offset: { z: LARIAT_COIL_SLACK + params.coilRadius },
        },
        child: { part: "coil", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "spoke",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "spoke",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: ropes(2),
        length: 0.1,
      },
      {
        id: "coils",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "spoke",
          align: { z: "max" },
          offset: { z: LARIAT_COIL_SLACK },
        },
        grip: "power",
        aperture: ropes(4),
        length: 0.1,
      },
      {
        id: "hondo",
        kind: "surface",
        direction: "along",
        at: {
          part: "hondo",
          align: { y: "min" },
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
      },
      {
        id: "loop",
        kind: "surface",
        direction: "normal",
        at: { part: "loop" },
        width: loop,
      },
    ],
    physics: { mass, material: "fabric" },
  };
}
