import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

const { plus, less } = MEASURE;

/**
 * A round cap or sleeve about its own `+Y` whose bore ends before one of its ends, such as the
 * rubber foot under a tube or the grip pushed over one.
 *
 * @param outline Its outside from low to high, metres.
 * @param bore The radius of the bore, the end at which it is open and the thickness of the
 *   closed end.
 * @param more Its place, matter and mass.
 */
export function cappedSleeve(
  outline: readonly [ISleeveStation, ISleeveStation, ...ISleeveStation[]],
  bore: {
    readonly radius: Measure;
    readonly open: "above" | "below";
    readonly closed: Measure;
  },
  more: Omit<IObjectPart.IPiece, "shape">,
): IObjectPart.IPiece {
  const foot: Measure = outline[0].y;
  const top: Measure = outline[outline.length - 1]!.y;
  const above: boolean = bore.open === "above";
  /** The height at which the bore ends. */
  const end: Measure = above ? plus(foot, bore.closed) : less(top, bore.closed);
  const skin = outline.map(({ y, radius }) => ({ x: radius, y }));
  return {
    ...more,
    shape: {
      type: "ring",
      profile: above
        ? [
            { x: 0, y: foot },
            ...skin,
            { x: bore.radius, y: top },
            { x: bore.radius, y: end },
            { x: 0, y: end },
          ]
        : [
            { x: bore.radius, y: foot },
            ...skin,
            { x: 0, y: top },
            { x: 0, y: end },
            { x: bore.radius, y: end },
          ],
    },
  };
}

interface ISleeveStation {
  readonly y: Measure;
  readonly radius: Measure;
}
