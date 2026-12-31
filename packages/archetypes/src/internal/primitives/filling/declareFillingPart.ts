import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartOutput,
} from "@automovie/interface";

import type { AutoMovieArchetypeFilling } from "../../../primitives/media/AutoMovieArchetypeFilling";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** The room is drawn only, weighed by its level, and its base stands at its lowest point. */
export function declareFillingPart(input: AutoMovieArchetypeFilling.IInput): IAutoMoviePartAssembly {
  const room: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: input.room,
      weight: { type: "drawing" },
      ...input.look,
    },
    ports: {
      base: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        project: { type: "bounds", align: { y: "min" } },
        accepts: "both",
      },
    },
  });
  const to: IAutoMoviePartOutput["to"] = {
    type: "fill",
    part: "room",
    ...input.level,
    ...(input.density === undefined ? {} : { density: input.density }),
    ...(input.mass === undefined ? {} : { mass: input.mass }),
    ...(input.repose === undefined ? {} : { repose: input.repose }),
  };
  return AutoMovieArchetypePart.assemble({
    base: "room",
    uses: { room: AutoMovieArchetypePart.use(room) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("room", "base") },
    controls: { filling: { channel: "filling" } },
    rig: {
      channels: [{
        id: "filling",
        unit: "share",
        range: { least: -1, most: 1 },
        rest: 0,
      }],
    },
    outputs: [{ channel: "filling", factor: 1, to }],
  });
}
