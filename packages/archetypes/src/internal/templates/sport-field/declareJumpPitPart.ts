import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a take-off board and level sand landing pit facing +Z. */
export function declareJumpPitPart(input: {
  readonly kind?: "longJump" | "tripleJump";
  readonly boardLength?: Measure;
  readonly boardWidth?: Measure;
  readonly boardDepth?: Measure;
  readonly gap?: Measure;
  readonly reach?: Measure;
  readonly width?: Measure;
  readonly sandDepth?: Measure;
  readonly colors?: Readonly<Partial<Record<"board" | "sand", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "longJump";
  const span = kind === "tripleJump" ? 22 : 10;
  const boardLength = input.boardLength ?? 1.22;
  const boardWidth = input.boardWidth ?? 0.2;
  const boardDepth = input.boardDepth ?? 0.05;
  const gap = input.gap ?? 1;
  const reach = input.reach ?? span;
  const width = input.width ?? 1.5;
  const sandDepth = input.sandDepth ?? 0.3;
  const length = AutoMovieArchetypeMeasure.difference(reach, gap);
  const far = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.sum([gap, reach]),
  ]);
  return buildAssembly({
    parts: {
      board: {
        shape: { type: "box", width: boardLength, height: boardDepth, depth: boardWidth },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, boardDepth]), 0],
        material: "wood",
        color: input.colors?.board ?? "#e0c08a",
        weight: { type: "density", kgPerM3: 500 },
      },
      sand: {
        shape: { type: "box", width, height: sandDepth, depth: length },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, sandDepth]), far],
        material: "sand",
        color: input.colors?.sand ?? "#e8d6a5",
        weight: { type: "density", kgPerM3: 1600 },
      },
    },
    sites: {
      board: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        width: boardLength,
        depth: boardWidth,
      }),
      sand: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, far], []),
        width,
        depth: length,
      }),
    },
  });
}
