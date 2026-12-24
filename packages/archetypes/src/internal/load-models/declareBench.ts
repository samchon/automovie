import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { touching } from "../contact-surfaces/touching";
import { sitting } from "../contact-surfaces/sitting";
import { LOAD_COLORS } from "./LOAD_COLORS";

/** A padded top on four legs. */
export function declareBench(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBench.Dimension>,
  params: AutoMovieArchetypeBench.IFlatParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const colors = { ...LOAD_COLORS.bench, ...params.colors };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const leg = { dimension: "leg" } as const;
  const pad = { dimension: "pad" } as const;
  const inset = { dimension: "inset" } as const;
  const seat = { dimension: "seat" } as const;
  const corners = [
    { name: "left-front", x: 1, z: 1 },
    { name: "left-back", x: 1, z: -1 },
    { name: "right-front", x: -1, z: 1 },
    { name: "right-back", x: -1, z: -1 },
  ] as const;
  const legs = corners.map(({ name }) => `leg-${name}`);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bench",
    name: "weight bench",
    draw,
    parts: [
      {
        id: "pad",
        color: colors.pads,
        shape: { type: "box", width, height: pad, depth: length },
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      ...corners.map((
        { name, x, z },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBench.Dimension> => {
        // Under the pad's corner, inset from its two edges, and down to the floor.
        const under: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeBench.Dimension> = {
          part: "pad",
          align: {
            x: x > 0 ? "max" : "min",
            y: "min",
            z: z > 0 ? "max" : "min",
          },
          offset: { x: { operator: "*", left: -x, right: leg }, z: { operator: "*", left: -z, right: inset } },
        };
        return {
          id: `leg-${name}`,
          color: colors.metal,
          shape: {
            type: "strut",
            radius: leg,
            from: {
              part: null,
              cast: {
                from: under,
                toward: { x: 0, y: -1, z: 0 },
                stop: { plane: { part: null } },
              },
            },
            to: under,
          },
        };
      }),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "pad", align: { y: "max" } },
      },
    ],
    relations: [
      { type: "on", things: legs, of: "pad" },
      { type: "apart", things: legs, from: legs },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "pad", align: { y: "max" } },
        width,
        depth: length,
      },
      sitting({
        id: "seat",
        at: {
          part: "pad",
          align: { y: "max", z: "max" },
          offset: { z: { operator: "*", left: -0.5, right: seat } },
        },
        depth: seat,
        width,
      }),
      {
        id: "edge",
        at: { part: "pad", align: { x: "max", y: "max" } },
        depth: length,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
