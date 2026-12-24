import { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const { mouse: M, mousepad: P } = AutoMovieArchetypeComputerMouse.REFERENCE;

type Changes = Partial<
  Record<AutoMovieArchetypeComputerMouse.Dimension, number>
>;

const device = (
  kind: AutoMovieArchetypeComputerMouse.Kind,
  changes: Changes = {},
) =>
  AutoMovieArchetypeComputerMouse.create({
    location: { file: "src/executable/cases/computerMouseCases.ts", line: 20, column: 3 },
    kind,
    ...AutoMovieArchetypeComputerMouse.REFERENCE[kind],
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => device("mouse", changes),
  refused: reason,
});

/** Top of a button plate at rest. */
const PLATE_TOP = 0.87 * M.height + M.clickTravel;

const pressed = (side: "left" | "right"): IArchetypeCase => ({
  create: () => device("mouse"),
  state: travelEndState(`${side}Button`),
  promises: [
    partReaches(`${side}ButtonPlate`, "y", "max", PLATE_TOP - M.clickTravel),
    partReaches(
      `${side === "left" ? "right" : "left"}ButtonPlate`,
      "y",
      "max",
      PLATE_TOP,
    ),
  ],
});

/** What a hand and a desk need of the mouse and its pad. */
export const computerMouseCases: Readonly<Record<string, IArchetypeCase>> = {
  "computerMouse-mouse": {
    create: () => device("mouse"),
    promises: [
      RESTING_PROMISE,
      facingPromise("baseSlide", "y", 180),
      facingPromise("palmRest", "y", 0),
      facingPromise("leftButton", "y", 0),
      facingPromise("scrollWheel", "x", 0),
      spanPromise("x", "width"),
      spanPromise("z", "length"),
      partReaches("body", "y", "max", M.height),
      partReaches("leftButtonPlate", "y", "max", PLATE_TOP),
      partReaches(
        "wheelRim",
        "y",
        "max",
        0.73 * M.height + M.clickTravel + M.wheelRadius / 4,
        1e-4,
      ),
      ...(["left", "right"] as const).map((side) => ({
        name: `the ${side} button's place lies on its plate`,
        read: {
          type: "distance" as const,
          from: { parts: [`${side}ButtonPlate`], align: { y: "max" as const } },
          to: { site: `${side}Button` },
          along: "y" as const,
        },
        // The plate falls a quarter of the height from its back to the finger.
        equals: -0.25 * M.height,
        within: 1e-6,
      })),
      {
        name: "the wheel turns clear of both buttons",
        read: {
          type: "gap",
          from: ["wheelRim"],
          to: ["leftButtonPlate", "rightButtonPlate"],
        },
        least: 0.001,
      },
    ],
  },
  "computerMouse-mousepad": {
    create: () => device("mousepad"),
    promises: [
      RESTING_PROMISE,
      facingPromise("padSurface", "y", 0),
      partReaches("pad", "y", "max", P.padThickness),
    ],
  },
  "computerMouse-left-pressed": pressed("left"),
  "computerMouse-right-pressed": pressed("right"),
  "computerMouse-pad-dimension-on-mouse": refusal(
    { padWidth: 0.2 },
    OTHER_KIND_REASON,
  ),
  "computerMouse-click-through-plate": refusal(
    { clickTravel: 0.006 },
    "A click is shorter than the button plate is thick.",
  ),
  "computerMouse-wheel-over-buttons": refusal(
    { wheelWidth: 0.025 },
    "The wheel leaves a button on each side of it.",
  ),
  "computerMouse-wheel-on-desk": {
    create: () => device("mouse", { wheelRadius: 0.018 }),
    refused: true,
  },
  "computerMouse-large": {
    create: () =>
      AutoMovieArchetypeComputerMouse.create({
        location: { file: "src/executable/cases/computerMouseCases.ts", line: 120, column: 7 },
        kind: "mouse",
        width: 0.07,
        length: 0.12,
        height: 0.04,
        wheelRadius: 0.011,
        wheelWidth: 0.008,
        clickTravel: 0.0015,
        mass: 0.11,
        build: {
          plates: { ...AutoMovieArchetypeComputerMouse.BUILD.plates, thickness: 0.15 },
        },
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("z", "length"),
      partReaches("body", "y", "max", 0.04),
      partReaches("leftButtonPlate", "y", "max", 0.0375),
    ],
  },
  "computerMouse-large-pad": {
    create: () =>
      device("mousepad", { padWidth: 0.4, padDepth: 0.3, padThickness: 0.004, mass: 0.3 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "padWidth"),
      spanPromise("z", "padDepth"),
      partReaches("pad", "y", "max", 0.004),
    ],
  },
};
