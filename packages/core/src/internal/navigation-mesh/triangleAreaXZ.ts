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

/**
 * Twice the signed horizontal area of a triangle, the cross product of
 * `b - a` and `c - a` on the XZ plane: positive when `c` turns from `a`→`b`
 * toward +Z as +X turns toward +Z. It is the negation of Recast's
 * `dtTriArea2D` (DetourCommon.h, Recast 9f4ce64458df), so the funnel's
 * comparisons flip sign against `dtFindStraightPath`.
 */
export function triangleAreaXZ(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}
