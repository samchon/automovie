import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStream } from "../../../primitives/media/AutoMovieArchetypeStream";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** One channel opens every outlet, each with the stated flow per outlet. */
export function declareStreamPart({
  flow,
  speed,
  falls,
  look,
  course,
}: AutoMovieArchetypeStream.IInput): IAutoMoviePartAssembly {
  const outlet = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
      weight: { type: "drawing" },
      ...look,
    },
    ports: {
      base: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        accepts: "both",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "origin",
    uses: {
      origin: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: {
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          accepts: "both",
        },
      })),
      outlet: AutoMovieArchetypePart.use(outlet, course === undefined ? undefined : { course }),
    },
    joins: course === undefined ? {
      outlet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("origin", "base"), AutoMovieArchetypePart.ref("outlet", "base")),
    } : {},
    ports: { base: AutoMovieArchetypePart.ref("origin", "base") },
    controls: { pouring: { channel: "pouring" } },
    rig: {
      channels: [{
        id: "pouring",
        unit: "share",
        range: { least: 0, most: 1 },
        rest: 0,
      }],
    },
    outputs: [{
      channel: "pouring",
      factor: flow,
      to: { type: "stream", part: "outlet", speed, falls },
    }],
  });
}
