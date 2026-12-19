import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { GATE_ESTIMATES } from "./GATE_ESTIMATES";
import { GATE_WING_FOOT } from "./GATE_WING_FOOT";
import type { IGateChoices } from "./IGateChoices";

/**
 * Cabinets beside a lane: one at `-X` with an arm for a turnstile, or one on
 * either side with a wing each for a speed gate, the wings meeting mid-lane.
 */
export function declareGate(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeGate.Dimension,
    IGateChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGate.Affordance,
  AutoMovieArchetypeGate.Dimension
> {
  const { kind, lane } = dimensions.choices;
  const { passage, width, height, length, barrier, reach, arm, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeGate.Dimension, number>
    >;
  const turnstile: boolean = kind === "turnstile";
  const sides = (
    [
      { name: "left", sign: 1, inner: "min", outer: "max" },
      { name: "right", sign: -1, inner: "max", outer: "min" },
    ] as const
  ).filter(({ name }) => !turnstile || name === "right");
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, { passage, barrier, arm });
  return {
    id,
    name: `${turnstile ? "turnstile" : "speed gate"} ${lane} mm`,
    dimensions,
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
                radius: law([{ factor: 0.5, powers: { arm: 1 } }]),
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
              width: law([{ factor: 0.5, powers: { passage: 1 } }]),
              height: law([
                { factor: 1, powers: { barrier: 1 } },
                { factor: -GATE_WING_FOOT },
              ]),
              depth: GATE_ESTIMATES.wing,
            },
          }))),
    ],
    connections: sides.flatMap(({ name, sign, inner, outer }) => [
      {
        parent: {
          part: null,
          offset: { x: law([{ factor: sign * 0.5, powers: { passage: 1 } }]) },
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
