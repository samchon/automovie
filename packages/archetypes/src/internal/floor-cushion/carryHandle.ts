import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";

/**
 * A padded carry handle sewn to the `+X` side of a round body at half its
 * height, and the grip on its free length.
 */
export function carryHandle(color: string): {
  part: Node<IAutoMovieModelElement>;
  site: Node<IAutoMovieModelSite<"edgeGrip">>;
} {
  const span = { dimension: "handleSpan" } as const;
  const thickness = { dimension: "handleThickness" } as const;
  const diameter = { dimension: "diameter" } as const;
  const y = mul<Dimension>(0.5, { dimension: "height" });
  const halfThickness = mul<Dimension>(0.5, thickness);
  const outer = sub<Dimension>(
    add<Dimension>(mul(0.5, diameter), { dimension: "handleReach" }),
    halfThickness,
  );
  const sewn = (side: 1 | -1) => ({
    part: "body",
    cast: {
      from: {
        part: null,
        offset: { x: diameter, y, z: mul<Dimension>(0.5 * side, span) },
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
          { x: outer, y, z: mul<Dimension>(-FREE, span) },
          { x: outer, y, z: mul<Dimension>(FREE, span) },
          sewn(1),
        ],
      },
      color,
    },
    site: {
      id: "edgeGrip",
      kind: "handle",
      symmetry: "round",
      at: {
        part: "handle",
        axes: "model",
        offset: { x: outer, y },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      grip: "power",
      aperture: thickness,
      length: mul<Dimension>(2 * FREE, span),
    },
  };
}
type Dimension = AutoMovieArchetypeFloorCushion.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Half the free length of the handle, as a share of its span. */
const FREE = 0.3;
