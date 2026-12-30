import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import type { IStandingFittings } from "./IStandingFittings";
import { STANDING_BUILD } from "./STANDING_BUILD";
import { STANDING_COLORS } from "./STANDING_COLORS";
import type { StandingRailAffordance } from "./StandingRailAffordance";

/**
 * A stop-request button in a housing clamped on an upright pole. Its cap runs
 * in a bezel and stops short of the housing behind it.
 */
export function declareStopButton(pole: {
  /** The pole's part id. */
  part: string;

  /** The pole's radius, metres. */
  radius: IAutoMovieModelDeclaration.IExpression<never>;

  /** Which way along the model's `X` the button faces. */
  out: -1 | 1;

  /** What the button is made to. */
  fittings: IStandingFittings;
}): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never>[];
  fits: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, never>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never>[];
  joints: IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<StandingRailAffordance>, never>[];
} {
  const { part, radius, out } = pole;
  const build: IStandingFittings.IBuild = {
    ...STANDING_BUILD,
    ...pole.fittings.build,
  };
  const colors = { ...STANDING_COLORS, ...pole.fittings.colors };
  const { housing, below, bezel, cap, press } = build.button;
  const face = sum<never>(radius, housing.depth);
  const place = (x: IAutoMovieModelDeclaration.IExpression<never>) =>
    ({
      part,
      axes: "model",
      offset: { x: scaled<never>(out, x), y: scaled<never>(-1, below) },
    }) as const;
  return {
    parts: [
      {
        id: "stop-housing",
        // From the pole's middle outward, so it closes round the pole's face.
        shape: {
          type: "box",
          width: face,
          height: housing.height,
          depth: housing.width,
        },
        color: colors.housing,
      },
      {
        id: "stop-bezel",
        shape: {
          type: "tube",
          radii: "face",
          stations: [0, bezel.height].map((y) => ({
            y,
            outer: bezel.outer,
            inner: bezel.inner,
          })),
        },
        color: colors.bezel,
      },
      {
        id: "stop-button",
        shape: {
          type: "strut",
          radius: cap.radius,
          from: place(sum<never>(face, cap.back)),
          to: place(sum<never>(face, cap.face)),
        },
        color: colors.button,
      },
    ],
    // The housing closes round the pole.
    fits: [{ parts: [part, "stop-housing"], depth: radius }],
    connections: [
      {
        parent: place(scaled<never>(0.5, face)),
        child: { part: "stop-housing" },
      },
      {
        parent: {
          part: "stop-housing",
          align: { x: out > 0 ? "max" : "min" },
          turn: { z: scaled<never>(-90, out) },
        },
        child: { part: "stop-bezel", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "stopButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          part: "stop-button",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["stop-button"],
        rides: null,
        travel: press,
      },
    ],
  };
}
