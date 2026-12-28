import type { IAutoMovieStagedBody, IAutoMovieStagedMotion } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { findRelation } from "../motion-measuring/findRelation";
import { sourceSlip } from "../motion-measuring/sourceSlip";

/**
 * Integrate sampled relative material speed while a declared relation holds.
 * A round contact reads the instantaneous velocities at the touch through
 * sourceSlip. Following a fixed point on the rim over an entire frame instead
 * would count travel of the patch itself. Both one-sided probes are taken at
 * interior curve knots while distance accumulates continuously across smooth
 * cubic joins; only explicit interruptions and handovers in `breaks` split rows.
 * The trapezoids estimate distance only at the requested resolution and give no
 * guarantee between samples.
 */
export function auditContactSamples(
  props: auditContactSamples.IProps,
): readonly auditContactSamples.IRow[] {
  const { context, statement, seconds, breaks } = props;
  const first = seconds[0] ?? 0;
  const last = seconds.at(-1) ?? first;
  const invalid = (reason: string) => [{ start: first, end: last, reason }];
  const { start: motionStart, end: motionEnd } = context.motion.interval;
  const validSeconds = seconds.length >= 2 &&
    seconds[0]! >= motionStart &&
    seconds.at(-1)! <= motionEnd &&
    seconds.every((t, i) => i === 0 || t > seconds[i - 1]!) &&
    breaks.every((t) => t >= motionStart && t <= motionEnd);
  if (!validSeconds)
    return invalid("Contact sampling needs at least two ordered times.");
  const declared = context.staging.statements[statement]?.statement;
  if (declared?.type !== "relation")
    return invalid("No declared relation for the requested material points.");
  const relation = findRelation(context, statement);
  if (!relation) return invalid("No played relation for the requested material points.");
  const a = anchorFrame(relation.a);
  const b = anchorFrame(relation.b);
  if (!a || !b || (declared.meet === "surfaces" && a.site < 0 && b.site < 0))
    return invalid("No material coordinates on the declared contact.");
  let start = Math.max(first, relation.interval.start);
  const finish = Math.min(last, relation.interval.end);
  if (finish > start) {
    if (hasUnreadContact(context, statement, a, b, start, finish))
      return [{ start, end: finish, reason: "Contact motion is unavailable for part of this interval." }];
    // Order one needs no integration tolerance. The report owns the grid.
    const speed = sourceSlip(context, statement, 1, "m/s", { start, end: finish }, 0, 0);
    const breakEnds = [...new Set(breaks.filter((t) => t > start && t < finish))]
      .sort((a, b) => a - b);
    breakEnds.push(finish);
    const interiorCuts = [...new Set(speed.cuts.filter((t) => t > start && t < finish))]
      .sort((a, b) => a - b);
    const rows: auditContactSamples.IRow[] = [];
    let index = 0;
    let cutIndex = 0;
    for (const end of breakEnds) {
      let previous = start;
      let before = 0;
      let distance = 0;
      let peakSpeed = 0;
      let worstSecond = start;
      let reason: string | undefined;
      while (index < seconds.length && seconds[index]! <= start) ++index;
      while (cutIndex < interiorCuts.length && interiorCuts[cutIndex]! <= start) ++cutIndex;
      const openRead = speed.read(start, "right");
      // Guard overflowed material speed before integrating.
      if (openRead.type !== "open" && openRead.first >= 0 && openRead.first < Infinity) {
        before = openRead.first;
        if (before > peakSpeed) {
          peakSpeed = before;
          worstSecond = start;
        }
        for (;;) {
          const nextGrid = index < seconds.length && seconds[index]! < end ? seconds[index]! : end;
          const nextCut = cutIndex < interiorCuts.length && interiorCuts[cutIndex]! < end
            ? interiorCuts[cutIndex]!
            : end;
          if (nextCut < end && nextCut <= nextGrid) {
            ++cutIndex;
            if (nextCut === nextGrid) ++index;
            const leftRead = speed.read(nextCut, "left");
            if (leftRead.type === "open" || !(leftRead.first >= 0 && leftRead.first < Infinity)) {
              reason = leftRead.type === "open" ? leftRead.missing : "Missing material speed.";
              break;
            }
            distance += (nextCut - previous) * (before + leftRead.first) / 2;
            if (leftRead.first > peakSpeed) {
              peakSpeed = leftRead.first;
              worstSecond = nextCut;
            }
            const rightRead = speed.read(nextCut, "right");
            if (rightRead.type === "open" || !(rightRead.first >= 0 && rightRead.first < Infinity)) {
              reason = rightRead.type === "open" ? rightRead.missing : "Missing material speed.";
              break;
            }
            if (rightRead.first > peakSpeed) {
              peakSpeed = rightRead.first;
              worstSecond = nextCut;
            }
            previous = nextCut;
            before = rightRead.first;
            continue;
          }
          if (nextGrid < end) {
            ++index;
            const value = speed.read(nextGrid, "right");
            if (value.type === "open" || !(value.first >= 0 && value.first < Infinity)) {
              reason = value.type === "open" ? value.missing : "Missing material speed.";
              break;
            }
            distance += (nextGrid - previous) * (before + value.first) / 2;
            if (value.first > peakSpeed) {
              peakSpeed = value.first;
              worstSecond = nextGrid;
            }
            previous = nextGrid;
            before = value.first;
            continue;
          }
          const closeRead = speed.read(end, "left");
          if (closeRead.type === "open" || !(closeRead.first >= 0 && closeRead.first < Infinity)) {
            reason = closeRead.type === "open" ? closeRead.missing : "Missing material speed.";
            break;
          }
          distance += (end - previous) * (before + closeRead.first) / 2;
          if (closeRead.first > peakSpeed) {
            peakSpeed = closeRead.first;
            worstSecond = end;
          }
          break;
        }
      } else {
        reason = openRead.type === "open" ? openRead.missing : "Missing material speed.";
      }
      rows.push(reason === undefined
        ? { start, end, distance, peakSpeed, worstSecond }
        : { start, end, reason });
      start = end;
    }
    return rows;
  }
  return invalid("No active contact in the requested interval.");
}

