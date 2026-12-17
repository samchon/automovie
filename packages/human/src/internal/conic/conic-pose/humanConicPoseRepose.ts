import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";

import { humanConicPoseHalves } from "./humanConicPoseHalves";
import { humanConicPoseMap } from "./humanConicPoseMap";
import { humanConicPosePath } from "./humanConicPosePath";
import { humanConicPoseTwist } from "./humanConicPoseTwist";

/**
 * A family carried to a pose: its centres and `up` as given, its halves keeping every set-back, its stations mapped, and the roll its
 * joints' twists ask for. Its section values, layout and relief nets are the family's own arrays; where no station moves, so are its
 * `knots`, `tips`, curvature window and reliefs. `station` maps a station of the reference family to the posed one.
 *
 * A family that already rolls its chart (`roll`) keeps that roll on mapped knots; such a family whose joints also twist is refused,
 * since one roll would have to carry both. A family's origin line (`origin`) is its own array too: one shift per knot in the section
 * chart, which the posed path carries with its frames, so it needs no mapping when the knots' stations are mapped.
 *
 * `stations` says what moved the centres. A pose (`"pose"`) keeps every bone's length, so the stations are mapped by `map`, of slope
 * one on every run. A person's segment lengths (`"material"`) stretch the runs themselves: the family keeps its stations as the
 * reference's material coordinate and its consumer reads the person's path through `AutoMovieHumanMaterialPath`, so no station is
 * mapped here and `station` is null. The pose map must not carry a length: it puts a bone's whole change of length into the span of
 * the turn before it, and refuses a bone shortened by more than that span.
 */
export function humanConicPoseRepose(
  family: IAutoMovieHumanConicLoft.IFamily,
  centres: AutoMovieVector3Tuple[],
  up: AutoMovieVector3Tuple,
  carried: IAutoMovieHumanConicPose.ReposeCarried,
  stations: "pose" | "material" = "pose",
  stiff?: (run: number) => boolean,
): IAutoMovieHumanConicPose.IReposeResult {
  const posed: number[] = humanConicPoseHalves(
    family.centres,
    family.halves,
    centres,
  );
  const station: ((station: number) => number) | null = centres.length < 3 || stations === "material"
    ? null
    : humanConicPoseMap(
        humanConicPosePath(family.centres, family.halves),
        humanConicPosePath(centres, posed),
      );
  const twisted: IAutoMovieHumanConicLoft.IRoll | undefined = centres.length < 3
    ? undefined
    : humanConicPoseTwist(
        family,
        { centres, halves: posed, up },
        carried,
        stiff,
      );
  if (twisted !== undefined && family.roll !== undefined)
    throw new Error("pose: " + family.name + " rolls its chart and its joints twist");
  function tip(
    end: IAutoMovieHumanConicLoft.ITip | null,
  ): IAutoMovieHumanConicLoft.ITip | null {
    return (end === null || station === null
      ? end
      : { ...end, from: station(end.from), tip: station(end.tip) });
  }
  const match: IAutoMovieHumanConicLoft.ICurvatureMatch | undefined =
    family.curvatureMatch;
  return {
    station,
    family: {
      ...family,
      centres,
      halves: posed,
      up,
      ...(twisted !== undefined ? { roll: twisted } : family.roll === undefined || station === null ? {} : { roll: { ...family.roll, knots: family.roll.knots.map(station) } }),
      ...(station === null
        ? {}
        : {
            knots: family.knots.map(station),
            // The two ramps can straddle a turn. Map each boundary just as
            // the measured sections move, preserving the section anchor.
            ...(match === undefined
              ? {}
              : {
                  curvatureMatch: {
                    anchor: match.anchor,
                    stations: [
                      station(match.stations[0]),
                      station(match.stations[1]),
                      station(match.stations[2]),
                      station(match.stations[3]),
                    ] as const,
                  },
                }),
            ...(family.tips === undefined ? {} : { tips: [tip(family.tips[0]), tip(family.tips[1])] as [IAutoMovieHumanConicLoft.ITip | null, IAutoMovieHumanConicLoft.ITip | null] }),
            ...(family.reliefs === undefined ? {} : { reliefs: family.reliefs.map((
              relief: NonNullable<IAutoMovieHumanConicLoft.IFamily["reliefs"]>[number],
            ): NonNullable<IAutoMovieHumanConicLoft.IFamily["reliefs"]>[number] => ({ ...relief, stations: { start: station(relief.stations.start), end: station(relief.stations.end) } })) }),
          }),
    },
  };
}
