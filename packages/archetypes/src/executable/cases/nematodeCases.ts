import { AutoMovieArchetypeNematode } from "../../templates/animals/AutoMovieArchetypeNematode";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeNematode.REFERENCE;
const nematode = (
  changes: AutoMovieArchetypeNematode.IPartParams = {},
) =>
  AutoMovieArchetypeNematode.part({
    length: REFERENCE.length,
    diameter: REFERENCE.diameter,
    massKg: REFERENCE.mass,
    taper: AutoMovieArchetypeNematode.BUILD.taper,
    bend: AutoMovieArchetypeNematode.BUILD.bend,
    ...changes,
  });

/** What a body wave needs of the roundworm. */
export const nematodeCases: Readonly<Record<string, IArchetypeCase>> = {
  "nematode-rest": {
    create: () => nematode(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      spanPromise("z", "length"),
      spanPromise("y", "diameter"),
      {
        name: "the head's tip is at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0,
      },
    ],
  },
  "nematode-bent": {
    create: () => nematode(),
    state: { segment6: 30 },
    promises: [
      {
        name: "the bend stays on the line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "segment6" },
          along: "x",
        },
        equals: 0,
      },
      {
        name: "the next link of the same thickness leaves the line by the hinge's angle",
        read: {
          type: "angle",
          from: { from: { site: "segment6" }, to: { site: "segment7" } },
          to: "z",
        },
        equals: 150,
        within: 1e-6,
      },
    ],
  },
  "nematode-tail-on-the-floor": {
    create: () => nematode(),
    promises: ["link1", "link12"].map((part) => ({
      name: `${part} lies on the floor`,
      read: {
        type: "distance" as const,
        from: { at: {} },
        to: { parts: [part], align: { y: "min" as const } },
        along: "y" as const,
      },
      equals: 0,
    })),
  },
  "nematode-of-20-links": {
    create: () =>
      nematode({
        taper: Array.from({ length: 20 }, () => 1),
        bend: 40,
      }),
    promises: [MASS_PROMISE, RESTING_PROMISE, spanPromise("z", "length")],
  },
  "nematode-bent-too-far": {
    create: () => nematode(),
    state: { segment6: 61 },
    faults: true,
  },
  "nematode-thicker-than-a-link": {
    create: () => nematode({ diameter: 0.03 }),
    faults: "A link is longer than it is thick.",
  },
};
