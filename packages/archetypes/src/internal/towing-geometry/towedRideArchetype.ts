import { AutoMovieEngineMotionTrajectory } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IArchetypeTowingFront } from "./IArchetypeTowingFront";
import type { IArchetypeTowingPrepared } from "./IArchetypeTowingPrepared";
import { checkSteeringArchetypeTowing } from "./checkSteeringArchetypeTowing";
import { prepareArchetypeTowing } from "./prepareArchetypeTowing";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/**
 * A trailer towed by a leader: the trailer's coupling held on the leader's
 * hitch at every second, and its axle following as a single-axle trailer does,
 * its heading lagging into the turns.
 */
export function towedRideArchetype<
  LeaderId extends string,
  LeaderDimension extends string,
  Id extends string,
  Dimension extends string,
>(
  leader: AutoMovieArchetypeRide.IRide<LeaderId, LeaderDimension>,
  hitch: LeaderId,
  trailer: AutoMovieArchetype<Id, Dimension>,
  coupling: Id,
  options: AutoMovieArchetypeRide.ITowedOptions<Id, Dimension> = {},
): AutoMovieArchetypeRide.ITowedWithLeader<LeaderId, LeaderDimension, Id, Dimension> {
  const geometry: IArchetypeTowingPrepared<Id> = prepareArchetypeTowing(
    trailer,
    coupling,
    options,
  );
  const front: IArchetypeTowingFront<Id> | null = geometry.front;
  // The hitch is one contact of the leader, read by itself on every route.
  function hitchAt(t: number): IAutoMovieVector3 {
    return leader.frame(hitch, t).translation;
  }
  function groundAt(t: number): number {
    return leader.plan.at(t).placement.translation.y;
  }
  const end: number = Math.max(leader.duration, 1e-3);
  const start: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    leader.at(0).placement,
    "z",
  );
  const yaw: number = Math.atan2(start.x, start.z);

  // The headings, radians about +Y: the first link's turning toward the hitch at its sideways speed over its reach; a second link's toward the pivot at the pivot's sideways speed over the body's length.
  const heading: IAutoMovieIntegrateMotionTrajectory.ITrajectory = (() => {
    return AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (
        t: number,
        x: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate => {
        const ahead: IAutoMovieVector3 = hitchAt(t + 5e-4);
        const behind: IAutoMovieVector3 = hitchAt(t - 5e-4);
        const vx: number = (ahead.x - behind.x) / 1e-3;
        const vz: number = (ahead.z - behind.z) / 1e-3;
        const theta: number = x[0]!;
        const centre: IAutoMovieVector3 = hitchAt(t);
        const reach: number = geometry.height(
          centre.y,
          geometry.ground(centre, theta, groundAt(t)),
        ).reach;
        const rate: number =
          (vx * Math.cos(theta) - vz * Math.sin(theta)) / reach;
        if (front === null) return { dx: [rate] };
        const reachRate: number =
          (geometry.height(ahead.y, groundAt(t + 5e-4)).reach -
            geometry.height(behind.y, groundAt(t - 5e-4)).reach) /
          1e-3;
        const px: number =
          vx - reachRate * Math.sin(theta) - reach * rate * Math.cos(theta);
        const pz: number =
          vz - reachRate * Math.cos(theta) + reach * rate * Math.sin(theta);
        const phi: number = x[1]!;
        return {
          dx: [
            rate,
            (px * Math.cos(phi) - pz * Math.sin(phi)) / geometry.body,
          ],
        };
      },
      x0: front === null ? [yaw] : [yaw, yaw],
      start: 0,
      end: end,
    });
  })();

  checkSteeringArchetypeTowing(trailer, front, heading);
  const lines = new Map<string, AutoMovieArchetypeRide.ILine>();
  for (const line of options.lines ?? []) {
    if (line.points.length < 2)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: trailer.archetype,
        axis: line.id,
        value: line.points.length,
        feasible: { kind: "range", minimum: 2, maximum: null, unit: "" },
        reason: `the line ${line.id} has ${line.points.length} points`,
        fix: "give the line its two ends at least",
      });
    if (!lines.has(line.id)) lines.set(line.id, line);
  }

  /**
   * The span owner resolves the posed endpoint before world placement.
   */
  function world(
    model: Readonly<ITowedWorldModel>,
    where: IAutoMovieTransform,
    end: AutoMovieArchetypeSpan.IEnd,
  ): IAutoMovieVector3 {
    return AutoMovieArchetypeFrame.point(
      where,
      AutoMovieArchetypeSpan.locate(
        model.archetype,
        end,
        model.parts,
        model.affordances,
      ),
    );
  }
  /**
   * Solve the current support once. Only a demanded frame or line lays its
   * geometry.
   */
  function read(
    t: number,
  ): AutoMovieArchetypeRide.ITowedSample<Id> & {
    leader: AutoMovieArchetypeRide.ISample<LeaderId, LeaderDimension>;
    full(): AutoMovieArchetypeRide.ISample<Id, Dimension>;
  } {
    const reading: AutoMovieArchetypeRide.IReading<LeaderId, LeaderDimension> | undefined = leader.read?.(
      t,
    );
    const sample: AutoMovieArchetypeRide.ISample<LeaderId, LeaderDimension> = reading?.sample ?? leader.at(t);
    const state: readonly number[] = heading.at(t).x;
    const theta: number = state[0]!;
    const phi: number = front === null ? theta : state[1]!;
    const point: IAutoMovieVector3 = reading === undefined
      ? hitchAt(t)
      : reading.frame(hitch).translation;
    const posed: AutoMovieArchetype<Id, Dimension> =
      options.pose?.(sample.trajectory) ?? trailer;
    const solved: ReturnType<typeof geometry.pose> = geometry.pose(
      point,
      geometry.ground(point, theta, groundAt(t)),
      theta,
      phi,
    );
    const placement: IAutoMovieTransform = solved.placement;
    const steered: AutoMovieArchetype<Id, Dimension> =
      Object.keys(solved.travels).length === 0
        ? posed
        : posed.articulate({ ...posed.state, ...solved.travels });
    const local: IAutoMovieVector3 =
      steered.affordance(coupling).frame.translation;
    const achieved: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
      placement,
      local,
    );
    const scale: number = Math.max(
      ...[point, local, placement.translation].flatMap(
        (p: IAutoMovieVector3): number[] => [
          Math.abs(p.x),
          Math.abs(p.y),
          Math.abs(p.z),
        ],
      ),
    );
    const error: number = Math.hypot(
      achieved.x - point.x,
      achieved.y - point.y,
      achieved.z - point.z,
    );
    if (error > 64 * Number.EPSILON * scale)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: trailer.archetype,
        axis: "coupling",
        value: achieved,
        feasible: null,
        reason:
          "The posed source coupling does not close on its declared supported geometry",
        fix: "Keep the source coupling on its declared axle/drawbar and preserve those frames in pose.",
      });
    function pointAt(part: AutoMovieArchetypeRide.ILinePoint): IAutoMovieVector3 {
      if (part.type === "leader")
        return world(sample.archetype, sample.placement, part.leader);
      if (part.type === "trailer")
        return world(steered, placement, part.trailer);
      return { ...part.held(t) };
    }
    return {
      leader: sample,
      placement,
      frame: (id: Id): IAutoMovieTransform =>
        AutoMovieArchetypeFrame.compose(
          placement,
          steered.affordance(id).frame,
        ),
      tail: (id: string): ReturnType<AutoMovieArchetypeRide.ITowedSample<Id>["tail"]> => {
        const line: AutoMovieArchetypeRide.ILine | undefined = lines.get(id);
        return line === undefined
          ? undefined
          : [pointAt(line.points.at(-2)!), pointAt(line.points.at(-1)!)];
      },
      full: (): AutoMovieArchetypeRide.ISample<Id, Dimension> => ({
        archetype: steered,
        placement,
        trajectory: { ...sample.trajectory, placement },
        ...(options.lines === undefined
          ? {}
          : {
              lines: options.lines.map(
                (line: AutoMovieArchetypeRide.ILine): AutoMovieArchetypeRide.ILineState => ({
                  id: line.id,
                  radius: line.radius,
                  points: line.points.map(pointAt),
                }),
              ),
            }),
      }),
    };
  }
  function at(t: number): AutoMovieArchetypeRide.ISample<Id, Dimension> {
    return read(t).full();
  }
  return {
    plan: leader.plan,
    duration: leader.duration,
    instants: leader.instants,
    at,
    readTow: (t: number): AutoMovieArchetypeRide.ITow<LeaderId, LeaderDimension, Id, Dimension> => {
      const sample = read(t);
      return { leader: sample.leader, trailer: sample.full() };
    },
    geometry: read,
    // A contact's frame reads the solved support only; the lines are laid by `at` alone.
    frame: (id: Id, t: number): IAutoMovieTransform =>
      read(t).frame(id),
  };
}

/** The posed model a line end is found on: the leader's or the trailer's. */
interface ITowedWorldModel {
  /** The model's archetype name, which a refusal names. */
  archetype: string;

  /** The model's parts in its current pose. */
  parts: readonly IAutoMovieModelPart[];

  /** The model's contacts in its current pose. */
  affordances: readonly IAutoMovieAffordance[];
}
