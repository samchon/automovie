import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { BOWLING_PIN_COLORS } from "../ball-equipment/BOWLING_PIN_COLORS";
import { BOWLING_PIN_FIGURES } from "../ball-equipment/BOWLING_PIN_FIGURES";
import { BOWLING_PIN_MASS } from "../ball-equipment/BOWLING_PIN_MASS";
import { BOWLING_PIN_PIECES } from "../ball-equipment/BOWLING_PIN_PIECES";
import { bowlingPinStations } from "../ball-equipment/bowlingPinStations";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";

type Measure = IStandingBodies.Measure;

/** The round top: shares of its radius over its middle and out from the axis. */
const CROWN: readonly (readonly [up: number, out: number])[] = [
  [0.5, Math.sqrt(0.75)],
  [Math.sqrt(0.75), 0.5],
  [1, 0],
];

/** Between the rows of the listed profile on either side of the belly, in heights of the belly. */
const HELD: number = (5.875 - 3.375) / 4.5;

/**
 * A turned wooden pin that stands on its base.
 *
 * The listed profile runs through base, belly, neck and head, so a pin of other sizes keeps
 * its curves between those four.
 */
export function declareBowlingPinPart(
  input: AutoMovieArchetypeBowlingPin.IPartParams = {},
): IAutoMoviePartAssembly {
  const size = { ...BOWLING_PIN_FIGURES, ...input };
  const { stations, radius, middle } = bowlingPinStations<string>(size);
  for (const [up, out] of CROWN)
    stations.push({ y: M.plus(middle, M.times(up, radius)), outer: M.times(out, radius) });
  const colors = { ...BOWLING_PIN_COLORS, ...input.colors };
  const footStations = stations.slice(0, BOWLING_PIN_PIECES[0].to);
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
          BOWLING_PIN_PIECES.map(({ name, from, to, paint }): [string, IStandingBodies.IWeighed] => [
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
