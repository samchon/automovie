import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

export function targetsProp(target: Target, prop: string, sphere: boolean): boolean {
  // Only a named contact site identifies material without a geometric
  // check. A change of axes alone preserves the site's origin.
  if (!sphere) {
    while (target.type === "proportional" && !target.x && !target.y && !target.z) target = target.of;
    return target.type === "site" && target.entity === prop;
  }
  switch (target.type) {
    case "world": return true;
    case "centre":
    case "site":
    case "link":
    case "root": return target.entity === prop;
    case "offset":
    case "extended": return targetsProp(target.of, prop, true);
    case "proportional": {
      // Each component inherits its origin from 'of' unless 'from'
      // replaces it. 'toward' and radius multiples set direction and
      // distance only. A heading can therefore use the performer's axes
      // while all three components come from the ball.
      const sources: Set<Target> = new Set([
        target.x?.from ?? target.of, target.y?.from ?? target.of, target.z?.from ?? target.of,
      ]);
      for (const source of sources) if (!targetsProp(source, prop, true)) return false;
      return true;
    }
    default: return false;
  }
}
