import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluenceMeasuring } from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { tellAt } from "../finding-placing/tellAt";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { trackFrames } from "../frame-moving/trackFrames";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { linkFrame } from "../staging-reporting/linkFrame";
import { pushesOfStop } from "../strike-resolving/pushesOfStop";
import type { IOutside } from "./IOutside";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Write forces on links as forces at places of the world.
 *
 * Physics gives a moment about the origin of the link, so the force acts where that origin goes. It is
 * done once for each measuring, and everybody who asks for some seconds of it only cuts.
 *
 * @param pieces The movement along which they were measured.
 */
export function writeOutside(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { applied, pushes }: Pick<AutoMoviePhysicsInfluenceMeasuring.IMeasured, "applied" | "pushes">,
): IOutside.IActing {
  const { staging, schedule: { seconds } } = timed;
  const places: Map<string, IAutoMovieStagedCurve> = new Map();
  for (const body of new Set(applied.map((one) => one.body))) {
    const own = applied.filter((one) => one.body === body);
    const links: readonly number[] = [...new Set(own.map(({ link }) => link))];
    const tell: IPasses["tell"] = tellAt(timed.passes, ["bodies", body]);
    const interval = lifeOfFrames(staging, seconds, [linkFrame(body, 0)], {
      start: Math.min(...own.map(({ force }) => force.times[0]!)),
      end: Math.max(...own.map(({ force }) => force.times.at(-1)!)),
    });
    if (interval === null) continue;
    const tracked: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames(
      {
        timed,
        pieces,
        frames: links.map((link) => linkFrame(body, link)),
        within: null,
        interval,
        name: `A link of ${staging.bodies[body]!.id}`,
        tell,
      },
    );
    if (tracked.success)
      tracked.value.forEach(({ place }, index) => places.set(`${body}/${links[index]!}`, place));
    // Without its place the force still counts, at the centre of mass.
    else tracked.errors.forEach((error) => tell({ ...error, segments: [] }));
  }
  return {
    forces: applied.map(
      ({ statement, body, link, force, moment }): IOutside.IForce => {
        const at: IAutoMovieStagedCurve | undefined = places.get(
          `${body}/${link}`,
        );
        return {
          statement,
          body,
          force,
          moment,
          ...(at === undefined ? {} : { at }),
        };
      },
    ),
    pushes: pushes.flatMap(
      (
        { second, statement, push: { on: { body }, point, impulse, moment } },
      ): readonly IOutside.IPush[] =>
        pushesOfStop({ statement, body, second, coordinates: new Int32Array(0), at: point, impulse, moment: moment ?? ZERO }).map(
          (one) => ({ ...one, body, second }),
        ),
    ),
  };
}
