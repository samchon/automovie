import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmJacobian,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { readHumanArmShapeSegment } from "../../arm-shape/HumanArmShapes";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { Segment as HumanArmTrajectoryModelSegment } from "../human-arm-trajectory-model/Segment";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../human-arm-trajectory-model/prepareInner";
import { prepareHeld as humanArmTrajectoryPairsPrepareHeld } from "../human-arm-trajectory-pairs/prepareHeld";
import { prepareLocated as humanArmTrajectoryPairsPrepareLocated } from "../human-arm-trajectory-pairs/prepareLocated";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "../human-arm-trajectory-pairs/preparePad";
import { rotationVector as humanArmTrajectoryPairsRotationVector } from "../human-arm-trajectory-pairs/rotationVector";
import { prepareHumanArmJacobianColumns } from "../kinematics/prepareHumanArmJacobianColumns";
import {
  prepareHumanArmJacobianPointMotion as preparePointMotion,
} from "../kinematics/prepareHumanArmJacobianPointMotion";
import type {
  IHumanArmTrajectoryJacobiansJacobian,
} from "./IHumanArmTrajectoryJacobiansJacobian";
import type {
  IHumanArmTrajectoryJacobiansMotion,
} from "./IHumanArmTrajectoryJacobiansMotion";
import {
  humanArmJacobianTwistMotion as motion,
} from "./humanArmJacobianTwistMotion";

/**
 * The Jacobians of one arm at one waypoint, the entry `of` makes there: every
 * probe's, the contact's and the hand rotation's columns at an inner
 * waypoint and empty arrays at an outer one.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The preparation, at the waypoint, of the reader of its Jacobians, at
 * each arm's coordinates at each waypoint and the iterate's evaluation.
 */
export function prepareHumanArmWaypointJacobian(
  c: IHumanArmTrajectoryModelContext,
  a: number,
): (
  k: number,
) => (
  x: readonly (readonly number[])[][],
  at: IHumanArmTrajectoryModelEvaluation,
) => IHumanArmTrajectoryJacobiansJacobian {
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);
  const columnsIn: ReturnType<typeof prepareHumanArmJacobianColumns> =
    prepareHumanArmJacobianColumns(c.setups[a]!, c.free[a]!);
  return (k: number) => waypointJacobian(c, a, k, inner(k), columnsIn);
}

/**
 * The hair the hand is turned by, coordinate units, in the rotation-vector
 * central difference.
 */
const HUMAN_ARM_TRAJECTORY_JACOBIANS_HAIR: number = 1e-4;

/**
 * One waypoint's Jacobians, on its arm's columns.
 */
