import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { BOUT_ENDS } from "../stringed-instruments/BOUT_ENDS";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/**
 * The area inside `bowedOutline`, by which the plates and ribs of a body take their part of its
 * mass.
 *
 * Every point of the outline lies a share of one of the three widths across and a share of the
 * length up, so the area is the length times a sum of shares of the widths.
 *
 * @param size The body's length and its three widths.
 * @param form Where the bouts and the waist's corners lie along the body.
 * @param grow Its size as a share of the full one.
 */
export function bowedArea(
  size: Readonly<Record<"bodyLength" | "lowerBout" | "waist" | "upperBout", Measure>>,
  form: AutoMovieArchetypeCello.IOutline,
  grow: number,
): Measure {
  const { waist, lowerEnd = BOUT_ENDS.lower, upperEnd = BOUT_ENDS.upper } = form;
  const lower: IArc = arcOf(form.lower, form.lower, -90, lowerEnd);
  const upper: IArc = arcOf(1 - form.upper, form.upper, -upperEnd, 90);
  // Straight lines join the bouts and the corners of the waist.
  let waisted: Measure = 0;
  let before: Measure = lower.end.up;
  for (const [index, point] of waist.entries()) {
    const after: Measure = waist[index + 1]?.up ?? upper.start.up;
    waisted = plus(waisted, times(0.5 * point.wide, less(after, before)));
    before = point.up;
  }
  const lowerShare: Measure = plus(
    lower.area,
    times(times(0.5, lower.end.wide), less(waist[0]?.up ?? upper.start.up, lower.end.up)),
  );
  const upperShare: Measure = plus(
    upper.area,
    times(
      times(0.5, upper.start.wide),
      less(upper.start.up, waist[waist.length - 1]?.up ?? lower.end.up),
    ),
  );
  // Both halves of the body are alike.
  const whole: number = 2 * grow * grow;
  return times(
    size.bodyLength,
    plus(
      times(times(whole, lowerShare), size.lowerBout),
      times(times(whole, waisted), size.waist),
      times(times(whole, upperShare), size.upperBout),
    ),
  );
}

/** One side of a round bout, in shares of its own width and of the body's length. */
interface IArc {
  /** Between the arc and the body's middle line. */
  readonly area: Measure;
  readonly start: IEnd;
  readonly end: IEnd;
}
type IEnd = Readonly<Record<"wide" | "up", Measure>>;

/** The arc about a middle this far up the body, between two angles from its widest place. */
function arcOf(middle: number, half: number, from: number, to: number): IArc {
  const angle = (degrees: number): number => (degrees * Math.PI) / 180;
  const at = (degrees: number): IEnd => ({
    wide: times(0.5, cosine(degrees)),
    up: plus(middle, times(half, sine(degrees))),
  });
  const primitive = (degrees: number): Measure =>
    plus(0.5 * angle(degrees), times(0.25, sine(2 * degrees)));
  return {
    area: times(0.5 * half, less(primitive(to), primitive(from))),
    start: at(from),
    end: at(to),
  };
}
