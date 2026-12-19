import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { HALF } from "../model-laws/HALF";
import { HANDHOLD_ESTIMATES } from "./HANDHOLD_ESTIMATES";
import { HANDHOLD_LOOP } from "./HANDHOLD_LOOP";
import type { IHandholdChoices } from "./IHandholdChoices";

/**
 * A pole from the floor to the overhead rail's height, or a tape hanging from a
 * short run of that rail. The tape is drawn down to the middle of its loop, and
 * the loop's foot is the grip.
 */
export function declareHandhold(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeHandhold.Dimension,
    IHandholdChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandhold.Affordance,
  AutoMovieArchetypeHandhold.Dimension
> {
  const { height, diameter, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHandhold.Dimension, number>
  >;
  const { run, tape } = HANDHOLD_ESTIMATES;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter },
  );
  if (dimensions.choices.kind === "pole")
    return {
      id,
      name: "grab pole",
      dimensions,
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
    id,
    name: `hanging strap ${dimensions.choices.strap}`,
    dimensions,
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
              x: AutoMovieCoreModelCompiler.derive(
                { terms: [{ factor: -0.5, powers: { run: 1 } }] },
                { run },
              ),
              y: height,
            },
          },
          to: {
            part: null,
            offset: {
              x: AutoMovieCoreModelCompiler.derive(HALF, { a: run }),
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
          height: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1, powers: { length: 1 } },
                { factor: -HANDHOLD_LOOP / 2 },
              ],
            },
            { length },
          ),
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
          offset: {
            y: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: -0.5, powers: { loop: 1 } }] },
              { loop: HANDHOLD_LOOP },
            ),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "hook",
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
