import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { BIN_ESTIMATES } from "./BIN_ESTIMATES";
import type { IBinChoices } from "./IBinChoices";

/**
 * A container under a lid hinged along its back top edge.
 *
 * A wheeled bin has a wheel at each side of its back foot and a handle bar
 * behind it. A dumpster's body is narrower at the base, and its upper half
 * reaches forward to the depth of the lid, which lies level at the mean of the
 * front and back heights.
 */
export function declareBin(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBin.Dimension,
    IBinChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBin.Affordance,
  AutoMovieArchetypeBin.Dimension
> {
  const { width, depth, height, reach, handle, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeBin.Dimension, number>
    >;
  const { kind, model } = dimensions.choices;
  const wheeled: boolean = kind === "wheelieBin";
  const { bar, lid } = BIN_ESTIMATES;
  const green: string = "#2f6b3a";
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      dimensions.values as Readonly<Record<string, number>>,
    );
  const times = (
    factor: number,
    name: AutoMovieArchetypeBin.Dimension,
  ): number => law([{ factor, powers: { [name]: 1 } }]);
  const body: number = wheeled
    ? height
    : law([
        { factor: 0.5, powers: { height: 1 } },
        { factor: 0.5, powers: { top: 1 } },
        { factor: -lid },
      ]);
  const base: number = wheeled ? depth : reach;
  const front: number = times(0.5, "depth");

  const parts: IAutoMovieModelElement[] = [
    {
      id: "body",
      color: wheeled ? green : "#2c4f7c",
      ...(wheeled ? {} : { surface: "steel" as const }),
      shape: { type: "box", width, height: body, depth: base },
    },
    {
      id: "lid",
      color: wheeled ? green : "#1d1d1d",
      shape: {
        type: "box",
        width,
        height: wheeled
          ? law([
              { factor: 1, powers: { top: 1 } },
              { factor: -1, powers: { height: 1 } },
            ])
          : lid,
        depth,
      },
    },
  ];
  const connections: IAutoMovieModelConnection[] = [
    {
      parent: { part: null, offset: { z: times(-0.5, "depth") } },
      child: { part: "body", align: { y: "min", z: "min" } },
    },
    {
      parent: { part: "body", align: { y: "max", z: "min" } },
      child: { part: "lid", align: { y: "min", z: "min" } },
    },
  ];
  const sites: IAutoMovieModelSite<AutoMovieArchetypeBin.Affordance>[] = [
    {
      id: "front",
      kind: "surface",
      at: {
        part: null,
        offset: { y: times(0.5, "height"), z: front },
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
      width,
      depth: height,
    },
  ];
  if (wheeled) {
    const hub: number = times(0.5, "wheel");
    for (const { side, end, inward } of [
      { side: "left", end: "max", inward: -bar },
      { side: "right", end: "min", inward: bar },
    ] as const) {
      const foot = { x: end, y: "min", z: "min" } as const;
      parts.push({
        id: `wheel-${side}`,
        color: "#1d1d1d",
        shape: {
          type: "strut",
          radius: hub,
          from: { part: "body", align: foot, offset: { y: hub } },
          to: { part: "body", align: foot, offset: { x: inward, y: hub } },
        },
      });
    }
    const behind = { part: "body", align: { y: "max", z: "max" } } as const;
    const back: number = times(-1, "reach");
    parts.push({
      id: "handle",
      color: green,
      shape: {
        type: "strut",
        radius: bar / 2,
        from: { ...behind, offset: { x: times(-0.5, "handle"), z: back } },
        to: { ...behind, offset: { x: times(0.5, "handle"), z: back } },
      },
    });
    sites.push({
      id: "handle",
      kind: "bar",
      symmetry: "round",
      grip: "power",
      at: {
        part: "handle",
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 } },
      },
      length: handle,
    });
  } else {
    parts.push({
      id: "hopper",
      color: "#2c4f7c",
      surface: "steel",
      shape: {
        type: "box",
        width,
        height: AutoMovieCoreModelCompiler.derive(
          { terms: [{ factor: 0.5, powers: { body: 1 } }] },
          { body },
        ),
        depth: law([
          { factor: 1, powers: { depth: 1 } },
          { factor: -1, powers: { reach: 1 } },
        ]),
      },
    });
    connections.push({
      parent: { part: "body", align: { y: "max", z: "max" } },
      child: { part: "hopper", align: { y: "max", z: "min" } },
    });
  }

  return {
    id,
    name: `${wheeled ? "wheelie bin" : "dumpster"} ${model}`,
    dimensions,
    parts,
    connections,
    sites,
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "lid",
          align: { y: "max", z: "min" },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        carries: ["lid"],
        rides: null,
      },
    ],
    physics: {
      mass,
      material: wheeled ? "plastic" : "steel",
      ...(wheeled ? {} : { rests: "steel" as const }),
    },
  };
}
