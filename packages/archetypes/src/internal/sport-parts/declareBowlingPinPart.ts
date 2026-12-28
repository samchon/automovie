import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { BOWLING_PIN_COLORS } from "../ball-equipment/BOWLING_PIN_COLORS";
import { BOWLING_PIN_FIGURES } from "../ball-equipment/BOWLING_PIN_FIGURES";
import { BOWLING_PIN_MASS } from "../ball-equipment/BOWLING_PIN_MASS";
import { BOWLING_PIN_PROFILE } from "../ball-equipment/BOWLING_PIN_PROFILE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";

type Measure = IStandingBodies.Measure;

const { INCH } = AutoMovieArchetypeUnits;

/** The round top: shares of its radius over its middle and out from the axis. */
const CROWN: readonly (readonly [up: number, out: number])[] = [
  [0.5, Math.sqrt(0.75)],
  [Math.sqrt(0.75), 0.5],
  [1, 0],
];

/** Between the rows of the listed profile on either side of the belly, in heights of the belly. */
const HELD: number = (5.875 - 3.375) / 4.5;

/**
 * The turned body from the floor up, each piece from one row of the profile to before another,
 * so that the two bands round the neck have a color of their own.
 */
const PIECES: readonly (readonly [
  name: string,
  from: number,
  to: number | undefined,
  paint: AutoMovieArchetypeBowlingPin.Colored,
])[] = [
  ["foot", 0, 9, "body"],
  ["lowerBand", 8, 10, "bands"],
  ["neck", 9, 11, "body"],
  ["upperBand", 10, 12, "bands"],
  ["head", 11, undefined, "body"],
];

/**
 * A turned wooden pin that stands on its base.
 *
 * The listed profile runs through base, belly, neck and head, so a pin of other sizes keeps
 * its curves between those four.
 */
export function declareBowlingPinPart(
  input: AutoMovieArchetypeBowlingPin.IPartParams = {},
): IAutoMoviePartAssembly {
  const listed = BOWLING_PIN_FIGURES;
  const size = { ...listed, ...input };
  const radius: Measure = M.times(0.5, size.headDiameter);
  // The turned profile runs up to the middle of the round top.
  const middle: Measure = M.less(size.height, radius);
  const rows: readonly {
    readonly from: readonly [y: number, across: number];
    readonly to: readonly [y: Measure, across: Measure];
  }[] = [
    { from: [0, listed.baseDiameter], to: [0, size.baseDiameter] },
    {
      from: [listed.bellyHeight, listed.bellyDiameter],
      to: [size.bellyHeight, size.bellyDiameter],
    },
    {
      from: [listed.neckHeight, listed.neckDiameter],
      to: [size.neckHeight, size.neckDiameter],
    },
    {
      from: [listed.height - listed.headDiameter / 2, listed.headDiameter],
      to: [middle, size.headDiameter],
    },
  ];
  const between = (share: number, low: Measure, high: Measure): Measure =>
    M.plus(M.times(1 - share, low), M.times(share, high));
  const stations = [
    ...BOWLING_PIN_PROFILE.map(([height, diameter]) => {
      const next: number = rows.findIndex(({ from: [y] }) => y > height * INCH);
      const [low, high] = [rows[next - 1]!, rows[next]!];
      const share = (value: number, of: 0 | 1): number =>
        (value * INCH - low.from[of]) / (high.from[of] - low.from[of]);
      return {
        y: between(share(height, 0), low.to[0], high.to[0]),
        outer: M.times(0.5, between(share(diameter, 1), low.to[1], high.to[1])),
      };
    }),
    { y: middle, outer: radius },
    ...CROWN.map(([up, out]) => ({
      y: M.plus(middle, M.times(up, radius)),
      outer: M.times(out, radius),
    })),
  ];
  const colors = { ...BOWLING_PIN_COLORS, ...input.colors };
  const footStations = stations.slice(0, 9);
  const baseRadius: Measure = footStations[0]!.outer;
  const footDrawing: IStandingBodies.ISolid["drawing"] = Sketch.revolve<string>([
    { x: 0, y: 0 },
    { x: M.times(0.88, baseRadius), y: 0 },
    { x: baseRadius, y: M.times(0.06, baseRadius) },
    ...footStations.slice(1).map(({ y, outer }) => ({ x: outer, y })),
    { x: 0, y: footStations[footStations.length - 1]!.y },
  ]);
  return declareStandingBodies({
    base: "pin",
    bodies: {
      pin: {
        solids: Object.fromEntries(
          PIECES.map(([name, from, to, paint]): [string, IStandingBodies.IWeighed] => [
            name,
            {
              shape: { type: "tube", stations: stations.slice(from, to) },
              material: input.material ?? "wood",
              color: colors[paint],
              weight: { type: "allocated" },
              ...(name === "foot" ? { drawing: footDrawing } : {}),
            },
          ]),
        ),
        sites: {
          rest: {
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "round", radius: M.times(0.5, size.baseDiameter) },
          },
          grip: {
            at: [0, size.bellyHeight, 0],
            turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: {
              type: "span",
              length: M.times(HELD, size.bellyHeight),
              radius: M.times(0.5, size.bellyDiameter),
            },
            holds: { turnX: { type: "open" } },
          },
        },
      },
    },
    totalKg: input.massKg ?? bandMiddle(BOWLING_PIN_MASS),
  });
}
