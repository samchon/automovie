import type {
  IAutoMovieAngleRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IQuadrupedRootCircle } from "./IQuadrupedRootCircle";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { QUADRUPED_SCAPULA_RANGE } from "./QUADRUPED_SCAPULA_RANGE";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";

/**
 * Fit a sagittal limb to a fixed sole without moving either end of its
 * terminal bar. The carpus or hock travels on a circle about the pastern.
 * Every clinical boundary cuts that circle at at most two points.
 *
 * @param rest Five neutral controls in limb order, metres.
 * @param fore The elbow bends behind the animal and the stifle in front.
 * @param limits Flexion ranges from neutral, proximal to distal, degrees.
 * @returns A reader of the proposed chain and its parent's turn in radians.
 *   Keeps a legal fold, or returns the nearest admissible cannon direction.
 */
export function prepareQuadrupedDistalFit(
  rest: readonly IAutoMovieVector3[],
  fore: boolean,
  limits: readonly (IAutoMovieAngleRange | undefined)[],
) {
  const degree: number = AutoMovieArchetypeUnits.DEGREE;
  const branch: number = fore ? -1 : 1;
  const a: number = length(0);
  const b: number = length(1);
  const c: number = length(2);
  const planeRoundoff: number = 64 * Number.EPSILON * Math.max(
    a, b, c, length(3), Math.abs(rest[0]!.x),
  );
  const neutral: readonly number[] = rest.slice(1).map((_, i: number): number =>
    angle(rest, i),
  );
  const ranges = neutral.map((direction: number, i: number) => {
    const range: IAutoMovieAngleRange | undefined = limits[i];
    const relative: number = direction - (neutral[i - 1] ?? 0);
    const inset: number = Math.min(
      64 * Number.EPSILON * Math.PI,
      ((range?.max ?? 180) - (range?.min ?? -180)) * degree / 4,
    );
    return {
      relative,
      low: relative - (range?.max ?? 180) * degree + inset,
      high: relative - (range?.min ?? -180) * degree - inset,
      inset,
    };
  });
  const [upper, middle, lower, terminal] = ranges;
  const interior: number = Math.min(
    64 * Number.EPSILON * (a + b),
    Math.min(a, b),
  );
  const radii: number[] = [a + b - interior, Math.abs(a - b) + interior];
  const offsets: { length: number; angle: number }[] = [];
  for (const bend of [middle!.low, middle!.high])
    radii.push(Math.hypot(a + b * Math.cos(bend), b * Math.sin(bend)));
  // A nonzero minimum elbow or stifle bend limits extension before
  // the straight two-bar radius.
  const canLock: boolean = middle!.low <= 0 && middle!.high >= 0;
  const extension: number = middle!.low > 0
    ? radii[2]!
    : middle!.high < 0
      ? radii[3]!
      : radii[0]!;
  const folded: number = middle!.low > -Math.PI && middle!.high < Math.PI
    ? Math.min(radii[2]!, radii[3]!)
    : radii[1]!;
  for (const bend of [lower!.low, lower!.high]) {
    const down: number = c + b * Math.cos(bend);
    const forward: number = -b * Math.sin(bend);
    offsets.push({
      length: Math.hypot(down, forward),
      angle: Math.atan2(forward, down),
    });
  }
  const bearing: number = Math.atan2(
    rest[3]!.z - rest[0]!.z,
    rest[0]!.y - rest[3]!.y,
  );
  const neutralReach: number = Math.hypot(
    rest[2]!.z - rest[0]!.z,
    rest[0]!.y - rest[2]!.y,
  );
  return { fit, project, support, vertical };

  /**
   * Intersect the vertical root line with the wrist's reach disk and
   * the outer shoulder limit. A free fore must cross the elbow's back
   * limit continuously before its wrist can pass from behind to ahead.
   */
  function vertical(
    target: IQuadrupedRootRangeConstraint,
    free: boolean,
    turn: number,
    cannon: number,
    shift: number,
  ) {
    const joint = target.scapula ?? target.pelvis;
    const origin = joint === undefined
      ? target.attachment
      : glenoidQuadrupedScapula(joint, turn);
    const x: number = target.goal.z + shift - origin.z - c * Math.sin(cannon);
    const y: number = target.goal.y - origin.y + c * Math.cos(cannon);
    // The inverse derivative also diverges on a loaded leg. Keep the
    // same bend reserve on both sides of touchdown and release.
    const radius: number = canLock ? neutralReach : extension;
    let maximum: number = free
      ? y + radius + (canLock ? 0 : c * (1 - Math.cos(cannon))) - planeRoundoff
      : y + Math.sqrt(Math.max(0, (radius - x) * (radius + x)));
    let outer: IQuadrupedRootCircle | undefined;
    if (!free) {
      outer = { y, z: x, radius };
      // On the fore branch A < B, increasing drop decreases B and
      // increases A. On the hind branch these directions reverse.
      // Either limit can stop the rise before full extension.
      // At a branch change the two bars coincide in direction, so
      // their outer radius already bounds both sides of the switch.
      const distal: number = cannon - (fore ? lower!.high : lower!.low);
      const span: number = x - b * Math.sin(distal);
      const rise: number = Math.sqrt(Math.max(0, (a - span) * (a + span)));
      const wrist: number = y + b * Math.cos(distal);
      if (
        Math.abs(span) <= a &&
        branch * (Math.atan2(span, rise) -
        distal) > 0 &&
        wrist + rise < maximum
      ) {
        maximum = wrist + rise;
        outer = { y: wrist, z: span, radius: a };
      }
      const proximal: number = (fore ? upper!.high : upper!.low) - turn;
      const reach: number = x - a * Math.sin(proximal);
      const down: number = Math.sqrt(Math.max(0, (b - reach) * (b + reach)));
      const elbow: number = y + a * Math.cos(proximal);
      if (
        Math.abs(reach) <= b &&
        branch * (proximal -
        Math.atan2(reach, down)) > 0 &&
        elbow + down < maximum
      ) {
        maximum = elbow + down;
        outer = { y: elbow, z: reach, radius: b };
      }
    }
    const low: number = upper!.low - turn;
    const offset: number = x - a * Math.sin(low);
    const minimum: number = fore && Math.abs(offset) <= b
      ? y + a * Math.cos(low) + Math.sqrt((b - offset) * (b + offset))
      : -Infinity;
    // A planted wrist also has an inner radius. Past it the stifle
    // would fold beyond its clinical limit even though both bars reach.
    const inner: number = free || Math.abs(x) > folded
      ? -Infinity
      : y + Math.sqrt((folded - x) * (folded + x));
    return {
      minimum: Math.max(minimum, inner),
      maximum,
      lower: free
        ? undefined
        : minimum > inner
          ? { y: y + a * Math.cos(low), z: offset, radius: b }
          : { y, z: x, radius: folded },
      upper: outer,
    };
  }

  /**
   * Rotate the resting chain toward its ankle, then express the remaining
   * two-bar boundaries as circles in common root coordinates. A fixed
   * proximal angle fixes the elbow, a fixed distal angle fixes the elbow
   * relative to the wrist. A fixed elbow angle fixes the wrist radius.
   */
  function support(
    target: IQuadrupedRootRangeConstraint,
    tip: IAutoMovieVector3,
    free: boolean,
  ) {
    const { goal, attachment, scapula } = target;
    const delta: number = Math.atan2(goal.z - attachment.z, attachment.y - goal.y) -
      bearing;
    const bound: number = QUADRUPED_SCAPULA_RANGE * degree / 2;
    // One unturned pelvis is shared by the two hips. If this support
    // cannot close at rest, the key's full solve can rotate the pelvis.
    const turn: number = scapula === undefined
      ? 0
      : Math.max(-bound, Math.min(bound, -delta));
    const joint = scapula === undefined
      ? attachment
      : glenoidQuadrupedScapula(scapula, turn);
    const sole: number = Math.atan2(tip.z - goal.z, goal.y - tip.y);
    const cannon: number = Math.max(
      sole - terminal!.high,
      Math.min(
        sole - terminal!.low,
        neutral[2]! + delta + branch * (target.fold ?? 0) * degree,
      ),
    );
    const y: number = goal.y - joint.y + c * Math.cos(cannon);
    const z: number = goal.z - joint.z - c * Math.sin(cannon);
    const circles: IQuadrupedRootCircle[] = [];
    // An airborne foot contributes its unshifted reach boundary. Its
    // circle gives the root a candidate near the next touchdown even
    // when no loaded limb supplies that boundary.
    if (free) circles.push({ y, z, radius: extension });
    else {
      if (canLock) circles.push({ y, z, radius: neutralReach });
      for (const radius of radii) circles.push({ y, z, radius });
      for (const limit of [upper!.low, upper!.high])
        circles.push({ y: y + a * Math.cos(limit - turn), z: z - a * Math.sin(limit - turn), radius: b });
      for (const limit of [lower!.low, lower!.high])
        circles.push({ y: y + b * Math.cos(cannon - limit), z: z - b * Math.sin(cannon - limit), radius: a });
    }
    // Only cull points outside the two-bar disk. Allow for cancellation
    // when expressing the same wrist in root and joint coordinates.
    // The clinical limits and the bend reserve still belong to read().
    const reach: number = a + b + planeRoundoff + Number.EPSILON * (
      Math.abs(goal.z) +
        Math.abs(goal.y) +
        Math.abs(joint.z) +
        Math.abs(joint.y)
    );
    const squared: number = reach * reach;
    return { circles, free, read, within };

    function within(height: number, shift: number, fixed: boolean): boolean {
      const down: number = height - y;
      // Only a free foot can slide horizontally to recover its reach.
      const forward: number = free && !fixed ? 0 : z - shift;
      return down * down + forward * forward <= squared;
    }

    function read(height: number, shift: number, preserve: boolean) {
      if (
        preserve &&
        canLock &&
        !free &&
        Math.hypot(height - y, z - shift) > neutralReach + planeRoundoff
      )
        return undefined;
      const points = project(
        { x: joint.x, y: joint.y + height, z: joint.z + shift },
        goal,
        tip,
        turn,
        cannon,
        free,
        true,
      );
      return points === undefined
        ? undefined
        : { turn, cannon, offset: points[3]!.z - goal.z };
    }
  }

  function length(i: number): number {
    return Math.hypot(rest[i + 1]!.z - rest[i]!.z, rest[i]!.y - rest[i + 1]!.y);
  }

  function angle(chain: readonly IAutoMovieVector3[], i: number): number {
    return Math.atan2(
      chain[i + 1]!.z - chain[i]!.z,
      chain[i]!.y - chain[i + 1]!.y,
    );
  }

  function inside(i: number, angle: number): boolean {
    const { relative, low, high, inset } = ranges[i]!;
    const delta: number = angle - relative;
    const value: number = Math.abs(delta) <= Math.PI
      ? angle
      : relative + Math.atan2(Math.sin(delta), Math.cos(delta));
    return value >= low - inset && value <= high + inset;
  }

  function fit(
    points: readonly IAutoMovieVector3[],
    parent: number,
  ): readonly IAutoMovieVector3[] | undefined {
    const root: IAutoMovieVector3 = points[0]!;
    const ankle: IAutoMovieVector3 = points[3]!;
    // Spatial footholds keep their own support-plane solution and FK check.
    if (Math.abs(root.x - ankle.x) > planeRoundoff ||
        Math.abs(root.x - points[4]!.x) > planeRoundoff) return points;
    const preferred: number = angle(points, 2);
    const sole: number = angle(points, 3);
    const start: number = angle(points, 0);
    const second: number = angle(points, 1);
    if (inside(3, sole - preferred) && inside(2, preferred - second) &&
        inside(1, second - start) && inside(0, start + parent)) return points;
    return project(root, ankle, points[4]!, parent, preferred, false);
  }

  /** Close the two proximal bars about a prescribed cannon direction. */
  function project(
    root: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    tip: IAutoMovieVector3,
    parent: number,
    preferred: number,
    free: boolean,
    fixedCannon: boolean | "guided" = false,
    reserve: boolean = free && canLock,
  ): readonly IAutoMovieVector3[] | undefined {
    const sole: number = Math.atan2(tip.z - ankle.z, ankle.y - tip.y);
    const z: number = ankle.z - root.z;
    const down: number = root.y - ankle.y;
    let best: readonly IAutoMovieVector3[] | undefined;
    let distance: number = Infinity;
    admit(preferred);
    if (best !== undefined) return best;
    if (free) {
      // Intersect the wrist's horizontal line with the shoulder, elbow and
      // carpal limit circles. Only an airborne foot may shift along it.
      const forward: number = c * Math.sin(preferred);
      const drop: number = down - c * Math.cos(preferred);
      if (!canLock && fixedCannon === "guided" && drop > 0) {
        // A horizontal cut of the reach disk shrinks as sqrt(gap) at
        // its bottom. Join the positive gap to zero with a quadratic
        // matching both slopes, so the permitted half-width closes
        // linearly. Use only the available cannon rise and bend reserve.
        const gap: number = extension - drop;
        const width: number = Math.min(
          c * (1 - Math.cos(preferred)),
          extension - neutralReach,
        );
        const wrist: number = z - forward;
        if (Math.abs(gap) < width && Math.hypot(wrist, drop) > extension) {
          const rise: number = (gap + width) ** 2 / (4 * width);
          const half: number = Math.sqrt(rise * (2 * extension - rise));
          const x: number = Math.max(-half, Math.min(half, wrist));
          // Keep the ankle height exact. The wrist stays on the clinical
          // reach circle, and the free cannon supplies the remaining drop.
          const cosine: number = (down -
            Math.sqrt((extension - x) * (extension + x))) /
            c;
          if (Math.abs(cosine) <= 1) {
            const angle: number = Math.sign(preferred) * Math.acos(cosine);
            admit(angle, x + c * Math.sin(angle) - z);
            if (best !== undefined) return best;
          }
        }
      }
      // The two horizontal projections inside the shoulder-stop circle
      // are disconnected. Keep wrist Z, place it on the lower arc, and
      // rotate the cannon to recover the requested lift. This joins both
      // ends of the gap without changing the sign of the elbow bend.
      if (
        !canLock &&
        fixedCannon === "guided" &&
        drop > extension &&
        down <= extension + c
      ) {
        // A fixed clinical bend bounds the drop. Rotate the free cannon
        // toward vertical from its current side, keeping the lift and
        // placing the wrist directly beneath the attachment.
        const angle: number = Math.sign(preferred) *
          Math.acos((down - extension) / c);
        admit(angle, c * Math.sin(angle) - z);
        if (best !== undefined) return best;
      }
      const stop: number = upper!.low - parent;
      const span: number = z - forward - a * Math.sin(stop);
      if (fore && fixedCannon !== true && Math.abs(span) < b) {
        const remaining: number = down -
          a * Math.cos(stop) -
          Math.sqrt((b - span) * (b + span));
        if (remaining >= -c && remaining <= c * Math.cos(preferred)) {
          const direction: number = Math.sign(preferred || 1) *
            Math.acos(remaining / c);
          admit(direction, c * Math.sin(direction) - forward, stop);
          if (best !== undefined) return best;
        }
      }
      const along = (x: number, y: number, radius: number): void => {
        if (Math.abs(y) > radius) return;
        const span: number = Math.sqrt((radius - y) * (radius + y));
        admit(preferred, forward + x - span - z);
        admit(preferred, forward + x + span - z);
      };
      // At a straight elbow the inverse derivative diverges. Keep the
      // natural bend during swing whenever its horizontal line allows
      // it. Release the reserve only if every such closure fails.
      if (reserve) along(0, drop, neutralReach);
      for (const radius of radii) along(0, drop, radius);
      for (const limit of [upper!.low, upper!.high])
        along(a * Math.sin(limit - parent), drop - a * Math.cos(limit - parent), b);
      for (const limit of [lower!.low, lower!.high]) {
        // A known wrist angle gives both elbow coordinates directly.
        // Reconstructing them with acos near full extension can reject
        // the exact boundary through cancellation.
        const next: number = preferred - limit;
        const y: number = drop - b * Math.cos(next);
        if (Math.abs(y) > a) continue;
        const span: number = Math.sqrt((a - y) * (a + y));
        const x: number = forward + b * Math.sin(next);
        for (const side of [-span, span]) {
          const first: number = Math.atan2(side, y);
          if (branch * (first - next) >= 0)
            admit(preferred, x + side - z, first);
        }
      }
      if (best !== undefined) return best;
      if (reserve)
        return project(root, ankle, tip, parent, preferred, free, fixedCannon, false);
    }
    if (fixedCannon) return undefined;
    // Fixing the sole's relative angle fixes the cannon outright.
    admit(sole - terminal!.low);
    admit(sole - terminal!.high);
    // A fixed elbow angle fixes the shoulder-to-wrist distance.
    for (const radius of radii) crossings(z, down, c, radius, 0);
    // A fixed upper angle fixes the elbow in the parent's frame.
    for (const limit of [upper!.low, upper!.high])
      crossings(z - a * Math.sin(limit - parent), down - a * Math.cos(limit - parent), c, b, 0);
    // At a fixed carpal angle the two lower bars rotate as one.
    for (const offset of offsets)
      crossings(z, down, offset.length, a, offset.angle);
    return best;

    function crossings(
      x: number,
      y: number,
      orbit: number,
      radius: number,
      offset: number,
    ): void {
      const length: number = Math.hypot(x, y);
      const inner: number = Math.abs(length - orbit);
      const outer: number = length + orbit;
      if (length === 0 || orbit === 0 || radius < inner || radius > outer)
        return;
      const centre: number = Math.atan2(x, y) - offset;
      const spread: number = 2 * Math.atan2(
        Math.sqrt((radius - inner) * (radius + inner)),
        Math.sqrt((outer - radius) * (outer + radius)),
      );
      admit(centre - spread);
      admit(centre + spread);
    }

    function admit(direction: number, shift: number = 0, known?: number): void {
      const delta: number = direction - preferred;
      const change: number = shift === 0
        ? Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)))
        : Math.abs(shift);
      if (change >= distance || !inside(3, sole - direction)) return;
      const x: number = z + shift - c * Math.sin(direction);
      const y: number = down - c * Math.cos(direction);
      const reach: number = Math.hypot(x, y);
      if (reserve && reach > neutralReach + planeRoundoff) return;
      if (reach === 0 || reach > a + b || reach < Math.abs(a - b)) return;
      const cosine: number = (a * a + reach * reach - b * b) / (2 * a * reach);
      const first: number = known ??
        (Math.atan2(x, y) +
        branch * Math.acos(Math.max(-1, Math.min(1, cosine))));
      if (!inside(0, first + parent)) return;
      const forward: number = a * Math.sin(first);
      const drop: number = a * Math.cos(first);
      const next: number = Math.atan2(x - forward, y - drop);
      if (!inside(1, next - first) || !inside(2, direction - next)) return;
      distance = change;
      best = [
        root,
        { x: root.x, y: root.y - drop, z: root.z + forward },
        { x: root.x, y: root.y - y, z: root.z + x },
        shift === 0 ? ankle : { ...ankle, z: ankle.z + shift },
        shift === 0 ? tip : { ...tip, z: tip.z + shift },
      ];
    }
  }
}
