import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { prepareFirstContaining } from "../keyframes/keyframeSearch/prepareFirstContaining";
import type { IGroundImprintBounds } from "./IGroundImprintBounds";
import type { IGroundImprintContacts } from "./IGroundImprintContacts";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import { admitGroundImprintRectangle } from "./admitGroundImprintRectangle";
import { groundImprintStampOverlaps } from "./groundImprintStampOverlaps";
import { prepareGroundImprintGrid } from "./prepareGroundImprintGrid";
import { prepareGroundImprintStamp } from "./prepareGroundImprintStamp";
import { readNoGroundImprint } from "./readNoGroundImprint";

/** Resolve Winkler penetration and the disjoint lattice masks in film order. */
export function admitGroundImprintContacts(
  props: Pick<AutoMovieGeometryGroundImprint.IProps, "contacts" | "material">,
  mode: "compressed" | "redistributed",
): IAutoMovieResult<IGroundImprintContacts, IAutoMovieConstraintError, null> {
  const { compliance, depth, compression, repose, spacing }: AutoMovieGeometryGroundImprint.IMaterial =
    props.material;
  const errors: IAutoMovieConstraintError[] = [];
  const report = (
    kind: IAutoMovieConstraintError["kind"],
    path: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): void => {
    errors.push({
      domain: "constraint",
      kind,
      severity: "error",
      path: `$input.${path}`,
      value,
      expected,
      reason,
      fix,
    });
  };
  if (compliance < 0)
    report(
      "range",
      "material.compliance",
      compliance,
      "Nonnegative compliance.",
      "A load must lower the support or leave it unchanged.",
      "Use nonnegative compliance.",
    );
  if (depth < 0)
    report(
      "range",
      "material.depth",
      depth,
      "A nonnegative depth cap.",
      "A negative depth cap would raise the surface under load.",
      "Use a nonnegative depth cap.",
    );
  if (compression < 0 || compression > 1)
    report(
      "range",
      "material.compression",
      compression,
      "A compression fraction from 0 to 1.",
      "Compression is the fraction of displaced volume retained by the material.",
      "Use a compression fraction from 0 to 1.",
    );
  if (repose <= 0 || repose > 90)
    report(
      "range",
      "material.repose",
      repose,
      "A repose angle in (0, 90] degrees.",
      "The angle must allow a positive displacement slope up to vertical.",
      "Use an angle above 0 and at most 90 degrees.",
    );
  // Own reciprocal `1 / spacing` overflows binary64 for subnormal spacing.
  if (spacing <= 0 || 1 / spacing === Infinity)
    report(
      "range",
      "material.spacing",
      spacing,
      "Positive grid spacing.",
      "The grid needs a positive distance between consecutive samples.",
      "Use a positive grid spacing.",
    );
  const materialAdmitted: boolean = errors.length === 0;
  let compressionReported: boolean = false;

  const stamps: IGroundImprintStamp[] = [];
  const acceptedBounds: IGroundImprintBounds = {
    left: Infinity,
    right: -Infinity,
    near: Infinity,
    far: -Infinity,
  };
  const sinks: ((t: number) => number)[] = [];
  const prints: AutoMovieGeometryGroundImprint.IPrint[] = [];
  const slope: number =
    repose === 90 ? Infinity : Math.tan((repose * Math.PI) / 180);
  const inverseSpacing: number = 1 / spacing;
  let priorStart: number = 0;
  for (const [index, contact] of props.contacts.entries()) {
    const prefix: string = "contacts[" + index + "]";
    const { start, end, load }: AutoMovieGeometryGroundImprint.IContact = contact;
    const before: number = errors.length;
    if (start < priorStart)
      report(
        "temporal",
        prefix + ".start",
        start,
        `A start at or after ${priorStart} seconds.`,
        "The contact starts before the film clock or an earlier authored contact.",
        "Use nonnegative starts in nondecreasing order.",
      );
    if (end <= start)
      report(
        "temporal",
        prefix + ".end",
        end,
        `An end after ${start} seconds.`,
        "The contact interval must have positive duration.",
        "End the contact after its start.",
      );
    if (load < 0)
      report(
        "range",
        prefix + ".load",
        load,
        "A nonnegative normal load.",
        "A press applies compression to the support.",
        "Use a nonnegative normal load.",
      );
    priorStart = Math.max(priorStart, start);
    if (!materialAdmitted || errors.length !== before) continue;
    if (compliance === 0 || depth === 0 || load === 0) {
      if (mode === "compressed") sinks.push(readNoGroundImprint);
      continue;
    }
    if (mode === "compressed" && compression !== 1) {
      if (!compressionReported)
        report(
          "physics",
          "material.compression",
          compression,
          "Full compression for loaded imprints.",
          "A positive-depth press needs the material to retain its displaced volume.",
          "Use full compression for loaded imprints.",
        );
      compressionReported = true;
      continue;
    }
    const outline: readonly IAutoMovieVector3[] = contact.outline(start);
    const box: IGroundImprintBounds | null = admitGroundImprintRectangle(
      outline,
      spacing,
    );
    const grid: ReturnType<typeof prepareGroundImprintGrid> =
      box === null ? prepareGroundImprintGrid(outline, spacing) : null;
    const bounds: IGroundImprintBounds | undefined = box ?? grid?.bounds;
    if (bounds === undefined) {
      report(
        "topology",
        prefix + ".outline",
        outline,
        "A simple grid-aligned rectilinear outline enclosing a grid vertex.",
        "The outline cannot define the columns lowered by the press.",
        "Use a simple grid-aligned rectilinear outline with an interior grid vertex.",
      );
      continue;
    }
    const area: number =
      grid?.area ?? (bounds.right - bounds.left) * (bounds.far - bounds.near);
    // Own area product can overflow binary64 on large footprints.
    if (area <= 0 || area === Infinity) {
      report(
        "range",
        prefix + ".outline",
        outline,
        "Finite positive area.",
        "The press area cannot be represented.",
        "Rescale the outline and spacing.",
      );
      continue;
    }
    const penetration: number = Math.min(depth, compliance * (load / area));
    if (penetration === 0) {
      if (mode === "compressed") sinks.push(readNoGroundImprint);
      continue;
    }
    const parts: readonly IGroundImprintBounds[] | undefined = grid?.parts;
    const beforePress: number = errors.length;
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
      report(
        "topology",
        prefix + ".outline",
        outline,
        "Disjoint imprint interiors.",
        "The outline overlaps the interior of an earlier positive-depth press.",
        "Separate the positive-depth imprint interiors.",
      );
    if (
      mode === "compressed" &&
      Math.SQRT2 * penetration * inverseSpacing > slope
    )
      report(
        "physics",
        prefix + ".load",
        load,
        "A displacement slope at or below the material's repose angle.",
        `A ${penetration} m indentation exceeds the repose limit at this grid spacing.`,
        "Reduce penetration or increase spacing or repose.",
      );
    if (errors.length !== beforePress) continue;
    if (mode === "compressed") {
      const holds: (t: number) => IAutoMovieMotionInterval | undefined =
        prepareFirstContaining([{ start, end }]);
      sinks.push((t: number): number =>
        holds(t) === undefined ? 0 : penetration,
      );
    }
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

  if (errors.length !== 0) return { success: false, value: null, errors };
  return { success: true, value: { stamps, prints, sinks } };
}
