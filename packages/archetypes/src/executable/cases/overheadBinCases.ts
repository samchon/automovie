import { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const REFERENCE = AutoMovieArchetypeOverheadBin.REFERENCE;

const bin = (
  change: Partial<
    Record<AutoMovieArchetypeOverheadBin.AuthoredDimension, number>
  > = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeOverheadBin.create({
    ...REFERENCE,
    ...change,
  });

/** How far the latch's face stands in front of the door's foremost line. */
const latchProud = (equals: IArchetypePromise.Bound): IArchetypePromise => ({
  name: "the latch stands proud of the door",
  read: {
    type: "distance",
    from: { parts: ["door"], align: { z: "max" } },
    to: { parts: ["latch"], align: { z: "max" } },
    along: "z",
  },
  equals,
  within: 1e-9,
});

/** The overhead bin's door, latch, opening and shelf. */
export const overheadBinCases: Readonly<Record<string, IArchetypeCase>> = {
  "overheadBin-closed": {
    create: () => bin(),
    promises: [
      {
        name: "the bin's underside is its mount height up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["shell"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "mountHeight" } },
        within: 1e-9,
      },
      {
        name: "luggage rests on the wall's thickness of floor",
        read: {
          type: "distance",
          from: { parts: ["shell"], align: { y: "min" } },
          to: { site: "shelfSurface" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "wall" } },
        within: 1e-9,
      },
      {
        name: "the shelf ends at the opening",
        read: {
          type: "distance",
          from: { site: "mouth" },
          to: { site: "shelfSurface" },
          along: "z",
        },
        equals: {
          read: { type: "size", site: "shelfSurface", of: "depth" },
          times: -0.5,
        },
        within: 1e-9,
      },
      {
        name: "the shut door leaves no slit along the shell",
        read: { type: "gap", from: ["door"], to: ["shell"] },
        most: 1e-6,
      },
      {
        name: "the latch faces forward",
        read: { type: "angle", from: { site: "latch", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      latchProud({ read: { type: "dimension", id: "latchDepth" } }),
    ],
  },
  "overheadBin-open": {
    create: () => bin(),
    state: { doorHinge: 100 },
    promises: [
      {
        name: "the open door hangs over the whole opening",
        read: {
          type: "extent",
          parts: ["door", "cheek-left", "cheek-right"],
          along: "y",
          end: "min",
        },
        least: {
          read: { type: "dimension", id: "mountHeight" },
          plus: { read: { type: "dimension", id: "height" }, plus: -1e-6 },
        },
      },
      {
        name: "the latch rides the open door upward",
        read: {
          type: "distance",
          from: { site: "mouth" },
          to: { site: "latch" },
          along: "y",
        },
        least: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "overheadBin-latch-pressed": {
    create: () => bin(),
    state: { latch: REFERENCE.latchTravel },
    promises: [
      latchProud({
        read: { type: "dimension", id: "latchDepth" },
        plus: { read: { type: "dimension", id: "latchTravel" }, times: -1 },
      }),
    ],
  },
  "overheadBin-door-past-stop": {
    create: () => bin(),
    state: { doorHinge: 101 },
    faults: true,
  },
  "overheadBin-too-thick-a-wall": {
    create: () => bin({ wall: 0.3 }),
    faults: true,
  },
  "overheadBin-latch-off-the-curved-door": {
    create: () => bin({ latchHeight: 0.25 }),
    faults: "The latch is seated in the curved door over its whole height.",
  },
  "overheadBin-latch-past-the-door": {
    create: () => bin({ latchWidth: 1.01 }),
    faults: "The latch is no wider than the door.",
  },
  "overheadBin-latch-through-the-door": {
    create: () => bin({ latchTravel: 0.02, latchDepth: 0.03 }),
    faults: true,
  },
};
