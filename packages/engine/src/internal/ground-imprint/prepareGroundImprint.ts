import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEngineGroundImprint } from "../../space/AutoMovieEngineGroundImprint";
import { prepareFirstContaining } from "../keyframes/keyframeSearch/prepareFirstContaining";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { admitGroundImprintRectangle } from "./admitGroundImprintRectangle";
import { groundImprintStampOverlaps } from "./groundImprintStampOverlaps";
import type { IGroundImprintBounds } from "./IGroundImprintBounds";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import { prepareGroundImprintGrid } from "./prepareGroundImprintGrid";
import { prepareGroundImprintHistory } from "./prepareGroundImprintHistory";
import { prepareGroundImprintStamp } from "./prepareGroundImprintStamp";
import { readNoGroundImprint } from "./readNoGroundImprint";

/**
 * Permanently lower the sample columns under each admitted press.
 *
 * Positive-depth presses require full compression and disjoint, simple
 * rectilinear XZ outlines. Supply each corner as an integer times the grid
 * spacing. Each outline encloses an interior grid vertex. Boundary vertices
 * keep their original height. Bilinear interpolation blends each lowered
 * vertex with its neighbours. The normal is unknown on the closed outline.
 * Author a wheel track as fixed sections with their own start times.
 *
 * Uniform pressure times compliance gives depth up to the material cap
 * (FHWA NHI-05-037 §4.4, Winkler foundation). That depth prescribes the
 * irreversible column lowering in Sumner, O'Brien and Hodgins 1999 §3.2,
 * in the full-compression case. Presses whose displacement would require
 * further erosion are refused. The displacement slope equals the actual
 * surface slope on level ground.
 *
 * A contact is fully pressed at its start and sunk through its half-open
 * interval. The surface keeps the impression after release. A contact that
 * makes no impression and an unknown contact index both read zero.
 * All seconds share one spatial index. Where footprints touch, the earliest
 * authored press that has started owns the shared edge or corner sample.
 *
 * @param props The support, material and ordered contacts on one clock.
 * @returns Prepared readers, or the first material or contact refusal.
 */
