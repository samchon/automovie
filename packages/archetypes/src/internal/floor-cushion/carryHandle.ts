import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A padded carry handle sewn to the `+X` side of a round body at half its
 * height, and the grip on its free length.
 *
 * @param free The free length as a share of the span between the sewn ends.
 */
export function carryHandle(color: string, free: number): {
  part: Node<IAutoMovieModelElement>;
  site: Node<IAutoMovieModelSite<"edgeGrip">>;
} {
  const span = { dimension: "handleSpan" } as const;
  const thickness = { dimension: "handleThickness" } as const;
  const diameter = { dimension: "diameter" } as const;
  const y = scaled<Dimension>(0.5, { dimension: "height" });
  const halfThickness = scaled<Dimension>(0.5, thickness);
  const outer = difference<Dimension>(
    sum<Dimension>(scaled(0.5, diameter), { dimension: "handleReach" }),
    halfThickness,
  );
  const sewn = (side: 1 | -1) => ({
    part: "body",
    cast: {
      from: {
        part: null,
        offset: { x: diameter, y, z: scaled<Dimension>(scaled<never>(0.5, side), span) },
      },
      toward: { x: -1, y: 0, z: 0 },
      stop: "enter" as const,
    },
  });
  return {
    part: {
      id: "handle",
      shape: {
        type: "path",
        radius: halfThickness,
        round: true,
        points: [
          sewn(-1),
          { x: outer, y, z: scaled<Dimension>(scaled<never>(-0.5, free), span) },
          { x: outer, y, z: scaled<Dimension>(scaled<never>(0.5, free), span) },
          sewn(1),
        ],
      },
      color,
    },
    site: {
      id: "edgeGrip",
      symmetry: "round",
      at: {
        part: "handle",
        axes: "model",
        offset: { x: outer, y },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      aperture: thickness,
      length: scaled<Dimension>(free, span),
    },
  };
}
type Dimension = AutoMovieArchetypeFloorCushion.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
