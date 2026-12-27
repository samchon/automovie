import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeHoseLine.Dimension;

/**
 * The outside of a fog nozzle from its swivel to its bumper: shares of the length, and of the
 * way from the passage to the widest place.
 */
const OUTSIDE = [
  [0, 0.8],
  [0.015, 1],
  [0.1, 1],
  [0.13, 0.7],
  [0.18, 0.66],
  [0.42, 0.66],
  [0.47, 0.9],
  [0.5, 1],
  [0.7, 1],
  [0.73, 0.8],
  [0.84, 0.8],
  [0.87, 1],
  [0.97, 1],
  [1, 0.86],
] as const;

/** The nozzle with its waist for the hand, its valve body and its bumper round the open passage. */
export function drawHoseNozzle(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const length = quantity<Dimension>("nozzle");
  const outer = scaled<Dimension>(0.5, quantity("nozzleDiameter"));
  const bore = scaled<Dimension>(0.5, quantity("bore"));
  const outlet = scaled<Dimension>(0.5, quantity("outlet"));
  // The passage narrows evenly from the hose's bore to the outlet.
  const profile = OUTSIDE.map(([up, share]) => ({
    x: sum(
      scaled<Dimension>(
        1 - share,
        sum(scaled(1 - up, bore), scaled(up, outlet)),
      ),
      scaled<Dimension>(share, outer),
    ),
    y: scaled<Dimension>(up, length),
  }));
  return [
    {
      part: "nozzle",
      form: Sketch.revolve<Dimension>([
        ...profile,
        { x: outlet, y: length },
        { x: bore, y: 0 },
        profile[0]!,
      ]),
    },
  ];
}
