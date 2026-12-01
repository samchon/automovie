import type {
  IAutoMovieJointAxes,
  IAutoMovieJointAxesIssue,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  validateJointAxesBasisKinematics,
} from "./validateJointAxesBasisKinematics";

/*
 * Validate a joint-axis basis and return it with unit-length axes, ready for
 * quaternion composition and decomposition.
 *
 * The axes must pass validateJointAxesBasis: non-zero and mutually
 * orthogonal, with a supported rotation order and compatible twist placement.
 * Otherwise the first issue is thrown as `<path> <expected>`, such as
 * `jointToQuaternion axes.twist must have non-zero length`. The result has unit
 * axes and any declared placement and rotation order; a rig prepares it once
 * and passes the basis to its per-pose readers.
 *
 * A valid basis is remembered by its record, with the values it was read
 * from: a later call on the same record whose nine components, placement and
 * order are unchanged returns the same normalized basis without validating
 * again, so per-probe readers (the ROM clamp and scan, the swing-twist range)
 * pay a comparison instead of a validation. A record changed in place is read
 * again. The returned basis is shared and must be treated as read-only.
 * Parameter axes: Basis to check; read, never modified.
 * Parameter path: Diagnostic path prefix naming the caller's input.
 */
export function normalizeJointAxesKinematics(
  axes: IAutoMovieJointAxes,
  path: string,
): IAutoMovieJointAxes {
  const known: IKnown | undefined = KNOWN.get(axes);
  if (known !== undefined && same(known, axes)) return known.basis;
  const issues: IAutoMovieJointAxesIssue[] = validateJointAxesBasisKinematics(axes, path);
  if (issues.length !== 0) {
    const issue: IAutoMovieJointAxesIssue = issues[0]!;
    throw new Error(`${issue.path} ${issue.expected}`);
  }
  const basis: IAutoMovieJointAxes = {
    flexion: AutoMovieEngineVector3.normalize(axes.flexion),
    abduction: AutoMovieEngineVector3.normalize(axes.abduction),
    twist: AutoMovieEngineVector3.normalize(axes.twist),
    ...(axes.twistPlacement === undefined
      ? {}
      : { twistPlacement: axes.twistPlacement }),
    ...(axes.rotationOrder === undefined
      ? {}
      : { rotationOrder: axes.rotationOrder }),
  };
  KNOWN.set(axes, {
    fx: axes.flexion.x,
    fy: axes.flexion.y,
    fz: axes.flexion.z,
    ax: axes.abduction.x,
    ay: axes.abduction.y,
    az: axes.abduction.z,
    tx: axes.twist.x,
    ty: axes.twist.y,
    tz: axes.twist.z,
    placement: axes.twistPlacement,
    order: axes.rotationOrder,
    basis,
  });
  return basis;
}

/*
 * A validated basis and the values of the record it was read from.
 */
interface IKnown {
  fx: number;
  fy: number;
  fz: number;
  ax: number;
  ay: number;
  az: number;
  tx: number;
  ty: number;
  tz: number;
  placement: IAutoMovieJointAxes["twistPlacement"];
  order: IAutoMovieJointAxes["rotationOrder"];
  basis: IAutoMovieJointAxes;
}

/*
 * Whether a record still holds the values its remembered basis was read from.
 */
function same(known: IKnown, axes: IAutoMovieJointAxes): boolean {
  return (
    known.fx === axes.flexion.x &&
    known.fy === axes.flexion.y &&
    known.fz === axes.flexion.z &&
    known.ax === axes.abduction.x &&
    known.ay === axes.abduction.y &&
    known.az === axes.abduction.z &&
    known.tx === axes.twist.x &&
    known.ty === axes.twist.y &&
    known.tz === axes.twist.z &&
    known.placement === axes.twistPlacement &&
    known.order === axes.rotationOrder
  );
}

/*
 * Validated bases by the record they were read from; a record no longer
 * referenced elsewhere is released with its entry.
 */
const KNOWN: WeakMap<IAutoMovieJointAxes, IKnown> = new WeakMap();
