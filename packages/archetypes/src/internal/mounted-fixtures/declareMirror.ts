import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import type { IMirrorChoices } from "./IMirrorChoices";
import { MIRROR_ESTIMATES } from "./MIRROR_ESTIMATES";

/**
 * A framed mirror hung on a wall with its glass at the frame's front, or a
 * standing panel on two feet that run front to back.
 */
export function declareMirror(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeMirror.Dimension,
    IMirrorChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMirror.Affordance,
  AutoMovieArchetypeMirror.Dimension
> {
  const { width, height, bottom, frame, offset, depth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeMirror.Dimension, number>
    >;
  const { panel, foot } = MIRROR_ESTIMATES;
  const physics = {
    mass,
    material: "composite",
    acoustic: "glass",
  } as const;
  const out = { x: 0, y: 0, z: 1 } as const;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  if (dimensions.choices.kind === "wall")
    return {
      id,
      name: `wall mirror ${dimensions.choices.size}`,
      dimensions,
      parts: [
        {
          id: "frame",
          color: "#b9bec4",
          shape: {
            type: "box",
            width: law(
              [
                { factor: 1, powers: { width: 1 } },
                { factor: 2, powers: { frame: 1 } },
              ],
              { width, frame },
            ),
            height: law(
              [
                { factor: 1, powers: { height: 1 } },
                { factor: 2, powers: { frame: 1 } },
              ],
              { height, frame },
            ),
            depth: offset,
          },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { y: bottom } },
          child: {
            part: "frame",
            align: { y: "min", z: "min" },
            offset: { y: frame },
          },
        },
      ],
      sites: [
        {
          id: "face",
          kind: "surface",
          at: { part: "frame", align: { z: "max" }, facing: { out } },
          width,
          depth: height,
        },
      ],
      physics,
    };
  const wood: string = "#a9825a";
  const footing = {
    type: "box",
    width: panel,
    height: foot,
    depth,
  } as const;
  const glass: number = law(
    [{ factor: 1, powers: { height: 1 } }, { factor: -foot }],
    { height },
  );
  return {
    id,
    name: "standing mirror",
    dimensions,
    parts: [
      {
        id: "panel",
        color: wood,
        shape: { type: "box", width, height: glass, depth: panel },
      },
      { id: "foot-left", color: wood, shape: footing },
      { id: "foot-right", color: wood, shape: footing },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: foot } },
        child: { part: "panel", align: { y: "min" } },
      },
      {
        parent: { part: "panel", align: { x: "max", y: "min" } },
        child: { part: "foot-left", align: { x: "max", y: "max" } },
      },
      {
        parent: { part: "panel", align: { x: "min", y: "min" } },
        child: { part: "foot-right", align: { x: "min", y: "max" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        at: { part: "panel", align: { z: "max" }, facing: { out } },
        width,
        depth: glass,
      },
    ],
    physics,
  };
}
