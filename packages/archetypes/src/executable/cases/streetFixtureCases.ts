import { STREET_INPUTS } from "./internal/STREET_INPUTS";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { IArchetypeCase } from "./IArchetypeCase";

/** Street fixtures: where a hand, a foot or a face meets each of them. */
export const streetFixtureCases: Readonly<Record<string, IArchetypeCase>> = {
  "crowd-barrier-rail": {
    create: () => AutoMovieArchetypeCrowdBarrier.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 11, column: 19 }, ...OBSTACLE_INPUTS.crowdBarrier }),
    promises: [
      {
        name: "the grip of the top rail lies half a tube under the top",
        read: {
          type: "distance",
          from: { site: "rail" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "tube" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "fire-hydrant-nut": {
    create: () => AutoMovieArchetypeFireHydrant.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 28, column: 19 },  ...STREET_INPUTS.hydrant }),
    promises: [
      {
        name: "the operating nut is the top of the hydrant",
        read: {
          type: "distance",
          from: { site: "nut" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "kerb-edge": {
    create: () => AutoMovieArchetypeKerb.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 44, column: 19 },  kind: "kerb", height: 0.12 }),
    promises: [
      {
        name: "the edge a foot clears is the front of the top",
        read: {
          type: "distance",
          from: { site: "top" },
          to: { site: "edge" },
          along: "z",
        },
        equals: {
          read: { type: "size", site: "top", of: "depth" },
          times: 0.5,
        },
        within: 1e-9,
      },
    ],
  },
  "sign-post-face": {
    create: () => AutoMovieArchetypeSignPost.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 63, column: 19 },  ...STREET_INPUTS.signPost, model: "STOP 30 in" }),
    promises: [
      {
        name: "the face lies on the plate's outer face",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: ["sign"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the face is as wide as the octagon blank",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "extent", parts: ["sign"], along: "x" } },
        within: 1e-9,
      },
    ],
  },
};
