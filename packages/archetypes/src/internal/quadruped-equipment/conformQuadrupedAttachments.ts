import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { chordQuadrupedBarrel } from "../quadruped-anatomy/chordQuadrupedBarrel";
import { QuadrupedRestLimb } from "../quadruped-anatomy/QuadrupedRestLimb";

import type { QuadrupedAttachmentsParent } from "./QuadrupedAttachmentsParent";
import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";
import { roundoffQuadrupedAttachments } from "./roundoffQuadrupedAttachments";
import { axisPointQuadrupedAttachments } from "./axisPointQuadrupedAttachments";

/**
 * Ground terminal cylinders and connect provisional neutral roots to body
 * solids.
 *
 * This is an authored construction rule, not measured joint anatomy. In each
 * limb's fixed sagittal plane, translate its initial chain by the terminal
 * cylinder's exact sole clearance. The body landmarks stay unchanged. Take
 * the nearest point of the parent section only if that root lies outside;
 * solve the first two bars exactly, preserving all four lengths, the foot X/Z
 * and both distal directions. No whole-model root offset is introduced.
 */
export function conformQuadrupedAttachments(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  parents: Readonly<Record<QuadrupedAttachmentsParent, IQuadrupedAttachmentsBarrel>>,
  terminalRadius: number,
): Readonly<
  Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
> {
  return {
    leftFore: connect(limbs.leftFore, parents.trunk, true, terminalRadius),
    rightFore: connect(limbs.rightFore, parents.trunk, true, terminalRadius),
    leftHind: connect(
      limbs.leftHind,
      parents.hindquarters,
      false,
      terminalRadius,
    ),
    rightHind: connect(
      limbs.rightHind,
      parents.hindquarters,
      false,
      terminalRadius,
    ),
  };
}

/**
 * Explicit neutral construction in one canonical sagittal barrel section.
 */
function connect(
  initial: readonly IAutoMovieVector3[],
  parent: IQuadrupedAttachmentsBarrel,
  fore: boolean,
  terminalRadius: number,
): IAutoMovieVector3[] {
  if (terminalRadius <= 0 || initial.length !== 5)
    throw new RangeError(
      "Neutral attachment construction requires five joints and a positive terminal radius",
    );
  const lengths: number[] = [];
  for (let index: number = 1; index < initial.length; index++) {
    const before: IAutoMovieVector3 = initial[index - 1]!;
    const current: IAutoMovieVector3 = initial[index]!;
    const length: number = Math.hypot(
      current.x - before.x,
      current.y - before.y,
      current.z - before.z,
    );
    if (
      length <= 0 ||
      Math.abs(current.x - initial[0]!.x) >
        roundoffQuadrupedAttachments(current, initial[0]!, length)
    )
      throw new RangeError(
        "Neutral attachment construction requires four positive coplanar bars",
      );
    lengths.push(length);
  }

  // This is the same flat fourth cylinder that AutoMovieArchetypeQuadrupedBody.lay emits.
  // Its centreline endpoint is not its sole when the bar is inclined.
  const terminal: number = lengths[3]!;
  const axis: IAutoMovieVector3 = {
    x: (initial[4]!.x - initial[3]!.x) / terminal,
    y: (initial[4]!.y - initial[3]!.y) / terminal,
    z: (initial[4]!.z - initial[3]!.z) / terminal,
  };
  const height: number =
    terminalRadius * Math.hypot(axis.x, axis.z) +
    terminal * Math.max(0, axis.y);
  const offset: number = height - initial[4]!.y;
  const source: IAutoMovieVector3[] = initial.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x,
      y: point.y + offset,
      z: point.z,
    }),
  );
  const origin: IAutoMovieVector3 = source[0]!;
  if (parent.from.x !== parent.to.x)
    throw new RangeError(
      "Neutral parent barrel must stay in its sagittal plane",
    );
  const nearest: IAutoMovieVector3 = axisPointQuadrupedAttachments(origin, parent);
  const lateral: number = Math.abs(origin.x - parent.from.x);
  if (parent.section.halfWidth <= lateral)
    throw new RangeError(
      "Neutral limb plane must cut a positive section of its parent barrel",
    );

  // The limb's plane cuts the oval capsule in a round capsule of the oval's half-depth there, since the axis lies across the lateral axis.
  const section: number = chordQuadrupedBarrel(parent.section, lateral);
  if (section <= 0)
    throw new RangeError("Neutral parent section must be positive");
  const dy: number = origin.y - nearest.y;
  const dz: number = origin.z - nearest.z;
  const distance: number = Math.hypot(dy, dz);
  if (
    distance <=
    section + roundoffQuadrupedAttachments(origin, nearest, parent.section.halfDepth)
  )
    return source.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
    );
  const root: IAutoMovieVector3 = {
    x: origin.x,
    y: nearest.y + dy * (section / distance),
    z: nearest.z + dz * (section / distance),
  };
  const distal: [number, number] = [
    direction(source[2]!, source[3]!),
    direction(source[3]!, source[4]!),
  ];
  return QuadrupedRestLimb(source, root, source[4]!, distal, fore ? -1 : 1);
}

/**
 * Bar's sagittal direction, radians from down toward +Z.
 */
function direction(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
  return Math.atan2(to.z - from.z, -(to.y - from.y));
}
