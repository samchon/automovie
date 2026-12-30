import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { bindStarts } from "../frame-moving/bindStarts";
import { relativeTo } from "../frame-moving/relativeTo";
import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPasses } from "../leg-solving/IPasses";
import { clockWay } from "../schedule-setting/clockWay";
import { unitOf } from "../staging-opening/unitOf";
import { rigWeights } from "../target-solving/rigWeights";
import type { IWay } from "./IWay";
import { freeWay } from "./freeWay";
import { heightsOfWay } from "./heightsOfWay";
import { limitTrack } from "./limitTrack";
import { limitWay } from "./limitWay";
import { placeAtStart } from "./placeAtStart";
import { slopeOnWay } from "./slopeOnWay";
import { timeWay } from "./timeWay";

/**
 * Lay every declared path in space and find its least seconds.
 *
 * A course of two points and more begins at the first of them. One that states a single
 * place, or a route, begins where the body's start puts its frame. A way whose points
 * alone decide its pace is laid over time, once their moments have seconds, so its thing
 * does not halt at them.
 *
 * Where the limits of the rig cannot be followed along a way, or leave it no time, that is told
 * and the way takes the time that it is given. A speed that is stated at an end bounds the time
 * from above without any limit too.
 *
 * A course that cannot be followed as it is stated has the nearest way beside its finding, and that
 * one is laid. One that leaves no way at all costs its own statement alone: every other way stands beside
 * its finding.
 */
export function layWays(
  props: ILegRead & { readonly passes: IPasses },
): IAutoMovieStagingResult<readonly IWay[], readonly IWay[]> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const ways: IWay[] = [];
  let preparedOrder: clockWay.IMomentOrder | undefined;
  let weights: ReturnType<typeof rigWeights> | undefined;
  let wayProps: (ILegRead & { readonly passes: IPasses }) | undefined;
  let currentStatement: number = -1;
  const costs = (): ReturnType<typeof rigWeights> => (weights ??= rigWeights());
  const momentOrder = (): clockWay.IMomentOrder =>
    (preparedOrder ??= clockWay.prepare(props.staging));
  const statements = props.staging.statements;
  for (let statement: number = 0; statement < statements.length; ++statement) {
    const resolved: IAutoMovieResolvedStatement = statements[statement]!;
    if (
      resolved.statement.type !== "path" || resolved.statement.course.type === "rate"
    )
      continue;
    if (wayProps === undefined) {
      const sharedStarts: IPasses["startsOf"] =
        props.passes.startsOf ?? bindStarts(props.passes).startsOf;
      const passes: IPasses = {
        ...props.passes,
        startsOf: sharedStarts,
        tell: (finding) =>
          props.passes.tell(placeFinding(props.staging, currentStatement, finding)),
      };
      wayProps = { ...props, passes };
    }
    currentStatement = statement;
    const way: IAutoMovieStagingResult<IWay> = layWay(
      wayProps,
      ways,
      statement,
      resolved,
      resolved.statement,
      resolved.statement.course,
      momentOrder,
      costs,
    );
    if (way.success) {
      ways.push(way.value);
      continue;
    }
    for (let i: number = 0; i < way.errors.length; ++i)
      errors.push(placeFinding(props.staging, statement, way.errors[i]!));
  }
  return errors.length > 0
    ? { success: false, value: ways, errors }
    : { success: true, value: ways };
}

type Course = AutoMovieKinematicsPathLaying.ICourse["course"];

