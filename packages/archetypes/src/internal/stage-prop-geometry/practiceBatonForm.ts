import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/** How many rings are moulded round the grip. */
const RINGS: number = 12;

/** One ring from its groove over its crest, as shares of the radius and of the pitch. */
const RING = [
  [0.88, 0.04],
  [0.88, 0.24],
  [0.97, 0.36],
  [0.97, 0.88],
] as const;

/** A rounded end, as shares of the radius and, in from the end, of the diameter. */
const END = [
  [0, 0],
  [0.5, 0.07],
  [0.8, 0.2],
  [0.95, 0.35],
  [1, 0.5],
] as const;

/**
 * A moulded baton about its own middle, with a rounded butt and tip and rings under the hand
 * that holds it.
 */
export function practiceBatonForm<D extends string>(
  size: Readonly<Record<"diameter" | "length" | "hold" | "gripLength", IDetailForm.Length<D>>>,
): IDetailForm.Form<D> {
  const { diameter, length, hold, gripLength } = size;
  // The rings take the middle eight tenths of the hand's place.
  const foot = sum<D>(sum<D>(hold, scaled<D>(-0.4, gripLength)), scaled<D>(-0.5, length));
  const end = (side: 1 | -1) =>
    END.map(([radius, rise]) => ({
      x: scaled<D>(scaled<D>(0.5, radius), diameter),
      y: sum<D>(scaled<D>(scaled<D>(0.5, side), length), scaled<D>(scaled<D>(scaled<D>(-0.5, side), rise), diameter)),
    }));
  return AutoMovieArchetypeSketch.revolve<D>([
    ...end(-1),
    { x: scaled<D>(0.5, diameter), y: foot },
    ...Array.from({ length: RINGS }, (_, ring) =>
      RING.map(([radius, height]) => ({
        x: scaled<D>(scaled<D>(0.5, radius), diameter),
        y: sum<D>(foot, scaled<D>(quotient<D>(scaled<D>(0.8, sum<D>(ring, height)), RINGS), gripLength)),
      })),
    ).flat(),
    { x: scaled<D>(0.5, diameter), y: sum<D>(foot, scaled<D>(0.8, gripLength)) },
    ...end(1).reverse(),
  ]);
}
