import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH, MILLIMETRE } = AutoMovieArchetypeUnits;
const BOARD_SIZE_INCHES = {
  "24x36-7/16": [24, 36 + 7 / 16], "36-7/16x48-15/32": [36 + 7 / 16, 48 + 15 / 32], "36-7/16x60-15/32": [36 + 7 / 16, 60 + 15 / 32],
  "48-15/32x48-15/32": [48 + 15 / 32, 48 + 15 / 32], "48-15/32x60-15/32": [48 + 15 / 32, 60 + 15 / 32], "48-15/32x72-1/2": [48 + 15 / 32, 72 + 1 / 2],
  "48-15/32x87-29/32": [48 + 15 / 32, 87 + 29 / 32], "48-15/32x96-17/32": [48 + 15 / 32, 96 + 17 / 32], "48-15/32x120-19/32": [48 + 15 / 32, 120 + 19 / 32],
  "48-15/32x144-19/32": [48 + 15 / 32, 144 + 19 / 32], "48-15/32x192-19/32": [48 + 15 / 32, 192 + 19 / 32],
  "2x3ft": [24, 36], "2x4ft": [24, 48], "3x4ft": [36, 48], "3x5ft": [36, 60], "4x4ft": [48, 48], "4x5ft": [48, 60],
  "4x6ft": [48, 72], "4x8ft": [48, 96], "4x10ft": [48, 120], "4x12ft": [48, 144], "4x14ft": [48, 168], "4x16ft": [48, 192],
} as const;
function sized<Name extends keyof typeof BOARD_SIZE_INCHES>(names: readonly Name[]) {
  return Object.fromEntries(names.map((name) => [name, { height: BOARD_SIZE_INCHES[name][0] * INCH, width: BOARD_SIZE_INCHES[name][1] * INCH }])) as Record<Name, { readonly height: number; readonly width: number }>;
}

const BOARD_FORMS = {
  whiteboard: { name: "whiteboard", color: "#f7f7f7", tray: true },
  blackboard: { name: "blackboard", color: "#2f4f3f", tray: true },
  noticeBoard: { name: "notice board", color: "#b98a5a", tray: false },
} as const;
const BOARD_COLORS = { tray: "#b9bec4" } as const;
const BOARD_UNITS: Readonly<Record<"width" | "height" | "depth" | "tray" | "trayHeight" | "mount" | "mass", AutoMovieModelUnit>> = {
  width: "m", height: "m", depth: "m", tray: "m", trayHeight: "m", mount: "m", mass: "kg",
};
const BOARD_SIZES = {
  whiteboard: sized(["24x36-7/16", "36-7/16x48-15/32", "36-7/16x60-15/32", "48-15/32x48-15/32", "48-15/32x60-15/32", "48-15/32x72-1/2", "48-15/32x87-29/32", "48-15/32x96-17/32", "48-15/32x120-19/32", "48-15/32x144-19/32", "48-15/32x192-19/32"]),
  blackboard: sized(["2x3ft", "2x4ft", "3x4ft", "4x4ft", "4x5ft", "4x6ft", "4x8ft", "4x10ft", "4x12ft", "4x14ft", "4x16ft"]),
  noticeBoard: sized(["3x5ft", "4x4ft", "4x5ft", "4x6ft", "4x8ft"]),
} as const;
const BOARD_BANDS: Readonly<Record<"whiteboard" | "blackboard" | "noticeBoard", Readonly<Partial<Record<keyof typeof BOARD_UNITS, IAutoMovieModelValue>>>>> = {
  whiteboard: {
    depth: AutoMovieArchetypeDraw.value("m", (5 / 8) * INCH, { type: "web" as const, title: "Ghent M1 whiteboard specification", address: "https://www.ghent.com/" as const }),
    tray: AutoMovieArchetypeDraw.value("m", (3 + 1 / 8) * INCH, { type: "web" as const, title: "Ghent M1 whiteboard specification", address: "https://www.ghent.com/" as const }),
    mount: AutoMovieArchetypeDraw.value("m", 915 * MILLIMETRE, { type: "web" as const, title: "Lethbridge classroom mounting guideline", address: "https://www.ulethbridge.ca/" as const }),
  },
  blackboard: {
    depth: AutoMovieArchetypeDraw.value("m", 0.5 * INCH, { type: "web" as const, title: "Claridge chalkboard specification", address: "https://www.claridgeproducts.com/" as const }),
    tray: AutoMovieArchetypeDraw.value("m", 1 * INCH, { type: "web" as const, title: "Claridge chalkboard specification", address: "https://www.claridgeproducts.com/" as const }),
  },
  noticeBoard: {
    depth: AutoMovieArchetypeDraw.value("m", (11 / 16) * INCH, { type: "web" as const, title: "Ghent 059 tackboard specification", address: "https://www.ghent.com/" as const }),
  },
};
const BOARD_REFERENCE = {
  whiteboard: { mass: 18, trayHeight: 0.02 },
  blackboard: { mount: 0.8, mass: 24, trayHeight: 0.02 },
  noticeBoard: { mount: 1.2, mass: 8 },
} as const;

export const BOARD_CONSTANTS = { BOARD_FORMS, BOARD_COLORS, BOARD_UNITS, BOARD_SIZES, BOARD_BANDS, BOARD_REFERENCE };
