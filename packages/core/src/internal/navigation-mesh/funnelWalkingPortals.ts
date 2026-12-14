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

import type { IWalkingPortal } from "./IWalkingPortal";
import { sameHorizontalPoint } from "./sameHorizontalPoint";
import { triangleAreaXZ } from "./triangleAreaXZ";

/** Port of DetourNavMeshQuery.cpp findStraightPath, Recast 9f4ce64458df.
 * Tighten each side until the opposite endpoint becomes a forced turn.
 */
export function funnelWalkingPortals(
  start: IAutoMovieVector3,
  portals: readonly IWalkingPortal[],
): IAutoMovieVector3[] {
  const path = [{ ...start }];
  let apex = start;
  let left = start;
  let right = start;
  let leftIndex = -1;
  let rightIndex = -1;
  for (let i = 0; i < portals.length; ++i) {
    const next = portals[i]!;
    if (triangleAreaXZ(apex, right, next.right) >= 0) {
      if (
        sameHorizontalPoint(apex, right) ||
        triangleAreaXZ(apex, left, next.right) < 0
      ) {
        right = next.right;
        rightIndex = i;
      } else {
        apex = left;
        path.push({ ...apex });
        i = leftIndex;
        rightIndex = i;
        right = apex;
        continue;
      }
    }
    if (triangleAreaXZ(apex, left, next.left) <= 0) {
      if (
        sameHorizontalPoint(apex, left) ||
        triangleAreaXZ(apex, right, next.left) > 0
      ) {
        left = next.left;
        leftIndex = i;
      } else {
        apex = right;
        path.push({ ...apex });
        i = rightIndex;
        leftIndex = i;
        left = apex;
      }
    }
  }
  const end = portals[portals.length - 1]!.left;
  if (!sameHorizontalPoint(path[path.length - 1]!, end)) path.push({ ...end });
  return path;
}
