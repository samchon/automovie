import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { placeHumanArmSurfaceProbe } from "../../arm-contact/surface/placeHumanArmSurfaceProbe";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import { prepareHumanArmShapeGap } from "../../arm-shape/HumanArmShapes";
import { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { IMaterial as IHumanArmTrajectoryModelMaterial } from "../human-arm-trajectory-model/IMaterial";
import type { IPair as IHumanArmTrajectoryPairsPair } from "../human-arm-trajectory-pairs/IPair";
import type { ISwept as IHumanArmTrajectorySweepSwept } from "../human-arm-trajectory-sweep/ISwept";
import type { prepareHumanArmHermite } from "../kinematics/prepareHumanArmHermite";
import { HUMAN_ARM_TRAJECTORY_CHECK } from "../solver/HUMAN_ARM_TRAJECTORY_CHECK";
import type { IHumanRelativePlace } from "./IHumanRelativePlace";
import { prepareHumanArmSweepHalfStepCarry } from "./prepareHumanArmSweepHalfStepCarry";

/**
 * Find an interior hand-material violation on a free transport beside the
 * body's authored support. Both endpoints must admit the same material pair. A
 * chord in the moving obstacle frame selects a possible encounter second. The
 * reconstructed clinical curve and the body's actual posed digit at that second
 * must also violate the material allowance before the pair gets a row.
 * Parameter c: The original trajectory's setup, samples and authored body reader.
 * Parameter a: The moving arm in the canonical problem.
 * Parameter k: The first waypoint of the free interval.
 * Parameter n: Its last waypoint, the next one read.
 * Returns: The reader of the confirmed encounters with their relative-chord
 * correction rows, at the arm placed at that waypoint and at its last waypoint,
 * the existing corner-pair readings for this arm and a lazy reader of this
 * candidate's whole-arm quintic.
 */
export function prepareHumanArmTrajectoryMaterialSweep(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  n: number,
): (
  from: IAutoMovieMotionHumanArmGeometry.IPlaced,
  to: IAutoMovieMotionHumanArmGeometry.IPlaced,
  contacts: IHumanArmTrajectoryModelEvaluation["pairs"][number],
  readCurve: () => ReturnType<typeof prepareHumanArmHermite>,
) => IHumanArmTrajectorySweepSwept[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const material: IHumanArmTrajectoryModelMaterial | undefined = c.material;
  const support: number = material?.parts[a] ?? -1;
  if (
    material === undefined ||
    support < 0 ||
    c.sites[a]![k] !== undefined ||
    c.sites[a]![n] !== undefined
  )
    return (): IHumanArmTrajectorySweepSwept[] => [];
  const start: number = c.times[k]!;
  const end: number = c.times[n]!;
  const resolve: ReturnType<typeof prepareResolveHumanArmChain> =
    prepareResolveHumanArmChain(c.setups[a]!);
  const resting: boolean =
    frame.resting.some((part: number): boolean => part === support) &&
    c.frames[a]![n]!.resting.some((part: number): boolean => part === support);

  // The support's own shapes as a chord reads them, at their places in the
  // frame; none for any other shape, or where the support is a declared rest
  // at both ends.
  const obstacles: readonly (IObstacle | undefined)[] = frame.shapes.map(
    (
      shape: IAutoMovieMotionHumanArmGeometry.IShape,
      s: number,
    ): IObstacle | undefined =>
      shape.part !== support || resting
        ? undefined
        : {
            shape,
            gap: prepareHumanArmShapeGap(frame, s),
            nearest: AutoMovieEnginePhysics.preparePhysicalShapeNearest(
              shape.shape,
            ),
            box: prepareHumanArmShapeBoxDistance(shape),
            carry: prepareHumanArmSweepHalfStepCarry(c, a, k, n, s),
          },
  );
  // HumanArmFrame appends all material corners of each collider together: the
  // first corner of each corner's part.
  const firsts: number[] = [];
  frame.surface.forEach(
    ({ segment }: IAutoMovieMotionHumanArmGeometry.IFrameProbe, i: number): void => {
      firsts.push(
        i > 0 && frame.surface[i - 1]!.segment === segment ? firsts[i - 1]! : i,
      );
    },
  );
  // A pair's place among the pairs of a part and a shape.
  function placeOf(pair: IHumanArmTrajectoryPairsPair): number {
    return (
      frame.surface[pair.probe - HUMAN_ARM_SURFACE_PROBE]!.segment *
        frame.shapes.length +
      pair.shape
    );
  }
  return (
    from: IAutoMovieMotionHumanArmGeometry.IPlaced,
    to: IAutoMovieMotionHumanArmGeometry.IPlaced,
    contacts: IHumanArmTrajectoryModelEvaluation["pairs"][number],
    readCurve: () => ReturnType<typeof prepareHumanArmHermite>,
  ): IHumanArmTrajectorySweepSwept[] => {
    // Each waypoint's first pair of a part and a shape, at their place.
    const starts: (IHumanArmTrajectoryPairsPair | undefined)[] = [];
    for (const pair of contacts[k]?.deepest ?? [])
      starts[placeOf(pair)] = starts[placeOf(pair)] ?? pair;
    const ends: (IHumanArmTrajectoryPairsPair | undefined)[] = [];
    for (const pair of contacts[n]?.deepest ?? [])
      ends[placeOf(pair)] = ends[placeOf(pair)] ?? pair;
    function read(pair: IHumanArmTrajectoryPairsPair): boolean {
      return (
        obstacles[pair.shape] !== undefined &&
        !(pair.short < -HUMAN_ARM_TRAJECTORY_CHECK) &&
        frame.surface[pair.probe - HUMAN_ARM_SURFACE_PROBE]?.owner === "hand"
      );
    }
    const active: IHumanArmTrajectoryPairsPair[] = [];
    // Where the first active pair of a part and a shape lies among them.
    const places: (number | undefined)[] = [];
    for (const pair of contacts[k]?.deepest ?? []) {
      if (!read(pair)) continue;
      places[placeOf(pair)] = places[placeOf(pair)] ?? active.length;
      active.push(pair);
    }
    for (const pair of contacts[n]?.deepest ?? []) {
      if (!read(pair)) continue;
      // A pair of both waypoints is read by its probe at the last.
      const before: number | undefined =
        ends[placeOf(pair)] === pair ? places[placeOf(pair)] : undefined;
      if (before === undefined) {
        places[placeOf(pair)] = places[placeOf(pair)] ?? active.length;
        active.push(pair);
      } else active[before] = pair;
    }
    const encounters: IEncounter[] = [];
    for (const pair of active) {
      const { shape, gap, nearest: nearestOf, box, carry }: IObstacle =
        obstacles[pair.shape]!;
      const first: number = starts[placeOf(pair)]?.short ?? Infinity;
      const last: number = ends[placeOf(pair)]?.short ?? Infinity;
      if (
        first > HUMAN_ARM_TRAJECTORY_SKIN + HUMAN_ARM_TRAJECTORY_TOLERANCE ||
        last > HUMAN_ARM_TRAJECTORY_SKIN + HUMAN_ARM_TRAJECTORY_TOLERANCE
      )
        continue;
      let worst: number = HUMAN_ARM_TRAJECTORY_TOLERANCE;
      let witness: Omit<IHumanArmTrajectorySweepSwept, "near"> | undefined;
      const corner: number = pair.probe - HUMAN_ARM_SURFACE_PROBE;
      const part: number = frame.surface[corner]!.segment;
      for (
        let index: number = firsts[corner]!;
        frame.surface[index]?.segment === part;
        ++index
      ) {
        const probe: number = HUMAN_ARM_SURFACE_PROBE + index;
        const [point, radius] = from.probes[probe]!;
        const moved: IHumanRelativePlace = carry(to.probes[probe]![0]);
        const travel: number = AutoMovieEngineVector3.distance(
          point,
          moved.point,
        );
        if (
          travel === 0 ||
          Math.min(first, last) + 1000 * travel <=
            HUMAN_ARM_TRAJECTORY_SKIN + worst
        )
          continue;
        const lower: number =
          Math.min(
            c.allowed(a, k, probe, pair.shape),
            c.allowed(a, n, probe, pair.shape),
          ) -
          HUMAN_ARM_TRAJECTORY_SKIN / 1000;
        const centre: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
          point,
          moved.point,
        )(0.5);
        const margin: number = lower + radius + travel / 2 - worst / 1000;
        if (
          AutoMovieEngineVector3.distance(centre, shape.centre) - shape.radius >
            margin ||
          box(centre) > margin
        )
          continue;
        const clear: number = gap(point, moved.point) - radius;
        const short: number = 1000 * (lower - clear);
        if (short > worst) {
          worst = short;
          witness = {
            probe,
            shape: pair.shape,
            from: k,
            start: point,
            first: { x: 0, y: 0, z: 0, w: 1 },
            other: n,
            to: moved.point,
            turn: moved.turn,
            clear,
            lower,
          };
        }
      }
      if (witness === undefined) continue;
      const [startPoint, radius] = from.probes[witness.probe]!;
      const endPoint: IAutoMovieVector3 = witness.to;
      const nearest = nearestOf(shape.pose, startPoint, endPoint);
      const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        endPoint,
        startPoint,
      );
      const u: number =
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(nearest.at, startPoint),
          travel,
        ) / AutoMovieEngineVector3.dot(travel, travel);
      if (u <= 0 || u >= 1) continue;
      encounters.push({
        sweep: { ...witness, near: nearest },
        time: start + u * (end - start),
        radius,
        shape,
      });
    }
    if (encounters.length === 0) return [];
    const curve: ReturnType<typeof prepareHumanArmHermite> = readCurve();
    return encounters.flatMap(
      ({
        sweep,
        time,
        radius,
        shape,
      }: IEncounter): IHumanArmTrajectorySweepSwept[] => {
        const actual: IAutoMovieMotionHumanArmGeometry.IFrame = material.frame(
          a,
          time,
        );
        const obstacle: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
          actual.shapes[sweep.shape];
        if (obstacle?.part !== shape.part || obstacle.bone !== shape.bone)
          return [];
        const point: IAutoMovieVector3 = placeHumanArmSurfaceProbe(
          resolve(actual)(curve(time).coordinates),
          actual.surface[sweep.probe - HUMAN_ARM_SURFACE_PROBE]!,
        );
        const clear: number =
          prepareHumanArmShapeGap(actual, sweep.shape)(point, point) - radius;
        return 1000 * (sweep.lower - clear) > HUMAN_ARM_TRAJECTORY_TOLERANCE
          ? [sweep]
          : [];
      },
    );
  };
}

/**
 * A shape of the support as a chord reads it.
 */
interface IObstacle {
  /**
   * The shape.
   */
  shape: IAutoMovieMotionHumanArmGeometry.IShape;

  /**
   * A segment's signed distance to it.
   */
  gap: ReturnType<typeof prepareHumanArmShapeGap>;

  /**
   * The nearest point of it to a segment.
   */
  nearest: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest>;

  /**
   * A lower bound on a point's signed distance to it.
   */
  box: ReturnType<typeof prepareHumanArmShapeBoxDistance>;

  /**
   * A point at the interval's last waypoint carried into its frame at the
   * first.
   */
  carry: ReturnType<typeof prepareHumanArmSweepHalfStepCarry>;
}

/**
 * A relative chord that needs its actual material pose inspected.
 */
interface IEncounter {
  /**
   * The chord's clearance witness and nearest point.
   */
  sweep: IHumanArmTrajectorySweepSwept;
  /**
   * The instant selected by the chord, seconds.
   */
  time: number;
  /**
   * The probe's radius, metres.
   */
  radius: number;
  /**
   * The material collider's identity at the first frame.
   */
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
}
