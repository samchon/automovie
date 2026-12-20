import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { GATE_WING_FOOT } from "./GATE_WING_FOOT";

/**
 * Cabinets beside a lane: one at `-X` with an arm for a turnstile, or one on
 * either side with a wing each for a speed gate, the wings meeting mid-lane.
 */
export function declareGate(
  params: AutoMovieArchetypeGate.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGate.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGate.Affordance,
  AutoMovieArchetypeGate.Dimension
> {
  const { kind, lane, id = "gate", location } = params;
  const passage = { dimension: "passage" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const barrier = { dimension: "barrier" } as const;
  const reach = { dimension: "reach" } as const;
  const arm = { dimension: "arm" } as const;
  const wing = { dimension: "wing" } as const;
  const mass = { dimension: "mass" } as const;
  const turnstile: boolean = kind === "turnstile";
  const sides = (
    [
      { name: "left", sign: 1, inner: "min", outer: "max" },
      { name: "right", sign: -1, inner: "max", outer: "min" },
    ] as const
  ).filter(({ name }) => !turnstile || name === "right");
  const label: string = turnstile ? "turnstile" : "speed gate";
  return {
    type: "model",
    id,
    location,
    name: lane === undefined ? label : `${label} ${lane} mm`,
    draw,
    parts: [
      ...sides.map(({ name }) => ({
        id: `cabinet-${name}`,
        color: "#b9bec4",
        shape: { type: "box" as const, width, height, depth: length },
      })),
      ...(turnstile
        ? [
            {
              id: "arm",
              color: "#55595f",
              shape: {
                type: "strut" as const,
                radius: { operator: "*" as const, left: 0.5, right: arm },
                from: {
                  part: "cabinet-right",
                  align: { x: "max" as const, y: "min" as const },
                  offset: { y: barrier },
                },
                to: {
                  part: "cabinet-right",
                  align: { x: "max" as const, y: "min" as const },
                  offset: { x: reach, y: barrier },
                },
              },
            },
          ]
        : sides.map(({ name }) => ({
            id: `wing-${name}`,
            color: "#d6e6ef",
            shape: {
              type: "box" as const,
              width: { operator: "*" as const, left: 0.5, right: passage },
              height: {
                operator: "-" as const,
                left: barrier,
                right: GATE_WING_FOOT,
              },
              depth: wing,
            },
          }))),
    ],
    connections: sides.flatMap(({ name, sign, inner, outer }) => [
      {
        parent: {
          part: null,
          offset: {
            x: { operator: "*" as const, left: sign * 0.5, right: passage },
          },
        },
        child: { part: `cabinet-${name}`, align: { x: inner, y: "min" as const } },
      },
      ...(turnstile
        ? []
        : [
            {
              parent: {
                part: `cabinet-${name}`,
                align: { x: inner, y: "min" as const },
                offset: { y: GATE_WING_FOOT },
              },
              child: { part: `wing-${name}`, align: { x: outer, y: "min" as const } },
            },
          ]),
    ]),
    sites: [
      {
        id: "passage",
        kind: "aperture",
        at: { part: null },
        width: passage,
        height,
      },
      {
        id: "top",
        kind: "surface",
        at: { part: "cabinet-right", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
