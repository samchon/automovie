import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Direction = readonly [number, number, number];

/** A centred box with six outward face ports and a mount on one face. */
export function declareBlockPart(input: AutoMovieArchetypeBlock.IPart): IAutoMoviePartLeaf {
  const halfW: M = AutoMovieArchetypeMeasure.product([0.5, input.width]);
  const halfH: M = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const halfD: M = AutoMovieArchetypeMeasure.product([0.5, input.depth]);
  const minusW: M = AutoMovieArchetypeMeasure.product([-0.5, input.width]);
  const minusH: M = AutoMovieArchetypeMeasure.product([-0.5, input.height]);
  const minusD: M = AutoMovieArchetypeMeasure.product([-0.5, input.depth]);
  const frames: Readonly<Record<AutoMovieArchetypeBlock.Face, {
    readonly xyz: readonly [M, M, M];
    readonly out: Direction;
    readonly along: Direction;
  }>> = {
    bottom: { xyz: [0, minusH, 0], out: [0, -1, 0], along: [1, 0, 0] },
    top: { xyz: [0, halfH, 0], out: [0, 1, 0], along: [1, 0, 0] },
    front: { xyz: [0, 0, halfD], out: [0, 0, 1], along: [1, 0, 0] },
    back: { xyz: [0, 0, minusD], out: [0, 0, -1], along: [1, 0, 0] },
    left: { xyz: [halfW, 0, 0], out: [1, 0, 0], along: [0, 0, 1] },
    right: { xyz: [minusW, 0, 0], out: [-1, 0, 0], along: [0, 0, 1] },
  };
  const baseOut: Readonly<Record<AutoMovieArchetypeBlock.Face, Direction>> = {
    bottom: [0, 1, 0],
    top: [0, -1, 0],
    front: [0, 0, -1],
    back: [0, 0, 1],
    left: [-1, 0, 0],
    right: [1, 0, 0],
  };
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {};
  for (const name of ["bottom", "top", "front", "back", "left", "right"] as const) {
    const frame = frames[name];
    ports[name] = {
      frame: { type: "facing", xyz: frame.xyz, out: frame.out, along: frame.along },
      accepts: "support",
    };
  }
  const chosen: AutoMovieArchetypeBlock.Face = input.by === undefined ? "bottom" : input.by;
  ports.base = {
    frame: {
      type: "facing",
      xyz: frames[chosen].xyz,
      out: baseOut[chosen],
      along: frames[chosen].along,
    },
    accepts: "both",
  };
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: { type: "box", width: input.width, height: input.height, depth: input.depth },
    },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}
