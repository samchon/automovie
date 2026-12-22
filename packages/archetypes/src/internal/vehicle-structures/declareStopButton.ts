import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { StandingRailAffordance } from "./StandingRailAffordance";

/** The housing's height, its width across the pole and its depth, metres. */
const HOUSING = { height: 0.09, width: 0.07, depth: 0.022 } as const;

/** The button's middle below the pole's, clear of a hand there, metres. */
const BELOW: number = 0.15;

/** The bezel's outer and inner radius and its height on the housing, metres. */
const BEZEL = { outer: 0.029, inner: 0.0215, height: 0.01 } as const;

/** The cap's radius and how far its two ends stand off the housing, metres. */
const CAP = { radius: 0.02, back: 0.006, face: 0.015 } as const;

/** How far the cap goes in, metres; its back stays off the housing. */
const PRESS: number = 0.004;

/**
 * A stop-request button in a housing clamped on an upright pole. Its cap runs
 * in a bezel and stops short of the housing behind it.
 */
export function declareStopButton(pole: {
  /** The pole's part id. */
  part: string;

  /** The pole's radius, metres. */
  radius: number;

  /** Which way along the model's `X` the button faces. */
  out: -1 | 1;
}): {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
  joints: IAutoMovieModelJoint<StandingRailAffordance>[];
} {
  const { part, radius, out } = pole;
  const face: number = radius + HOUSING.depth;
  const place = (x: number) =>
    ({
      part,
      axes: "model",
      offset: { x: out * x, y: -BELOW },
    }) as const;
  return {
    parts: [
      {
        id: "stop-housing",
        // From the pole's middle outward, so it closes round the pole's face.
        shape: {
          type: "box",
          width: face,
          height: HOUSING.height,
          depth: HOUSING.width,
        },
        color: "#e5b229",
      },
      {
        id: "stop-bezel",
        shape: {
          type: "tube",
          segments: 32,
          radii: "face",
          stations: [0, BEZEL.height].map((y) => ({
            y,
            outer: BEZEL.outer,
            inner: BEZEL.inner,
          })),
        },
        color: "#2d343a",
      },
      {
        id: "stop-button",
        shape: {
          type: "strut",
          radius: CAP.radius,
          from: place(face + CAP.back),
          to: place(face + CAP.face),
        },
        color: "#c23b30",
      },
    ],
    connections: [
      {
        parent: place(0.5 * face),
        child: { part: "stop-housing" },
      },
      {
        parent: {
          part: "stop-housing",
          align: { x: out > 0 ? "max" : "min" },
          turn: { z: -90 * out },
        },
        child: { part: "stop-bezel", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "stopButton",
        kind: "button",
        at: {
          part: "stop-button",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["stop-button"],
        rides: null,
        travel: PRESS,
      },
    ],
  };
}
