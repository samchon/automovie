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
 * @param roots World roots just measured on these pieces, before any edits.
 * @param pieces The movement along which they were measured.
 */
export function writeOutside(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { applied, pushes }: Pick<AutoMoviePhysicsInfluenceMeasuring.IMeasured, "applied" | "pushes">,
  roots?: ReadonlyMap<number, IAutoMovieStagedCurve>,
): IOutside.IActing {
  const { staging, schedule: { seconds } } = timed;
  const places: Map<string, IAutoMovieStagedCurve> = new Map();
  const needed = new Map<number, { start: number; end: number; links: Set<number> }>();
  for (const { body, link, force } of applied) {
    const own = needed.get(body) ??
      { start: Infinity, end: -Infinity, links: new Set<number>() };
    own.start = Math.min(own.start, force.times[0]!);
    own.end = Math.max(own.end, force.times.at(-1)!);
    own.links.add(link);
    needed.set(body, own);
  }
  for (const [body, own] of needed) {
    const interval = lifeOfFrames(staging, seconds, [linkFrame(body, 0)], own);
    if (interval === null) continue;
    // Other links were measured relative to this root. Even a different
    // interval of the same root can have different fitted coefficients.
    const root = roots?.get(body);
    if (root && own.links.size === 1 && own.links.has(0) &&
        Object.is(interval.start, root.times[0]) && Object.is(interval.end, root.times.at(-1))) {
      places.set(`${body}/0`, root);
      continue;
    }
    const links = [...own.links];
    const tell: IPasses["tell"] = tellAt(timed.passes, ["bodies", body]);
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
    tracked.warnings?.forEach((warning) => tell(warning));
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
