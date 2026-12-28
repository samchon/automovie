import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { turnedPiece } from "../object-parts/turnedPiece";
import type { IWindBuild } from "../wind-instrument/IWindBuild";
import { drawFlare } from "../wind-instrument/drawFlare";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The bell of a wind instrument along its own `+Y`, a wall of one thickness from its foot at the
 * origin to its rim.
 *
 * @param bell The radii of its foot and its rim, its length and its wall, metres, and the stations
 *   of its flare between them.
 * @param more Its place, matter and mass, and the finish of its rim and its foot.
 */
export function bellPiece(
  bell: {
    readonly foot: Measure;
    readonly rim: Measure;
    readonly length: Measure;
    readonly wall: Measure;
    readonly flare: readonly IWindBuild.IFlare[];
  },
  more: Omit<IObjectPart.IPiece, "shape" | "volume" | "drawing"> &
    Parameters<typeof drawFlare>[1],
): IObjectPart.IPiece {
  const { rim, banded, ...rest } = more;
  const stationAt = ({ along, open }: IWindBuild.IFlare) => {
    const radius: Measure = plus(times(1 - open, bell.foot), times(open, bell.rim));
    return { y: times(along, bell.length), radius, bore: less(radius, bell.wall) };
  };
  const first = stationAt({ along: 0, open: 0 });
  const [second, ...others] = [...bell.flare, { along: 1, open: 1 }].map(stationAt);
  const stations = [first, second!, ...others] as const;
  return {
    ...turnedPiece([first, second!, ...others], rest),
    drawing: drawFlare<string>(
      stations.map(({ y, radius, bore }) => ({ y, outer: radius, inner: bore })),
      { rim, banded },
    ),
  };
}
