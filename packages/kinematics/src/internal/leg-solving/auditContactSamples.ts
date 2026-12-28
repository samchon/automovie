import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { findRelation } from "../motion-measuring/findRelation";
import { sourceSlip } from "../motion-measuring/sourceSlip";

/**
 * Integrate sampled relative material speed while a declared relation holds.
 * A round contact reads the instantaneous velocities at the touch through
 * sourceSlip. Following a fixed point on the rim over an entire frame instead
 * would count travel of the patch itself. The trapezoids estimate distance
 * only at the requested resolution and give no guarantee between samples.
 */
export function auditContactSamples(
  props: auditContactSamples.IProps,
): readonly auditContactSamples.IRow[] {
  const { context, statement, seconds, breaks } = props;
  const first = seconds[0] ?? 0;
  const last = seconds.at(-1) ?? first;
  const invalid = (reason: string) => [{ start: first, end: last, reason }];
  const validSeconds = seconds.length >= 2 &&
    seconds.every((t, i) => t > -Infinity && t < Infinity && (i === 0 || t > seconds[i - 1]!)) &&
    breaks.every((t) => t > -Infinity && t < Infinity);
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
    // Order one needs no integration tolerance. The report owns the grid.
    const speed = sourceSlip(context, statement, 1, "m/s", { start, end: finish }, 0, 0);
    const ends = [...new Set([...speed.cuts, ...breaks].filter((t) => t > start && t < finish))]
      .sort((a, b) => a - b);
    ends.push(finish);
    const rows: auditContactSamples.IRow[] = [];
    let index = 0;
    for (const end of ends) {
      let previous = start;
      let before = 0;
      let distance = 0;
      let peakSpeed = 0;
      let worstSecond = start;
      let reason: string | undefined;
      while (index < seconds.length && seconds[index]! <= start) ++index;
      let second = start;
      for (;;) {
        const value = speed.read(second, second === end ? "left" : "right");
        if (value.type !== "open" && value.first > -Infinity && value.first < Infinity) {
          const rate = value.first;
          distance += (second - previous) * (before + rate) / 2;
          if (rate > peakSpeed) {
            peakSpeed = rate;
            worstSecond = second;
          }
          if (second === end) break;
          previous = second;
          before = rate;
          second = index < seconds.length && seconds[index]! < end ? seconds[index++]! : end;
          continue;
        }
        reason = value.type === "open" ? value.missing : "Missing material speed.";
        break;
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
