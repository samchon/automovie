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
  const start = Math.max(first, relation.interval.start);
  const finish = Math.min(last, relation.interval.end);
  if (finish > start) {
    const unreadReason = "Contact motion is unavailable for part of this interval.";
    const unreadGaps = unreadContactIntervals(context, statement, a, b, start, finish);
    if (unreadGaps.length === 1 && unreadGaps[0]!.start <= start && unreadGaps[0]!.end >= finish)
      return [{ start, end: finish, reason: unreadReason }];
    // Order one needs no integration tolerance. The report owns the grid.
    const speed = sourceSlip(context, statement, 1, "m/s", { start, end: finish }, 0, 0);
    const cleanBreaks = [...new Set(breaks.filter((t) => t > start && t < finish))]
      .sort((a, b) => a - b);
    const interiorCuts = [...new Set(speed.cuts.filter((t) => t > start && t < finish))]
      .sort((a, b) => a - b);
    const rows: auditContactSamples.IRow[] = [];
    let index = 0;
    let cutIndex = 0;
    const auditSpan = (spanStart: number, spanEnd: number): void => {
      const breakEnds = cleanBreaks.filter((t) => t > spanStart && t < spanEnd);
      breakEnds.push(spanEnd);
      let cursor = spanStart;
      for (const end of breakEnds) {
        let previous = cursor;
        let before = 0;
        let distance = 0;
        let peakSpeed = 0;
        let worstSecond = cursor;
        let reason: string | undefined;
        while (index < seconds.length && seconds[index]! <= cursor) ++index;
        while (cutIndex < interiorCuts.length && interiorCuts[cutIndex]! <= cursor) ++cutIndex;
        const openRead = speed.read(cursor, "right");
        // Guard overflowed material speed before integrating.
        if (openRead.type !== "open" && openRead.first >= 0 && openRead.first < Infinity) {
          before = openRead.first;
          if (before > peakSpeed) {
            peakSpeed = before;
            worstSecond = cursor;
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
          ? { start: cursor, end, distance, peakSpeed, worstSecond }
          : { start: cursor, end, reason });
        cursor = end;
      }
    };
    let cursor = start;
    for (const gap of unreadGaps) {
      if (gap.start > cursor) auditSpan(cursor, gap.start);
      rows.push({ start: gap.start, end: gap.end, reason: unreadReason });
      cursor = gap.end;
    }
    if (cursor < finish) auditSpan(cursor, finish);
    return rows;
  }
  return invalid("No active contact in the requested interval.");
}

/** Merged intervals within [start, end] where any body or active carrier feeding the contact is unread. */
function unreadContactIntervals(
  context: IMeasureContext,
  statement: number,
  a: NonNullable<ReturnType<typeof anchorFrame>>,
  b: NonNullable<ReturnType<typeof anchorFrame>>,
  start: number,
  end: number,
): readonly { readonly start: number; readonly end: number }[] {
  const unread: readonly IAutoMovieStagedMotion.IUnread[] | undefined = context.motion.unread;
  if (!unread || unread.length === 0) return [];
  const directBodies: Set<number> = new Set();
  const linkByBody: Map<number, Set<number>> = new Map();
  const addFrame = (body: number, link: number): void => {
    if (body < 0) return;
    directBodies.add(body);
    let links = linkByBody.get(body);
    if (!links) linkByBody.set(body, (links = new Set()));
    links.add(link);
  };
  addFrame(a.body, a.link);
  addFrame(b.body, b.link);
  for (const body of context.staging.statements[statement]?.bodies ?? [])
    if (body >= 0) directBodies.add(body);
  // Track each body's active dependency windows inside [start, end] (full span for direct bodies,
  // intersection of holding piece intervals for transitive carriers).
  const activeSpans: Map<number, { start: number; end: number }[]> = new Map();
  const queue: { readonly body: number; readonly start: number; readonly end: number }[] = [];
  const addSpan = (body: number, spanStart: number, spanEnd: number): void => {
    if (!(spanEnd > spanStart)) return;
    let list = activeSpans.get(body);
    if (!list) {
      list = [];
      activeSpans.set(body, list);
    }
    if (list.some((one) => one.start <= spanStart && one.end >= spanEnd)) return;
    list.push({ start: spanStart, end: spanEnd });
    queue.push({ body, start: spanStart, end: spanEnd });
  };
  for (const body of directBodies) addSpan(body, start, end);
  for (let head: number = 0; head < queue.length; ++head) {
    const item = queue[head]!;
    for (const piece of context.pieces) {
      if (piece.body !== item.body || piece.holder < 0) continue;
      const overlapStart = Math.max(item.start, piece.interval.start);
      const overlapEnd = Math.min(item.end, piece.interval.end);
      if (!(overlapEnd > overlapStart)) continue;
      const carrierStmt = context.staging.statements[piece.holder];
      if (!carrierStmt) continue;
      for (const carrierBody of carrierStmt.bodies) {
        if (carrierBody >= 0) addSpan(carrierBody, overlapStart, overlapEnd);
      }
    }
  }
  const raw: { readonly start: number; readonly end: number }[] = [];
  for (const gap of unread) {
    const spans = activeSpans.get(gap.body);
    if (!spans) continue;
    let affects = gap.root;
    if (!affects && gap.coordinates.length > 0) {
      const targetLinks = linkByBody.get(gap.body);
      const stagedBody = context.motion.bodies[gap.body];
      if (!targetLinks || !stagedBody) {
        affects = true;
      } else {
        const ancestors = ancestorLinks(stagedBody, targetLinks);
        for (let i = 0; i < gap.coordinates.length; ++i) {
          const coord = stagedBody.rig.coordinates[gap.coordinates[i]!];
          if (!coord || ancestors.has(coord.link)) {
            affects = true;
            break;
          }
        }
      }
    }
    if (!affects) continue;
    for (const span of spans) {
      const gapStart = Math.max(span.start, gap.interval.start);
      const gapEnd = Math.min(span.end, gap.interval.end);
      if (gapEnd > gapStart) raw.push({ start: gapStart, end: gapEnd });
    }
  }
  if (raw.length <= 1) return raw;
  raw.sort((one, other) => one.start - other.start || one.end - other.end);
  const merged: { start: number; end: number }[] = [{ ...raw[0]! }];
  for (let i = 1; i < raw.length; ++i) {
    const current = raw[i]!;
    const last = merged[merged.length - 1]!;
    if (current.start <= last.end) last.end = Math.max(last.end, current.end);
    else merged.push({ ...current });
  }
  return merged;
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
