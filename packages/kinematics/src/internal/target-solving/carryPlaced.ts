import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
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
import { findPieces } from "../pose-joining/findPieces";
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
 * A root that its mass has moved goes on in the same way. The mass knows its place and never its turn, so
 * the place differs by nothing and the turn is kept.
 *
 * Where the mass changes its support later, its way there is known already. The difference to that
 * way ends there, so it fades evenly until then.
 *
 * The result supplies only the starting pose at this second. Delays and
 * earlier holds still read the unaltered movement.
 *
 * @param pieces The movement as the target reads it.
 * @param posed The targets that have a pose.
 * @param changed The seconds at which the support of some bodies changes or they fly.
 */
export function carryPlaced(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second }: Pick<ITarget, "second">,
  posed: readonly Pick<IPosedTarget, "second" | "knot" | "laid">[],
  changed: ReadonlyMap<number, readonly number[]>,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging } = timed;
  const placed: Map<number, Pick<IPosedTarget, "second" | "knot">> = new Map();
  for (const one of posed)
    for (const { body, root } of one.laid)
      if (
        root &&
        one.second < second &&
        one.second > (placed.get(body)?.second ??
        -Infinity)
      )
        placed.set(body, one);
  if (placed.size === 0) return { success: true, value: pieces };
  const sections = rootSections(timed, true);
  let out: IAutoMovieResolvedPieces[] | undefined;
  let lookup: ReturnType<typeof findPieces.prepare> | undefined;
  for (const [body, { second: then, knot }] of placed) {
    // One hold may take over from another on the way.
    let until: number = then;
    for (let i: number = 0; i < sections.length; ++i) {
      const { body: other, by, interval: { start, end } } = sections[i]!;
      if (other === body && by === "rest" && start <= until && end > until)
        until = end;
    }
    if (second > until) continue;
    // What was let go in between has gone where its flight took it.
    let seenHeld: boolean = false;
    let seenFree: boolean = false;
    for (let i: number = 0; i < timed.holders.length; ++i) {
      const { body: other, phase, holder, relations } = timed.holders[i]!;
      if (other !== body) continue;
      const { start, end } = timed.schedule.phases[phase]!.interval;
      if (start < second && then < end) {
        if (holder !== -1 || relations.length > 0) seenHeld = true;
        else seenFree = true;
        if (seenHeld && seenFree) break;
      }
    }
    const isHeld: boolean = seenHeld !== seenFree;
    if (!isHeld) continue;
    let next = Infinity;
    for (const [at, bodies] of changed)
      if (then < at && at < next && bodies.includes(body)) next = at;
    if (next <= second) continue;
    const current = (lookup ??= findPieces.prepare(pieces)).at(body, second, "left");
    if (current === null) continue;
    const moved: IAutoMovieRigidTransform[] = [];
    for (const at of [then, second]) {
      const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
        passes,
        staging,
        pieces,
        framePieces: lookup.at,
        bodies: [body],
        second: at,
        side: "left",
      });
      if (!there.success) return there;
      moved.push(there.value.bodies[0]!.root);
    }
    const [before, now] = moved as [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
    const { root } = knot.pose.bodies.find((one) => one.body === body)!;
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      root.position,
      before.position,
    );
    // Even a turn below the angular tolerance can move a distant site
    // farther than the distance tolerance.
    const { x, y, z, w } = root.rotation;
    const from = before.rotation;
    if (way.x === 0 && way.y === 0 && way.z === 0 &&
      ((x === from.x && y === from.y && z === from.z && w === from.w) ||
        (x === -from.x &&
          y === -from.y &&
          z === -from.z &&
          w === -from.w))) continue;
    const share: number = next === Infinity
      ? 1
      : (next - second) / (next - then);
    const turned: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(
        root.rotation,
        AutoMovieGeometryQuaternion.inverse(before.rotation),
      ),
      now.rotation,
    );
    const place = AutoMovieGeometryVector3.addScaled(now.position, way, share);
    const turn = AutoMovieGeometryQuaternion.prepareSlerp(now.rotation, turned)(
      share,
    );
    out ??= [...pieces];
    out[pieces.indexOf(current)] = {
      ...current,
      holder: -1,
      place: standCurve("place", [place.x, place.y, place.z], current.interval),
      attitude: standCurve("attitude", [turn.x, turn.y, turn.z, turn.w], current.interval),
    };
  }
  return { success: true, value: out ?? pieces };
}
