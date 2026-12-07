//
// Copyright (c) 2009-2010 Mikko Mononen memon@inside.org
//
// This software is provided 'as-is', without any express or implied
// warranty.  In no event will the authors be held liable for any damages
// arising from the use of this software.
// Permission is granted to anyone to use this software for any purpose,
// including commercial applications, and to alter it and redistribute it
// freely, subject to the following restrictions:
// 1. The origin of this software must not be misrepresented; you must not
//    claim that you wrote the original software. If you use this software
//    in a product, an acknowledgment in the product documentation would be
//    appreciated but is not required.
// 2. Altered source versions must be plainly marked as such, and must not be
//    misrepresented as being the original software.
// 3. This notice may not be removed or altered from any source distribution.
//
// Adapted to TypeScript for horizontal rectangular corridors.
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { prepareFirstAtOrAfter } from "../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import type { IWalkingCell } from "./IWalkingCell";
import type { IWalkingPortal } from "./IWalkingPortal";
import type { IWalkingStrip } from "./IWalkingStrip";
import { funnelWalkingPortals } from "./funnelWalkingPortals";

/** Merge X-major partition cells into one ordered corridor when possible. */
export function prepareWalkingCorridor(
  cells: readonly IWalkingCell[],
  y: number,
): ((from: IAutoMovieVector3, to: IAutoMovieVector3) => IAutoMovieVector3[]) | null {
  const strips: IWalkingStrip[] = [];
  for (const cell of cells) {
    const last = strips[strips.length - 1];
    if (last?.start === cell.min.x) {
      if (last.high !== cell.min.z) return null;
      last.high = cell.max.z;
    } else {
      strips.push({
        start: cell.min.x,
        end: cell.max.x,
        low: cell.min.z,
        high: cell.max.z,
      });
    }
  }
  const portals: IWalkingPortal[] = [];
  for (let i = 1; i < strips.length; ++i) {
    const before = strips[i - 1]!;
    const after = strips[i]!;
    const low = Math.max(before.low, after.low);
    const high = Math.min(before.high, after.high);
    if (before.end !== after.start || low > high) return null;
    portals.push({
      left: { x: after.start, y, z: high },
      right: { x: after.start, y, z: low },
    });
  }
  const portalX = (i: number): number => portals[i]!.left.x;
  const firstAtOrAfter = prepareFirstAtOrAfter(portals.length, portalX);
  const firstAfter = prepareFirstAfter(portals.length, portalX);
  return (from, to) => {
    const reverse = from.x > to.x;
    const start = reverse ? to : from;
    const end = reverse ? from : to;
    const crossed: IWalkingPortal[] = [];
    const limit: number = firstAfter(end.x);
    // A portal on an endpoint counts when that endpoint needs to cross it.
    for (let i: number = firstAtOrAfter(start.x); i < limit; ++i) {
      const portal: IWalkingPortal = portals[i]!;
      const x = portal.left.x;
      if (x === start.x) {
        const strip: IWalkingStrip = strips[i + 1]!;
        if (start.z < strip.low || start.z > strip.high) crossed.push(portal);
      } else if (x === end.x) {
        const strip: IWalkingStrip = strips[i]!;
        if (end.z < strip.low || end.z > strip.high) crossed.push(portal);
      } else crossed.push(portal);
    }
    crossed.push({ left: end, right: end });
    const path = funnelWalkingPortals(start, crossed);
    return reverse ? path.reverse() : path;
  };
}
