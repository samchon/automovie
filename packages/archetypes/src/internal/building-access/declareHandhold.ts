import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { HANDHOLD_LOOP } from "./HANDHOLD_LOOP";

/**
 * A pole from the floor to the overhead rail's height, or a tape hanging from a
 * short run of that rail. The tape is drawn down to the middle of its loop, and
 * the loop's foot is the grip.
 */
export function declareHandhold(
  params: AutoMovieArchetypeHandhold.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHandhold.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandhold.Affordance,
  AutoMovieArchetypeHandhold.Dimension
> {
  const { kind, strap, id = "handhold", location } = params;
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const run = { dimension: "run" } as const;
  const tape = { dimension: "tape" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;

  if (kind === "pole")
    return {
      type: "model",
      id,
      location,
      name: "grab pole",
      draw,
      parts: [
        {
          id: "pole",
          color: "#d9c21a",
          surface: "steel",
          shape: {
            type: "strut",
            radius,
            from: { part: null },
            to: { part: null, offset: { y: height } },
          },
        },
      ],
      sites: [
        {
          id: "pole",
          kind: "bar",
          symmetry: "round",
          at: {
            part: "pole",
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: diameter,
          length: height,
        },
      ],
      physics: { mass, material: "steel", acoustic: "metal" },
    };

  return {
    type: "model",
    id,
    location,
    name: strap === undefined ? "hanging strap" : `hanging strap ${strap}`,
    draw,
    parts: [
      {
        id: "rail",
        color: "#b9bec4",
        surface: "steel",
        shape: {
          type: "strut",
          radius,
          from: {
            part: null,
            offset: {
              x: { operator: "*", left: -0.5, right: run },
              y: height,
            },
          },
          to: {
            part: null,
            offset: {
              x: { operator: "*", left: 0.5, right: run },
              y: height,
            },
          },
        },
      },
      {
        id: "strap",
        color: "#1d1d1d",
        shape: {
          type: "box",
          width: tape,
          // The tape ends half the loop above the grip.
          height: { operator: "-", left: length, right: HANDHOLD_LOOP / 2 },
          depth: tape,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "strap", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "rail",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "rail",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: run,
      },
      {
        id: "strap",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "strap",
          align: { y: "min" },
          offset: { y: -HANDHOLD_LOOP / 2 },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "hook",
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
