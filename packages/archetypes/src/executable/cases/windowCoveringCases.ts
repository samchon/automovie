import { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import type { IArchetypeCase } from "./IArchetypeCase";

const CURTAIN = AutoMovieArchetypeWindowCovering.REFERENCE.curtain;
const BLINDS = AutoMovieArchetypeWindowCovering.REFERENCE.blinds;
const FILE = "src/executable/cases/windowCoveringCases.ts";

const curtain = (
  changes: Partial<Record<AutoMovieArchetypeWindowCovering.Dimension, number>> = {},
) =>
  AutoMovieArchetypeWindowCovering.create({ location: { file: FILE, line: 11, column: 3 }, kind: "curtain", ...CURTAIN, ...changes }, 1);

const blinds = (
  changes: Partial<Record<AutoMovieArchetypeWindowCovering.Dimension, number>> = {},
) =>
  AutoMovieArchetypeWindowCovering.create({ location: { file: FILE, line: 16, column: 3 }, kind: "blinds", ...BLINDS, ...changes }, 1);

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** What a room needs of a curtain and a venetian blind. */
export const windowCoveringCases: Readonly<Record<string, IArchetypeCase>> = {
  "window-covering-curtain-rest": {
    create: () => curtain(),
    promises: [
      {
        name: "the curtain weighs its declared mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the closed panels meet at the middle",
        read: { type: "distance", from: { site: "rightDrawEdge" }, to: { site: "leftDrawEdge" }, along: "x" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the panel hem hangs above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["left-panel"], align: { y: "min" } },
          along: "y",
        },
        equals: CURTAIN.mountHeight - CURTAIN.rodDiameter / 2 - CURTAIN.drop,
        within: 1e-9,
      },
    ],
  },
  "window-covering-curtain-open": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel },
    promises: [
      {
        name: "both panels draw the same way apart",
        read: { type: "distance", from: { site: "rightDrawEdge" }, to: { site: "leftDrawEdge" }, along: "x" },
        equals: 2 * CURTAIN.drawTravel,
        within: 1e-9,
      },
      {
        name: "the wand travels with the left panel",
        read: { type: "distance", from: { at: {} }, to: { site: "wand" }, along: "x" },
        equals: { read: { type: "dimension", id: "drawTravel" } },
        within: 1e-9,
      },
    ],
  },
  "window-covering-curtain-past-stop": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel * 2 },
    refused: true,
  },
  "window-covering-curtain-panels-past-rod": refused(() =>
    curtain({ drawTravel: 0.5 }),
  ),
  "window-covering-curtain-hem-under-floor": refused(() =>
    curtain({ mountHeight: 1.8 }),
  ),
  "window-covering-curtain-blinds-dimension": refused(() =>
    curtain({ slatPitch: 0.05 }),
  ),
  "window-covering-blinds-rest": {
    create: () => blinds(),
    promises: [
      {
        name: "the blind weighs its declared mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the bottom bar hangs at the end of the drop",
        read: { type: "distance", from: { at: {} }, to: { site: "bottomBar" }, along: "y" },
        equals: BLINDS.mountHeight - BLINDS.drop + BLINDS.bottomHeight / 2,
        within: 1e-9,
      },
      {
        name: "the tilt wand stands left of the lift cord",
        read: { type: "distance", from: { site: "liftCord" }, to: { site: "tiltWand" }, along: "x" },
        least: 0,
      },
    ],
  },
  "window-covering-blinds-closed": {
    create: () => blinds(),
    state: { slatTilt: BLINDS.tiltTravel },
    promises: [
      {
        name: "the tilt wand turns to its full travel",
        read: { type: "travel", joint: "slatTilt" },
        equals: { read: { type: "dimension", id: "tiltTravel" } },
        within: 1e-9,
      },
      {
        name: "the first slat turns with the wand",
        read: { type: "travel", joint: "slat0" },
        equals: { read: { type: "dimension", id: "tiltTravel" } },
        within: 1e-9,
      },
    ],
  },
  "window-covering-blinds-no-slat-room": refused(() =>
    blinds({ slatPitch: 1.39 }),
  ),
  "window-covering-blinds-long-wand": refused(() =>
    blinds({ wandLength: 1.39 }),
  ),
  "window-covering-blinds-long-cord": refused(() =>
    blinds({ cordLength: 1.39 }),
  ),
  "window-covering-blinds-curtain-dimension": refused(() =>
    blinds({ drawTravel: 0.1 }),
  ),
};