export function prepareGroundImprint(
  props: AutoMovieEngineGroundImprint.IProps,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineGroundImprint.IPrepared>
  | IAutoMovieEngineRefusal<AutoMovieEngineGroundImprint.RefusalKind> {
  const { compliance, depth, compression, repose, spacing }: AutoMovieEngineGroundImprint.IMaterial =
    props.material;
  if (compliance < 0)
    return refuseKernel(
      "material",
      "material.compliance",
      compliance,
      "Use nonnegative compliance.",
    );
  if (depth < 0)
    return refuseKernel(
      "material",
      "material.depth",
      depth,
      "Use a nonnegative depth cap.",
    );
  if (compression < 0 || compression > 1)
    return refuseKernel(
      "material",
      "material.compression",
      compression,
      "Use a compression fraction from 0 to 1.",
    );
  if (repose <= 0 || repose > 90)
    return refuseKernel(
      "material",
      "material.repose",
      repose,
      "Use an angle above 0 and at most 90 degrees.",
    );
  if (spacing <= 0)
    return refuseKernel(
      "material",
      "material.spacing",
      spacing,
      "Use a positive grid spacing.",
    );

  const stamps: IGroundImprintStamp[] = [];
  const acceptedBounds: IGroundImprintBounds = {
    left: Infinity,
    right: -Infinity,
    near: Infinity,
    far: -Infinity,
  };
  const sinks: ((t: number) => number)[] = [];
  const prints: AutoMovieEngineGroundImprint.IPrint[] = [];
  const slope: number =
    repose === 90 ? Infinity : Math.tan((repose * Math.PI) / 180);
  const inverseSpacing: number = 1 / spacing;
  let priorStart: number = 0;
  for (const [index, contact] of props.contacts.entries()) {
    const prefix: string = "contacts[" + index + "]";
    const { start, end, load }: AutoMovieEngineGroundImprint.IContact = contact;
    if (start < priorStart)
      return refuseKernel(
        "contact",
        prefix + ".start",
        start,
        "Use nonnegative starts in nondecreasing order.",
      );
    if (end <= start)
      return refuseKernel(
        "contact",
        prefix + ".end",
        end,
        "End the contact after its start.",
      );
    if (load < 0)
      return refuseKernel(
        "contact",
        prefix + ".load",
        load,
        "Use a nonnegative normal load.",
      );
    priorStart = start;
    if (compliance === 0 || depth === 0 || load === 0) {
      sinks.push(readNoGroundImprint);
      continue;
    }
    if (compression !== 1)
      return refuseKernel(
        "material",
        "material.compression",
        compression,
        "Use full compression for loaded imprints.",
      );
    const outline: readonly IAutoMovieVector3[] = contact.outline(start);
    const box: IGroundImprintBounds | null = admitGroundImprintRectangle(
      outline,
      spacing,
    );
    const grid: ReturnType<typeof prepareGroundImprintGrid> =
      box === null ? prepareGroundImprintGrid(outline, spacing) : null;
    const bounds: IGroundImprintBounds | undefined = box ?? grid?.bounds;
    if (bounds === undefined)
      return refuseKernel(
        "contact",
        prefix + ".outline",
        0,
        "Use a simple grid-aligned rectilinear outline with an interior grid vertex.",
      );
    const area: number =
      grid?.area ?? (bounds.right - bounds.left) * (bounds.far - bounds.near);
    const penetration: number = Math.min(depth, compliance * (load / area));
    if (penetration === 0) {
      sinks.push(readNoGroundImprint);
      continue;
    }
    const parts: readonly IGroundImprintBounds[] | undefined = grid?.parts;
    // Touching the extent of the earlier presses cannot overlap an interior.
    if (
      !(
        bounds.right <= acceptedBounds.left ||
        acceptedBounds.right <= bounds.left ||
        bounds.far <= acceptedBounds.near ||
        acceptedBounds.far <= bounds.near
      ) &&
      stamps.some((stamp: IGroundImprintStamp): boolean =>
        groundImprintStampOverlaps(stamp, bounds, parts),
      )
    )
      return refuseKernel(
        "contact",
        prefix + ".outline",
        0,
        "Separate the positive-depth imprint interiors.",
      );
    if (Math.SQRT2 * penetration * inverseSpacing > slope)
      return refuseKernel(
        "contact",
        prefix + ".load",
        load,
        "Reduce penetration or increase spacing or repose.",
      );
    const holds: (t: number) => IAutoMovieMotionInterval | undefined =
      prepareFirstContaining([{ start, end }]);
    sinks.push((t: number): number =>
      holds(t) === undefined ? 0 : penetration,
    );
    if (grid === null)
      stamps.push({
        bounds,
        time: start,
        read: prepareGroundImprintStamp(bounds, inverseSpacing, penetration),
      });
    else
      stamps.push({
        bounds,
        time: start,
        parts: grid.parts,
        read: (x: number, z: number): number => penetration * grid.weight(x, z),
      });
    acceptedBounds.left = Math.min(acceptedBounds.left, bounds.left);
    acceptedBounds.right = Math.max(acceptedBounds.right, bounds.right);
    acceptedBounds.near = Math.min(acceptedBounds.near, bounds.near);
    acceptedBounds.far = Math.max(acceptedBounds.far, bounds.far);
    prints.push({ contact: index, depth: penetration, time: start });
  }

  const ground: IAutoMovieMotionGround = props.ground;
  return {
    success: true,
    value: {
      at:
        stamps.length === 0
          ? (): IAutoMovieMotionGround => ground
          : prepareGroundImprintHistory(ground, stamps),
      prints,
      sunk: (contact: number): ((t: number) => number) =>
        sinks[contact] ?? readNoGroundImprint,
    },
  };
}
