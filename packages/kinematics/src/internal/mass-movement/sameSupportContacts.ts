import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/** Whether two support contact arrays are bit-identical, including signed zero. */
export function sameSupportContacts(
  a: readonly AutoMovieKinematicsMassSupport.IContact[],
  b: readonly AutoMovieKinematicsMassSupport.IContact[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const ca: AutoMovieKinematicsMassSupport.IContact = a[i]!;
    const cb: AutoMovieKinematicsMassSupport.IContact = b[i]!;
    if (
      ca.relation !== cb.relation ||
      !Object.is(ca.friction, cb.friction) ||
      !Object.is(ca.most, cb.most) ||
      !Object.is(ca.pull, cb.pull) ||
      !Object.is(ca.share, cb.share) ||
      !Object.is(ca.force, cb.force) ||
      !sameVector(ca.normal, cb.normal) ||
      !sameVectors(ca.corners, cb.corners) ||
      !sameVectors(ca.habit, cb.habit)
    )
      return false;
    if ((ca.slides === undefined) !== (cb.slides === undefined)) return false;
    if (
      ca.slides !== undefined &&
      cb.slides !== undefined &&
      (!Object.is(ca.slides.friction, cb.slides.friction) ||
        !sameVector(ca.slides.against, cb.slides.against))
    )
      return false;
    if ((ca.passes === undefined) !== (cb.passes === undefined)) return false;
    if (
      ca.passes !== undefined &&
      cb.passes !== undefined &&
      (!Object.is(ca.passes.least, cb.passes.least) ||
        !Object.is(ca.passes.most, cb.passes.most) ||
        !sameVector(ca.passes.along, cb.passes.along))
    )
      return false;
  }
  return true;
}

function sameVector(a: IAutoMovieVector3 | null, b: IAutoMovieVector3 | null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
}

function sameVectors(
  a: readonly IAutoMovieVector3[] | null,
  b: readonly IAutoMovieVector3[] | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null || a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!sameVector(a[i]!, b[i]!)) return false;
  return true;
}
