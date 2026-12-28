import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "./BAR_LAYS";
import type { IObjectPart } from "./IObjectPart";
import { barHandle } from "./barHandle";
import { product } from "./product";

type Measure = IObjectPart.Measure;

/** The side of the vessel on which a bar stands: the lay of the bar, its site and its axis. */
const SIDES = {
  left: { lay: "z+x", site: "z+y", place: (out: Measure): readonly [Measure, 0] => [out, 0] },
  right: { lay: "z-x", site: "z+y", place: (out: Measure): readonly [Measure, 0] => [scaled<string>(-1, out), 0] },
  back: { lay: "x-z", site: "x+y", place: (out: Measure): readonly [0, Measure] => [0, scaled<string>(-1, out)] },
} as const;

/**
 * A level bar on two posts that stand in the round wall of an upright vessel, taken from above.
 *
 * @param name The first word of its pieces.
 * @param bar The side on which it stands, its height, and its sizes in metres.
 */
export function wallBar(
  name: string,
  bar: {
    readonly side: keyof typeof SIDES;
    readonly height: Measure;

    /** The outer radius of the wall at that height, and its thickness. */
    readonly wallRadius: Measure;
    readonly wall: Measure;

    /** The whole length of the bar, its radius and the way from the wall to its axis. */
    readonly length: Measure;
    readonly radius: Measure;
    readonly stand: Measure;
    readonly matter: IObjectPart.Matter;
  },
): ReturnType<typeof barHandle> {
  const { lay, site, place } = SIDES[bar.side];
  const apart: Measure = difference<string>(scaled<string>(0.5, bar.length), bar.radius);
  // The round wall falls back beside its middle, so the posts begin inside it there.
  const foot: Measure = difference<string>(
    {
      function: "sqrt",
      of: difference<string>(
        product<string>(bar.wallRadius, bar.wallRadius),
        product<string>(apart, apart),
      ),
    },
    bar.wall,
  );
  const [x, z] = place(foot);
  const handle = barHandle(name, {
    lay,
    at: [x, bar.height, z],
    length: bar.length,
    radius: bar.radius,
    stand: difference<string>(sum<string>(bar.wallRadius, bar.stand), foot),
    matter: bar.matter,
  });
  return { ...handle, site: { ...handle.site, turn: BAR_LAYS[site].site } };
}
