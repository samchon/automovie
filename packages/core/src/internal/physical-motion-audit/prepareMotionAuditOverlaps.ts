import type {
  IAutoMovieContactReceipt,
  IAutoMovieMotionAudit,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPhysicalGeometryPairSweep } from "../physical-geometry/IPhysicalGeometryPairSweep";
import { preparePhysicalGeometryPairSweep } from "../physical-geometry/preparePhysicalGeometryPairSweep";
import { preparePhysicalGeometryShape } from "../physical-geometry/preparePhysicalGeometryShape";
import type { IMotionAuditOverlapPiece } from "./IMotionAuditOverlapPiece";

/**
 * Prepare the overlap findings of audited shapes that several bodies own.
 *
 * Each shape is prepared once. Each sample's sweep and prune lists only the
 * pairs of shapes of different bodies whose bounding boxes meet, in
 * ascending piece order, which is the order of the plain double loop: a pair
 * whose boxes are apart has a null native contact and cannot be a finding.
 * `allowed` is asked only about the listed pairs, before their contact.
 *
 * Preparation: one shape per piece and the broad phase. Per sample: one
 * sweep, then one `allowed` call and at most one contact per listed pair.
 *
 * @param geometry The provider the shapes are prepared against.
 * @param pieces The audited shapes, indexed like each sample's poses.
 * @param allowed The exemption of an inter-body bone pair at a second.
 * @returns The check of one sample's poses at second `t`, pushing its
 *   findings in pair order.
 */
export function prepareMotionAuditOverlaps(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  pieces: readonly IMotionAuditOverlapPiece[],
  allowed: IAutoMovieMotionAudit.IInput["allowed"],
): (
  poses: readonly IAutoMovieRigidTransform[],
  t: number,
  findings: IAutoMovieMotionAudit.IFinding[],
) => void {
  const first: string | undefined = pieces[0]?.owner.id;
  if (pieces.every(({ owner }): boolean => owner.id === first))
    return (): void => undefined;
  const owners: Map<string, number> = new Map();
  const sweep: IPhysicalGeometryPairSweep = preparePhysicalGeometryPairSweep(
    geometry,
    pieces.map(({ owner, bone, shape }) =>
      preparePhysicalGeometryShape(geometry, { body: owner.id, bone, shape }),
    ),
    pieces.map(({ owner }): number => {
      const place: number = owners.get(owner.id) ?? owners.size;
      owners.set(owner.id, place);
      return place;
    }),
  );
  const count: number = pieces.length;
  return (poses, t, findings): void => {
    for (const key of sweep.sweep(poses)) {
      const i: number = Math.floor(key / count);
      const j: number = key - i * count;
      const a: IMotionAuditOverlapPiece = pieces[i]!;
      const b: IMotionAuditOverlapPiece = pieces[j]!;
      if (allowed(a.owner.id, a.bone, b.owner.id, b.bone, t)) continue;
      const receipt: IAutoMovieContactReceipt | null = sweep.contact(i, j, t);
      const limit: number = Math.min(
        a.owner.overlapTolerance,
        b.owner.overlapTolerance,
      );
      if (
        receipt &&
        -receipt.separation - a.compression - b.compression > limit
      )
        findings.push({
          time: t,
          body: a.owner.id,
          label: `${a.bone}/${b.owner.id}/${b.bone}`,
          kind: "overlap",
          actual: -receipt.separation - a.compression - b.compression,
          limit,
        });
    }
  };
}
