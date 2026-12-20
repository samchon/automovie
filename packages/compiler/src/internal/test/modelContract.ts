import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";

/** One authored height drives three profile rows for every independent draw. */
declare const draw: IAutoMovieModelDraw<"height">;
declare const rim: IAutoMovieModelDeclaration;
const location = { file: "parts.ts", line: 1, column: 1 };
const compiler = new AutoMovieCompiler();
const height = { dimension: "height", location } as const;
const tee = {
  type: "model", id: "tee", name: "tee", location, draw, physics: null,
  parts: [{
    id: "profile", location, drawn: true, shape: {
      type: "revolution", segments: 16,
      profile: [
        { x: 0.002, y: { operator: "-", left: height, right: 0.003, location } },
        { x: 0.004, y: { operator: "+", left: height, right: 0.00045, location } },
        { x: 0, y: height },
      ],
    },
  }],
} satisfies IAutoMovieModelDeclaration<string, "height">;
compiler.model.compile(tee);
const literal = { part: "rim-0" } satisfies IAutoMovieModelAnchor;
const first = { part: { path: ["rim"], feature: 0 } } satisfies IAutoMovieModelAnchor;
const blade = {
  part: { path: ["hull/port", "blade"], feature: "edge" },
  station: { section: 1, angle: 0, axes: [{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }] },
} satisfies IAutoMovieModelAnchor;
compiler.model.product({ ...rim, origin: { ...first, location } }, { type: "features" });
compiler.model.product({ ...rim, origin: { ...literal, location } }, { type: "features" });
compiler.model.compile({ ...rim, origin: { ...blade, location } });
// @ts-expect-error An empty path cannot identify an assembly or part.
({ part: { path: [], feature: 0 } } satisfies IAutoMovieModelAnchor);
// @ts-expect-error A draw expression cannot invoke an arbitrary function.
({ operator: "call", left: height, right: 1, location } satisfies IAutoMovieModelDeclaration.IArithmetic<"height">);
const result = compiler.model.compile(rim);
if (result.success) {
  // @ts-expect-error A published part list cannot be reordered in place.
  result.value.model.parts.pop();
  compiler.model.product(result.value, { type: "convexCells" });
}
