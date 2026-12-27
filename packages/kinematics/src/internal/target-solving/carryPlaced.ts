import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import { cutPieces } from "../piece-joining/cutPieces";
import { rootSections } from "../root-carrying/rootSections";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITarget } from "./ITarget";

/**
 * Leave each root where an earlier target has placed it, as long as contacts hold it without a break.
 *
 * A target reads a root from the movement, which does not know yet where the targets of the same pass
 * have put it. So the last pose of a hold would go back, although nothing states any more than that the
 * body stays. One that asks something of the root goes on from there too: what it leaves open, such as
 * the turn of a thing that is held at one point, stays as it is. What the movement itself does since then
 * goes on top.
 *
 * A root that is asked for and that its mass has moved stands where it has to be already, so nothing is
 * added to that.
 *
 * Where the mass changes its support later, its way there is known already. The difference to that
 * way ends there, so it fades evenly until then.
 *
 * @param pieces The movement as the target reads it.
 * @param posed The targets that have a pose.
 * @param changed The seconds at which the support of some bodies changes or they fly.
 */
export function carryPlaced(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second, roots }: Pick<ITarget, "second" | "roots">,
  posed: readonly Pick<IPosedTarget, "second" | "knot" | "laid">[],
  changed: ReadonlyMap<number, readonly number[]>,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging } = timed;
  const placed: Map<number, Pick<IPosedTarget, "second" | "knot">> = new Map();
  const byMass: ReadonlySet<number> = new Set(Array.from(changed.values()).flat());
  for (const one of posed)
    for (const { body, root } of one.laid)
      if (root && one.second < second && !(byMass.has(body) && roots.includes(body)) && one.second > (placed.get(body)?.second ?? -Infinity))
        placed.set(body, one);
  let out: readonly IAutoMovieResolvedPieces[] = pieces;
  for (const [body, { second: then, knot }] of placed) {
    // One hold may take over from another on the way.
    const until: number = rootSections(timed, true).reduce((reached, { body: other, by, interval: { start, end } }) =>
      (other === body && by === "rest" && start <= reached ? Math.max(reached, end) : reached), then);
    // What was let go in between has gone where its flight took it.
    const touches: ReadonlySet<boolean> = new Set(timed.holders.flatMap(({ body: other, phase, holder, relations }) => {
      const { start, end } = timed.schedule.phases[phase]!.interval;
      return other === body && start < second && then < end ? [holder !== -1 || relations.length > 0] : [];
    }));
    const isHeld: boolean = second <= until && touches.size === 1;
    const next: number = Math.min(...Array.from(changed, ([at, bodies]) => (then < at && bodies.includes(body) ? at : Infinity)));
    if (!isHeld || next <= second) continue;
    const moved: IAutoMovieRigidTransform[] = [];
    for (const at of [then, second]) {
      const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({ passes, staging, pieces, bodies: [body], second: at, side: "left" });
      if (!there.success) return there;
      moved.push(there.value.bodies[0]!.root);
    }
    const [before, now] = moved as [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
    const { root } = knot.pose.bodies.find((one) => one.body === body)!;
    const { distance, angle } = staging.staging.tolerance;
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(root.position, before.position);
    if (AutoMovieGeometryVector3.length(way) <= distance &&
      AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(before.rotation, root.rotation)) <= angle) continue;
    const share: number = next === Infinity ? 1 : (next - second) / (next - then);
    const turned: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(root.rotation, AutoMovieGeometryQuaternion.inverse(before.rotation)),
      now.rotation,
    );
    out = standFrom(out, body, then, {
      position: AutoMovieGeometryVector3.addScaled(now.position, way, share),
      rotation: AutoMovieGeometryQuaternion.prepareSlerp(now.rotation, turned)(share),
    });
  }
  return { success: true, value: out };
}

/** Let the root of a body stand at a place from a second on. Its joints keep their curves. */
function standFrom(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  from: number,
  { position, rotation }: IAutoMovieRigidTransform,
): readonly IAutoMovieResolvedPieces[] {
  return pieces.flatMap((one): readonly IAutoMovieResolvedPieces[] => {
    const { start, end } = one.interval;
    if (one.body !== body || end <= from) return [one];
    const interval: IAutoMovieMotionInterval = { start: Math.max(start, from), end };
    return [
      ...(start < from ? [cutPieces(one, { start, end: from })] : []),
      {
        ...cutPieces(one, interval),
        holder: -1,
        place: standCurve("place", [position.x, position.y, position.z], interval),
        attitude: standCurve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], interval),
      },
    ];
  });
}