/** Whether any body or active carrier feeding the contact frames was left unread on [start, end]. */
function hasUnreadContact(
  context: IMeasureContext,
  statement: number,
  a: NonNullable<ReturnType<typeof anchorFrame>>,
  b: NonNullable<ReturnType<typeof anchorFrame>>,
  start: number,
  end: number,
): boolean {
  const unread: readonly IAutoMovieStagedMotion.IUnread[] | undefined = context.motion.unread;
  if (!unread || unread.length === 0) return false;
  const bodies: Set<number> = new Set();
  const linkByBody: Map<number, Set<number>> = new Map();
  const addFrame = (body: number, link: number): void => {
    if (body < 0) return;
    bodies.add(body);
    let links = linkByBody.get(body);
    if (!links) linkByBody.set(body, (links = new Set()));
    links.add(link);
  };
  addFrame(a.body, a.link);
  addFrame(b.body, b.link);
  for (const body of context.staging.statements[statement]?.bodies ?? [])
    if (body >= 0) bodies.add(body);
  // Transitively include any carrier body holding one of these bodies during [start, end].
  const queue: number[] = [...bodies];
  for (let head: number = 0; head < queue.length; ++head) {
    const bodyIndex: number = queue[head]!;
    for (const piece of context.pieces) {
      if (
        piece.body !== bodyIndex ||
        piece.holder < 0 ||
        !(piece.interval.start < end && piece.interval.end > start)
      )
        continue;
      const carrierStmt = context.staging.statements[piece.holder];
      if (!carrierStmt) continue;
      for (const carrierBody of carrierStmt.bodies) {
        if (carrierBody >= 0 && !bodies.has(carrierBody)) {
          bodies.add(carrierBody);
          queue.push(carrierBody);
        }
      }
    }
  }
  for (const gap of unread) {
    if (!bodies.has(gap.body)) continue;
    if (!(gap.interval.start < end && gap.interval.end > start)) continue;
    if (gap.root) return true;
    if (gap.coordinates.length === 0) continue;
    const targetLinks = linkByBody.get(gap.body);
    const stagedBody = context.motion.bodies[gap.body];
    if (!targetLinks || !stagedBody) return true;
    const ancestors = ancestorLinks(stagedBody, targetLinks);
    for (let i = 0; i < gap.coordinates.length; ++i) {
      const coord = stagedBody.rig.coordinates[gap.coordinates[i]!];
      if (!coord || ancestors.has(coord.link)) return true;
    }
  }
  return false;
}

function ancestorLinks(
  body: IAutoMovieStagedBody,
  links: ReadonlySet<number>,
): ReadonlySet<number> {
  const seen: Set<number> = new Set();
  for (const startLink of links) {
    let cur: number = startLink;
    while (cur >= 0 && !seen.has(cur)) {
      seen.add(cur);
      cur = body.rig.links[cur]?.parent ?? -1;
    }
  }
  return seen;
}

export namespace auditContactSamples {
  /** An authored relation and the frames and handovers to inspect. */
  export interface IProps {
    readonly context: IMeasureContext;
    readonly statement: number;
    readonly seconds: readonly number[];
    readonly breaks: readonly number[];
  }

  /** Sampled distance in metres and maximum material speed in metres per second. */
  export interface IRow {
    readonly start: number;
    readonly end: number;
    readonly distance?: number;
    readonly peakSpeed?: number;
    readonly worstSecond?: number;
    readonly reason?: string;
  }
}
