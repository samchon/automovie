import type { IAutoMovieEnvironmentRouteGraph } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IJoinedLinkRefusal } from "./IJoinedLinkRefusal";
import type { IJoinedRouteBody } from "./IJoinedRouteBody";
import { sectionSupport } from "./sectionSupport";

/** The narrowest portal or section limits the entire directed leg. */
export function internalLinkRefusals(
  link: IAutoMovieEnvironmentRouteGraph.ILink,
  portals: ReadonlyMap<string, IAutoMovieEnvironmentRouteGraph.IPortal>,
  body: IJoinedRouteBody,
): IJoinedLinkRefusal[] {
  const from = portals.get(link.from);
  const to = portals.get(link.to);
  let width = Math.min(from?.width ?? Infinity, to?.width ?? Infinity);
  let height = Math.min(from?.height ?? Infinity, to?.height ?? Infinity);
  let sill = 0;
  let gap = 0;
  let open: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const section of link.sections) {
    width = Math.min(width, section.width);
    height = Math.min(height, section.height ?? Infinity);
    const support = sectionSupport(section);
    // A suspended floor seam at a point is not a landing. Match the
    // planner's reset rule even when the caller only asks for gap limits.
    if (support !== "none" && open.numerator !== 0n) {
      const first = section.points[0];
      if (support !== "floor" || section.surfaceId !== null ||
          section.points.some((p) => p.x !== first.x || p.y !== first.y || p.z !== first.z))
        open = MOTION_KEY_ZERO;
    }
    if ((support !== "none" || body.maxGap === undefined) &&
        (support !== "floor" || body.maxStepHeight === undefined)) continue;
    for (let i = 1; i < section.points.length; ++i) {
      const a = section.points[i - 1]!;
      const b = section.points[i]!;
      if (support === "none") {
        const metres = horizontalDistance(a, b);
        // An overflowed span has no exact fraction to add.
        if (metres === Infinity) gap = Infinity;
        else open = addMotionKeyFractions(open, toMotionKeyFraction(metres));
      } else if (section.kind === "tread" || (section.kind === "grade" && a.x === b.x && a.z === b.z)) {
        sill = Math.max(sill, Math.abs(b.y - a.y));
      }
    }
    if (support === "none") gap = Math.max(gap, roundMotionKeyFraction(open, 1));
  }
  const refusals: IJoinedLinkRefusal[] = [];
  if (width < body.width) refuse("width", width, body.width);
  if (height < body.height) refuse("height", height, body.height);
  if (body.maxStepHeight !== undefined && sill > body.maxStepHeight) refuse("sill", sill, body.maxStepHeight);
  if (body.maxGap !== undefined && gap > body.maxGap) refuse("gap", gap, body.maxGap);
  return refusals;

  function refuse(kind: IJoinedLinkRefusal["kind"], measured: number, limit: number): void {
    refusals.push({
      linkId: link.connectorId, kind, measured, limit,
      message: `Link "${link.connectorId}" has ${kind} ${measured} m outside the body limit of ${limit} m.`,
    });
  }
}
