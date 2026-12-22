import { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import type { IArchetypeCase } from "./IArchetypeCase";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What the claw clip, bobby pin and headband promise. */
export const hairClipCases: Readonly<Record<string, IArchetypeCase>> = {
  "hairClip-clawClip": {
    create: () => AutoMovieArchetypeHairClip.create({ location: { file: "src/executable/cases/hairClipCases.ts", line: 9, column: 19 }, kind: "clawClip", ...AutoMovieArchetypeHairClip.REFERENCE.clawClip }, 1),
    promises: [spanPromise("z", "depth", ["spineLeft", "spineRight"])],
  },
  "hairClip-clawClip-open": {
    create: () => AutoMovieArchetypeHairClip.create({ location: { file: "src/executable/cases/hairClipCases.ts", line: 13, column: 19 }, kind: "clawClip", ...AutoMovieArchetypeHairClip.REFERENCE.clawClip }, 1),
    state: { jawAngle: 25 },
    promises: [wornReachPromise("jawAngle", 25)],
  },
  "hairClip-bobbyPin": {
    create: () => AutoMovieArchetypeHairClip.create({ location: { file: "src/executable/cases/hairClipCases.ts", line: 18, column: 19 }, kind: "bobbyPin", ...AutoMovieArchetypeHairClip.REFERENCE.bobbyPin }, 1),
    promises: [{ name: "the tip lies the pin's length from the bend", read: { type: "distance", from: { at: {} }, to: { site: "tip" }, along: "z" }, equals: { read: { type: "dimension", id: "length" } } }],
  },
  "hairClip-headband": {
    create: () => AutoMovieArchetypeHairClip.create({ location: { file: "src/executable/cases/hairClipCases.ts", line: 22, column: 19 }, kind: "headband", ...AutoMovieArchetypeHairClip.REFERENCE.headband }, 1),
    promises: [{ name: "the crown of the arch stands its height up", read: { type: "distance", from: { at: {} }, to: { site: "crownWear" }, along: "y" }, equals: { read: { type: "dimension", id: "height" } } }],
  },
  "hairClip-clawClip-past-its-stop": {
    create: () => AutoMovieArchetypeHairClip.create({ location: { file: "src/executable/cases/hairClipCases.ts", line: 26, column: 19 }, kind: "clawClip", ...AutoMovieArchetypeHairClip.REFERENCE.clawClip }, 1),
    state: { jawAngle: 60 },
    refused: true,
  },
};