function layWay(
  { passes, staging, reads, demand }: Parameters<typeof layWays>[0],
  before: readonly IWay[],
  statement: number,
  resolved: IAutoMovieResolvedStatement,
  path: IWay["path"],
  whole: Course,
  momentOrder: () => clockWay.IMomentOrder,
  costs: typeof rigWeights,
): IAutoMovieStagingResult<IWay> {
  const [frame, within] = resolved.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
  const start: IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.IEnd> = beginOf(
    passes,
    staging,
    frame,
    within,
    whole,
  );
  if (!start.success) return start;

  // The first of several points is the begin and no longer a point of the course.
  const leads: boolean = whole.type === "points" && whole.points.length > 1;
  const moments: readonly (number | null)[] = momentsOf(resolved, whole);
  const stated: readonly (number | null)[] = leads ? moments.slice(1) : moments;
  // Only a keyed pace leaves the time to the points. The end of the way is known without.
  const all: boolean = path.pace.type === "keyed" &&
    stated.slice(0, -1).every((
    moment,
  ) => moment !== null);
  const open: IWay = {
    statement,
    path,
    frame,
    in: within,
    course: {
      type: "course",
      ...heightsOfWay(
        { passes, staging },
        leads && whole.type === "points"
          ? { ...whole, points: whole.points.slice(1) }
          : whole,
        frame,
        within,
      ),
      start: start.value,
      ...(leads ? { skipped: 1 } : {}),
      seconds: null,
      ...(whole.attitude.type === "keyed" && !(all && whole.type === "points")
        ? { keyPoints: keyPoints(resolved, moments, leads, whole.attitude.keys.length) }
        : {}),
      ...surfaceOf(staging, whole, within),
    },
    moments: all
      ? Int32Array.from(stated.map((moment) => moment ?? resolved.to))
      : null,
    marks: stated.flatMap(
      (moment, point): readonly (readonly [number, number])[] =>
        moment === null || (point === stated.length - 1 && moment === resolved.to)
          ? []
          : [[point, moment]],
    ),
    laid: null,
    along: [],
    shortest: null,
  };
  if (all) return { success: true, value: open };

  const answer: IAutoMovieStagingResult<
    AutoMovieKinematicsPathLaying.ILaid,
    AutoMovieKinematicsPathLaying.ILaid | null
  > = passes.layWay(unitOf(staging, statement), {
    way: open.course,
    tolerance: staging.staging.tolerance,
  });
  const laid: AutoMovieKinematicsPathLaying.ILaid | null = answer.value;
  if (laid === null)
    return { success: false, value: null, errors: [...findingsOf(answer)] };
  findingsOf(answer).forEach((finding) => passes.tell(finding));
  const along: ReturnType<typeof limitWay> = limitWay({
    passes,
    staging,
    reads,
    demand,
    before,
    way: open,
    laid,
    momentOrder,
    costs,
  });
  findingsOf(along).forEach((finding) => passes.tell(finding));
  const way: IWay = {
    ...open,
    laid,
    ...(along.value ?? { along: [limitTrack(laid.place, {}, null)] }),
  };
  const time = (duration: number | null): ReturnType<IPasses["timeWay"]> =>
    timeWay({ passes, staging, way, laid, duration, marks: [] });
  if (path.pace.type !== "fastest" && !way.along.some(isLimited)) {
    const { place } = laid;
    const last: IAutoMovieVector3 | null = whole.type === "points"
      ? (whole.points.at(-1)!.velocity ?? null)
      : null;
    const speed: number = slopeOnWay(place, 0, way.course.start.rate) +
      slopeOnWay(place, 1, last);
    // Without a limit and a speed at an end the way takes the time it is given. A keyed one is
    // bounded by its marks, which have no seconds yet.
    if (speed === 0 || path.pace.type === "keyed")
      return { success: true, value: way };
    // Nothing then gives a least time. Any time that both speeds allow tells the greatest one, and
    // the way at their sum is one. What refuses a pace here refuses it at its own seconds, too.
    const least: ReturnType<IPasses["timeWay"]> = time(null);
    const bounded: ReturnType<IPasses["timeWay"]> = least.success
      ? least
      : time(1 / speed);
    return {
      success: true,
      value: { ...way, shortest: bounded.success ? bounded.value : null },
    };
  }
  const shortest: ReturnType<IPasses["timeWay"]> = time(null);
  // What forbids a part of a timing is told where the way is played, at the seconds that it then has.
  if (shortest.success || shortest.value === null)
    findingsOf(shortest).forEach((
    finding,
  ) => passes.tell(finding));
  return {
    success: true,
    value: shortest.value === null
      ? freeWay(way)
      : { ...way, shortest: shortest.value },
  };
}

