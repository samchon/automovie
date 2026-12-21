import type {
  IAutoMovieMotionHumanFoot as Foot,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { humanSignature } from "./humanSignature";

const SOLE_NAMES = ["heel", "ball", "toe"] as const;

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
  // Capture contract, FootSlip.ts:33-49 and FootSlip.test.ts:17-46.
  // Within one micrometre prefer heel, then ball, then toe.
  let index = 0;
  let best = local ? local(points[0]!).y : points[0]!.y;
  for (let i = 1; i < points.length; ++i) {
    const p = points[i]!;
    const height = local ? local(p).y : p.y;
    if (height < best - 1e-6) {
      index = i;
      best = height;
    }
  }
  return { socket: SOLE_NAMES[index]!, point: points[index]! };
}