function waypointJacobian(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  inner: boolean,
  columnsIn: ReturnType<typeof prepareHumanArmJacobianColumns>,
): (
  x: readonly (readonly number[])[][],
  at: IHumanArmTrajectoryModelEvaluation,
) => IHumanArmTrajectoryJacobiansJacobian {
  if (!inner)
    return (): IHumanArmTrajectoryJacobiansJacobian => ({
      probe: (): IAutoMovieVector3[] => [],
      pad: [],
      hand: [],
      segments: [],
    });
  const free: readonly number[] = c.free[a]!;
  const columns: number = free.length;
  const site: IHumanArmTrajectoryModelSite | undefined = c.sites[a]![k];
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const columnsAt: ReturnType<
    ReturnType<typeof prepareHumanArmJacobianColumns>
  > = columnsIn(frame);
  // The segment each probe rides, by its index.
  const riding: readonly HumanArmTrajectoryModelSegment[] = Array.from(
    { length: HUMAN_ARM_SURFACE_PROBE + frame.surface.length },
    (_: unknown, i: number): HumanArmTrajectoryModelSegment =>
      readHumanArmShapeSegment(frame, i),
  );
  // What the site is read by: its contact's point on the arm placed, and, for
  // a site that asks a rotation, the site as the arms placed put it and the
  // rotation the hand is held at.
  const pad: ReturnType<typeof humanArmTrajectoryPairsPreparePad> | undefined =
    site === undefined
      ? undefined
      : humanArmTrajectoryPairsPreparePad(site.contact);
  const asked:
    | {
        locate: ReturnType<
          ReturnType<typeof humanArmTrajectoryPairsPrepareLocated>
        >;
        held: ReturnType<typeof humanArmTrajectoryPairsPrepareHeld>;
      }
    | undefined =
    site === undefined || site.rotation === undefined
      ? undefined
      : {
          locate: humanArmTrajectoryPairsPrepareLocated(c, a)(k, site),
          held: humanArmTrajectoryPairsPrepareHeld(site),
        };
  return (
    x: readonly (readonly number[])[][],
    at: IHumanArmTrajectoryModelEvaluation,
  ): IHumanArmTrajectoryJacobiansJacobian => {
    const here: IAutoMovieMotionHumanArmGeometry.IPlaced = at.placed[a]![k]!;

    const contact: ReturnType<typeof preparePointMotion> | undefined =
      pad === undefined
        ? undefined
        : preparePointMotion(
            AutoMovieEngineVector3.subtract(pad(here), here.wrist),
          );
    // Turned with the hand about the site's free axis (`HumanArmTrajectoryPairs.prepareHeld`): the twist
    // leaves the least angle, so the angle's slope is the swing's alone.
    const target: IAutoMovieQuaternion | undefined =
      asked === undefined
        ? undefined
        : asked.held(
            asked.locate(
              (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
                at.placed[arm]![k]!,
            ),
            here.hand,
          );
    // The hand's rotation residual is taken about the site's rotation
    // where it stands at this evaluation (`HumanArmTrajectoryPairs.located`:
    // a site riding the other arm turns with it), so its slope is taken
    // about the same reference.
    const turned: ReturnType<typeof prepareHumanArmTurnedJacobian> | undefined =
      target === undefined
        ? undefined
        : prepareHumanArmTurnedJacobian(target, here.hand);
    const read: readonly IAutoMovieMotionHumanArmJacobian.IColumn[] =
      columnsAt(x[a]![k]!, here);
    const segments: IHumanArmTrajectoryJacobiansJacobian["segments"] = read.map(
      (
        column: IAutoMovieMotionHumanArmJacobian.IColumn,
      ): IHumanArmTrajectoryJacobiansJacobian["segments"][number] => ({
        upper: motion(column.upper),
        lower: motion(column.lower),
        hand: motion(column.hand),
      }),
    );
    // Speed, contact and clearance rows share the columns of each probe they
    // actually read in this linearisation. Keep numeric columns so every row
    // still receives its own vectors.
    const probes: (Float64Array | undefined)[] = [];
    function prepareProbe(probe: number, point: IAutoMovieVector3): Float64Array {
      const segment: HumanArmTrajectoryModelSegment = riding[probe]!;
      const origin: IAutoMovieVector3 =
        segment === "upperArm"
          ? here.shoulder
          : segment === "lowerArm"
            ? here.elbow
            : here.wrist;
      const dx: number = point.x - origin.x;
      const dy: number = point.y - origin.y;
      const dz: number = point.z - origin.z;
      const row: Float64Array = new Float64Array(3 * columns);
      let offset: number = 0;
      for (const column of segments) {
        const twist: IHumanArmTrajectoryJacobiansMotion =
          segment === "upperArm"
            ? column.upper
            : segment === "lowerArm"
              ? column.lower
              : column.hand;
        const o: IAutoMovieVector3 = twist.omega;
        row[offset++] = twist.origin.x + (o.y * dz - o.z * dy) * 1000;
        row[offset++] = twist.origin.y + (o.z * dx - o.x * dz) * 1000;
        row[offset++] = twist.origin.z + (o.x * dy - o.y * dx) * 1000;
      }
      return row;
    }
    return {
      probe: (probe: number): IAutoMovieVector3[] => {
        const point: IAutoMovieVector3 | undefined = here.probes[probe]?.[0];
        if (point === undefined) return [];
        const row: Float64Array = (probes[probe] ??= prepareProbe(probe, point));
        const out: IAutoMovieVector3[] = [];
        for (let f: number = 0; f < row.length; f += 3)
          out.push({ x: row[f]!, y: row[f + 1]!, z: row[f + 2]! });
        return out;
      },
      pad:
        contact === undefined
          ? []
          : segments.map(
              (
                column: IHumanArmTrajectoryJacobiansJacobian["segments"][number],
              ): IAutoMovieVector3 => contact(column.hand),
            ),
      hand:
        turned === undefined
          ? []
          : read.map(
              (
                column: IAutoMovieMotionHumanArmJacobian.IColumn,
              ): IAutoMovieVector3 => turned(column.hand.angular),
            ),
      segments,
    };
  };
}

/**
 * The derivative of the hand's rotation vector off its site along the hand's
 * world turn per coordinate unit, degrees: the vector read with the hand
 * turned a hair either way about that turn, so the logarithm's own curvature
 * at a residual off the site is kept.
 * Parameter site: The site's rotation.
 * Parameter hand: The hand's rotation.
 * Returns: The reader, at the hand's turn per coordinate unit, radians, of the
 * degrees per coordinate unit.
 */
function prepareHumanArmTurnedJacobian(
  site: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
): (omega: IAutoMovieVector3) => IAutoMovieVector3 {
  return (omega: IAutoMovieVector3): IAutoMovieVector3 => {
    const size: number = AutoMovieEngineVector3.length(omega);
    if (size === 0) return { x: 0, y: 0, z: 0 };
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      omega,
      1 / size,
    );
    const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    function read(sign: number): IAutoMovieVector3 {
      return humanArmTrajectoryPairsRotationVector(
        site,
        AutoMovieEngineQuaternion.multiply(
          turn(
            (sign * HUMAN_ARM_TRAJECTORY_JACOBIANS_HAIR * size * 180) / Math.PI,
          ),
          hand,
        ),
      );
    }
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(read(1), read(-1)),
      1 / (2 * HUMAN_ARM_TRAJECTORY_JACOBIANS_HAIR),
    );
  };
}
