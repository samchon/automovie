import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { frameParts } from "../motion-measuring/frameParts";
import { heldCoordinate } from "../motion-measuring/heldCoordinate";
import { keepBearings } from "../motion-measuring/keepBearings";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";
import { prepareEfforts } from "../motion-measuring/prepareEfforts";
import { reachTied } from "../motion-measuring/reachTied";
import { sourceEffort } from "../motion-measuring/sourceEffort";
import { walkBetweenLinks } from "../rig-asking/walkBetweenLinks";
import type { IAskedLimit } from "./IAskedLimit";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { sourcePress } from "./sourcePress";

/** Share of a limit to which a force or an effort is read, because nothing bounds it between two instants. */
const READ: number = 1 / 1000;

/**
 * What a body can bear and exert: the force on each of its sites, pressing and pulling, and the
 * strength of each of its coordinates. One that states no strength is asked too, so that its need is
 * told, unless a coupling ties it to one that states its own and answers for both.
 *
 * @param effort Whether the strengths are asked for. Each of them needs the forces of all links
 * behind its coordinate at every instant that is read.
 * @param stated Seconds in which the author stated what a meeting does. There the figure would
 * judge that choice and not the motion, so it is not asked.
 * @param measure Reads what the contacts bear, once for all limits.
 */
export function loadLimits(
  context: IMeasureContext,
  number: number,
  stated: readonly IAutoMovieMotionInterval[],
  effort: boolean,
  measure: ReturnType<typeof keepBearings> = keepBearings(prepareBearingMeasure(context)),
): readonly IAskedLimit[] {
  const { motion, staging } = context;
  const { rig } = staging.bodies[number]!;
  const isOn = (frame: IAutoMovieResolvedFrame, site: number): boolean =>
    frameParts(frame).some(
      (part) => part.type !== "derived" && part.body === number && part.site === site,
    );
  const sites: readonly IAskedLimit[] = rig.rig.sites?.flatMap((
    { id, load, pull },
    site,
  ) => {
    if (load === undefined && pull === undefined) return [];
    const relations: readonly IAutoMovieStagedRelation[] = motion.relations.filter((
      { a, b },
    ) => isOn(a, site) || isOn(b, site));
    if (relations.length === 0) return [];
    const known: Map<string, IMeasureSource> = new Map();
    const press = (interval: IAutoMovieMotionInterval): IMeasureSource => {
      const key: string = `${interval.start} ${interval.end}`;
      let found: IMeasureSource | undefined = known.get(key);
      if (!found) {
        found = sourcePress(context, relations, interval, measure);
        known.set(key, found);
      }
      return found;
    };
    return [
      ...(load === undefined ? [] : [askLimit(id, "load", load, "N", (
        interval,
      ) => [askWithin(press(interval), -Infinity, load, 0, READ * load)])]),
      ...(pull === undefined ? [] : [askLimit(id, "pull", pull, "N", (
        interval,
      ) => [askWithin(press(interval), -pull, Infinity, 0, READ * pull)])]),
    ];
  }) ?? [];
  const { followersOf, leadersOf } = AutoMovieGeometryRigRoomOperations;
  const isStrong = (coordinate: number): boolean => coordinateFreedomOf(rig, coordinate)?.strength !== undefined;
  const ties = rig.couplings.filter((coupling) => heldCoordinate(coupling) === null).map((coupling) => ({
    coordinates: coupling.type === "loop"
      ? walkBetweenLinks(rig, coupling.a.link, coupling.b.link).flatMap((link) => {
          const { first, count } = rig.links[link]!;
          return Array.from({ length: count }, (_, index) => first + index);
        })
      : followersOf(coupling).flatMap((follower) => [follower, ...leadersOf(coupling, follower)]),
  }));
  const worked: readonly number[] = [...(effort ? rig.coordinates.keys() : [])]
    .filter((coordinate) => coordinateFreedomOf(rig, coordinate) !== null &&
      (isStrong(coordinate) || !reachTied(ties, [coordinate], () => false).some(isStrong)));
  let efforts: ReturnType<typeof prepareEfforts> | null = null;
  const strengths: readonly IAskedLimit[] = worked.map((coordinate, question) =>
    askLimit(nameCoordinate(rig, coordinate), "strength", 1, "share", (interval) => {
      efforts ??= prepareEfforts(context, number, worked.map((one) => [one]), measure);
      return [askWithin(
        sourceEffort(context, { body: number, coordinates: Int32Array.of(coordinate), shares: null }, interval, efforts, question),
        -Infinity, 1, 0, READ,
      )];
    }));
  return [...sites, ...strengths].map((one) => ({ ...one, without: stated }));
}