/** Match keys before the first point becomes the start and loses its index. */
function keyPoints(
  resolved: IAutoMovieResolvedStatement,
  moments: readonly (number | null)[],
  leads: boolean,
  count: number,
): NonNullable<AutoMovieKinematicsPathLaying.ICourse["keyPoints"]> {
  const points: Map<number, number | "begin" | "end"> = new Map();
  const { moments: named } = resolved;
  points.set(named[0]!, "begin");
  moments.forEach((moment, index) => {
    if (moment === null || points.has(moment)) return;
    points.set(moment, leads ? (index === 0 ? "begin" : index - 1) : index);
  });
  if (!points.has(named[1]!)) points.set(named[1]!, "end");
  // The attitude keys are the last moment references of a path.
  return Array.from(
    named.subarray(-count),
    (moment) => points.get(moment) ?? null,
  );
}

/** Where a course begins, in the frame in which it is stated. */
function beginOf(
  passes: IPasses,
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
  within: IAutoMovieResolvedFrame,
  course: Course,
): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.IEnd> {
  if (course.type !== "points" || course.points.length === 1) {
    const start = placeAtStart({
      passes,
      staging,
      frame,
      within,
    });
    return start.success
      ? {
          success: true,
          value: {
            at: start.value.at,
            along: null,
            bend: null,
            rate: start.value.rate,
          },
        }
      : start;
  }
  const first: (typeof course.points)[number] = course.points[0]!;
  const speed: number = first.velocity === undefined
    ? 0
    : AutoMovieGeometryVector3.length(first.velocity);
  const rate: IAutoMovieVector3 | null = first.velocity !== undefined && speed > 0
    ? first.velocity
    : null;
  return {
    success: true,
    value: {
      at: {
        position: first.place,
        // Only keys state an attitude. Any other one follows from the way itself.
        rotation: course.attitude.type === "keyed" ? course.attitude.keys[0]!.rotation : AutoMovieGeometryQuaternion.identity(),
      },
      along: rate === null ? null : AutoMovieGeometryVector3.scale(rate, 1 / speed),
      bend: null,
      rate,
    },
  };
}

/** The moment of each point in the order of the course, `null` where it states none. */
function momentsOf(
  resolved: IAutoMovieResolvedStatement,
  course: Course,
): readonly (number | null)[] {
  if (course.type === "route") return course.pieces.map(() => null);
  const points: readonly { readonly at?: unknown }[] = course.type === "points"
    ? course.points
    : course.places;
  // Both moments of the interval stand before those of the course. A point without one has
  // no place in that list.
  let next: number = 2;
  return points.map(({ at }) => (at === undefined
    ? null
    : resolved.moments[next++]!));
}

/** The surface that carries a course, and the solid that it names, in the frame of the course. */
function surfaceOf(
  staging: IAutoMovieResolvedStaging,
  course: Course,
  on: IAutoMovieResolvedFrame,
): Pick<AutoMovieKinematicsPathLaying.ICourse, "surface" | "solid"> {
  if (course.type !== "surface" || on.type !== "fixed" || on.site === -1)
    return { surface: null };
  const { rig } = staging.bodies[on.body]!.rig;
  const surface: IAutoMovieRigSurface = rig.sites![on.site]!.surface;
  let solid: IAutoMovieRigSolid | undefined;
  if (surface.type === "solid") {
    for (let i: number = 0; i < rig.links.length && solid === undefined; ++i) {
      const solids = rig.links[i]!.solids;
      for (let j: number = 0; j < solids.length; ++j)
        if (solids[j]!.id === surface.solid) {
          solid = solids[j];
          break;
        }
    }
  }
  if (solid === undefined) return { surface };
  return {
    surface,
    solid: solid.kind === "terrain"
      ? solid
      : { ...solid, transform: relativeTo(on.transform, solid.transform) },
  };
}

function isLimited(track: AutoMovieKinematicsPathTiming.ITrack): boolean {
  return track.speed !== null ||
    track.acceleration !== null ||
    track.braking !== null ||
    track.jerk !== null;
}
