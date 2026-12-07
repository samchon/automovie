import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeDragged } from "../../vehicles/AutoMovieArchetypeDragged";
import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { prepareQuadrupedFootingArchetype } from "../quadruped-footing/prepareQuadrupedFootingArchetype";
import { EQUINE_HARNESS_ENDS } from "./EQUINE_HARNESS_ENDS";
import { EQUINE_HARNESS_ESTIMATES } from "./EQUINE_HARNESS_ESTIMATES";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { AutoMovieArchetypeEquineDraggedLoad } from "../../animals/AutoMovieArchetypeEquineDraggedLoad";
import { rotateBetweenUnitDirections } from "../articulated-placement/rotateBetweenUnitDirections";
import { UP } from "../world-axes/UP";
import { ZERO } from "../world-axes/ZERO";
import { EQUINE_DRAGGED_LOAD_HALF } from "./EQUINE_DRAGGED_LOAD_HALF";

/**
 * Admit trace length and draught, then keep the harness endpoint pairing as the horse's ride advances.
 */
export function createEquineDraggedLoadArchetype(
  ride: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  horse: AutoMovieArchetype<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  load: AutoMovieArchetype<
    AutoMovieArchetypeDragged.Affordance,
    AutoMovieArchetypeDragged.Dimension
  >,
  params: AutoMovieArchetypeEquineDraggedLoad.IParams,
): AutoMovieArchetypeEquineDraggedLoad.IRide {
  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    maximum: number | null = null,
  ): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: load.archetype,
      axis,
      value,
      feasible:
        maximum === null
          ? null
          : { kind: "range", minimum: 0, maximum, unit: "N" },
      reason,
      fix: "Declare a draught the horse can pull and a positive trace length.",
    });
  }
  const depth: number = params.depth ?? 0;
  const lift: number = params.lift ?? 0;
  const raise: number = params.raise ?? 1;
  const lifts: readonly AutoMovieArchetypeEquineDraggedLoad.ILift[] =
    params.lifts ?? [];
  if (params.length <= 0)
    refuse("length", params.length, "the trace must be a positive length");
  if (depth < 0 || lift < 0 || raise <= 0)
    refuse(
      "depth",
      depth,
      "depth and lift must be nonnegative and the raise positive",
    );
  if (params.draught < 0 || params.capacity <= 0)
    refuse(
      "draught",
      params.draught,
      "draught and capacity must be declared",
    );
  if (params.draught > params.capacity)
    refuse(
      "draught",
      params.draught,
      `the load's declared draught exceeds the horse's ${params.capacity} N capacity`,
      params.capacity,
    );
  // Each end's place among the horse's parts, resolved once where they enter; every sample keeps their order.
  const draftAt: Readonly<
    Record<AutoMovieArchetypeEquineDraggedLoad.Side, number>
  > = {
    left: horse.parts.findIndex(
      (part: IAutoMovieModelPart): boolean =>
        part.id === EQUINE_HARNESS_ENDS.draft.left,
    ),
    right: horse.parts.findIndex(
      (part: IAutoMovieModelPart): boolean =>
        part.id === EQUINE_HARNESS_ENDS.draft.right,
    ),
  };
  const bitAt: Readonly<
    Record<AutoMovieArchetypeEquineDraggedLoad.Side, number>
  > = {
    left: horse.parts.findIndex(
      (part: IAutoMovieModelPart): boolean =>
        part.id === EQUINE_HARNESS_ENDS.bit.left,
    ),
    right: horse.parts.findIndex(
      (part: IAutoMovieModelPart): boolean =>
        part.id === EQUINE_HARNESS_ENDS.bit.right,
    ),
  };
  const ends: IAutoMovieVector3[] = (["left", "right"] as const).map(
    (side: AutoMovieArchetypeEquineDraggedLoad.Side): IAutoMovieVector3 =>
      horse.parts[draftAt[side]]?.transform?.translation ??
      refuse("tack", horse.name, "the horse wears no breast collar"),
  );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    ends[0]!,
    ends[1]!,
  )(0.5);
  const spread: number = ends[0]!.x;
  const footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined =
    params.footing === undefined
      ? undefined
      : prepareQuadrupedFootingArchetype(
          load.archetype,
          params.footing,
          false,
        );
  const coupling: IAutoMovieVector3 =
    load.affordance("coupling").frame.translation;

  // The pull point in plan, from the horse's trajectory placement.
  function pull(t: number): IAutoMovieVector3 {
    return AutoMovieArchetypeFrame.point(ride.plan.at(t).placement, middle);
  }
  const start: IAutoMovieVector3 = pull(0);
  const ahead: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    ride.plan.at(0).placement,
    "z",
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: ahead.x,
    y: 0,
    z: ahead.z,
  });
  const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (
        t: number,
        x: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate => {
        const h: IAutoMovieVector3 = pull(t);
        const a: IAutoMovieVector3 = pull(t + EQUINE_DRAGGED_LOAD_HALF);
        const b: IAutoMovieVector3 = pull(t - EQUINE_DRAGGED_LOAD_HALF);
        const vx: number = (a.x - b.x) / (2 * EQUINE_DRAGGED_LOAD_HALF);
        const vz: number = (a.z - b.z) / (2 * EQUINE_DRAGGED_LOAD_HALF);
        const dx: number = h.x - x[0]!;
        const dz: number = h.z - x[1]!;
        const span: number = Math.hypot(dx, dz);
        const along: number = (vx * dx + vz * dz) / span;
        return { dx: [(along * dx) / span, (along * dz) / span] };
      },
      x0: [
        start.x - forward.x * params.length,
        start.z - forward.z * params.length,
      ],
      start: 0,
      end: Math.max(ride.duration, 1e-3),
    });

  const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const heading: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);

  return { duration: ride.duration, at, lines };

  /**
   * The load, its placement, the traces and the share's depth at a film second.
   */
  function at(t: number): AutoMovieArchetypeEquineDraggedLoad.ISample {
    const ridden: number = Math.min(Math.max(t, 0), ride.duration);
    const x: readonly number[] = path.at(ridden).x;
    const h: IAutoMovieVector3 = pull(ridden);
    const yaw: number = Math.atan2(h.x - x[0]!, h.z - x[1]!);
    const plane: AutoMovieArchetypeQuadrupedFooting.ISurface =
      footing === undefined
        ? { point: ZERO, normal: UP }
        : footing.landing(
            { x: x[0]!, y: 0, z: x[1]! },
            AutoMovieEngineQuaternion.identity(),
          );
    const ground: number =
      plane.point.y -
      (plane.normal.x * (x[0]! - plane.point.x) +
        plane.normal.z * (x[1]! - plane.point.z)) /
        plane.normal.y;
    const sink: number = depth - (depth + lift) * lifted(t);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rotateBetweenUnitDirections(UP, plane.normal),
      heading((yaw * 180) / Math.PI),
    );
    const target: IAutoMovieVector3 = {
      x: x[0]!,
      y: ground + coupling.y - sink,
      z: x[1]!,
    };
    const placement: IAutoMovieTransform = {
      translation: AutoMovieEngineVector3.subtract(
        target,
        AutoMovieEngineQuaternion.rotateVector(rotation, coupling),
      ),
      rotation,
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    };
    const horseSample: AutoMovieArchetypeRide.ISample<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    > = ride.at(t);
    const traces: AutoMovieArchetypeRide.ILineState[] =
      EQUINE_HARNESS_SIDES.map(
        ([
          side,
          sign,
        ]: (typeof EQUINE_HARNESS_SIDES)[number]): AutoMovieArchetypeRide.ILineState => ({
          id: `trace-${side}`,
          radius: EQUINE_HARNESS_ESTIMATES.strap,
          points: [
            AutoMovieArchetypeFrame.point(
              horseSample.placement,
              horseSample.archetype.parts[draftAt[side]]!.transform!
                .translation,
            ),
            AutoMovieArchetypeFrame.point(placement, {
              ...coupling,
              x: coupling.x + sign * spread,
            }),
          ],
        }),
      );
    return { archetype: load, placement, traces, depth: sink };
  }

  /**
   * The driving lines from each bit ring to a world point the driver holds them
   * at, such as a ploughman's shoulder.
   */
  function lines(
    t: number,
    held: IAutoMovieVector3,
  ): AutoMovieArchetypeRide.ILineState[] {
    const sample: AutoMovieArchetypeRide.ISample<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    > = ride.at(t);
    return EQUINE_HARNESS_SIDES.map(
      ([
        side,
      ]: (typeof EQUINE_HARNESS_SIDES)[number]): AutoMovieArchetypeRide.ILineState => ({
        id: `line-${side}`,
        radius: EQUINE_HARNESS_ESTIMATES.strap,
        points: [
          AutoMovieArchetypeFrame.point(
            sample.placement,
            sample.archetype.parts[bitAt[side]]!.transform!.translation,
          ),
          { ...held },
        ],
      }),
    );
  }

  /**
   * The share of the lift at a film second: 1 out of the ground, 0 at work.
   */
  function lifted(t: number): number {
    let most: number = 0;
    for (const interval of lifts) {
      const up: number = profile((t - interval.from) / raise).s;
      const down: number = profile((interval.to - t) / raise).s;
      most = Math.max(most, Math.min(up, down));
    }
    return most;
  }
}
