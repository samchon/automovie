import type {
  IAutoMovieMotionHumanFoot as Foot,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { humanSignature } from "./humanSignature";

export function soleContact(
  pose: ReturnType<typeof humanSignature>,
  side: "Left" | "Right",
  held?: Foot.Socket,
  local?: (p: Vector) => Vector,
): { socket: Foot.Socket; point: Vector } | null {
  if (held) {
    const point = pose.site(held + side)?.position;
    return point ? { socket: held, point } : null;
  }
  const points = pose.sockets(side);
  if (!points) return null;
  const names = ["heel", "ball", "toe"] as const;
  // Capture contract, FootSlip.ts:33-49 and FootSlip.test.ts:17-46.
  // Within one micrometre prefer heel, then ball, then toe.
  let index = 0;
  const heights = points.map((p) => local ? local(p).y : p.y);
  for (let i = 1; i < points.length; i++)
    if (heights[i]! < heights[index]! - 1e-6) index = i;
  return { socket: names[index]!, point: points[index]! };
}
