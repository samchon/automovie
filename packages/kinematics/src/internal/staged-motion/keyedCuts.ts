import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import { spanOf } from "./spanOf";

/** Index only the channel and side differences that a keyed statement declares. */
export function keyedCuts(
  statements: readonly IAutoMovieResolvedStatement[],
  schedule: IAutoMovieResolvedSchedule,
): ReadonlyMap<number, ReadonlyMap<number, ReadonlyMap<number | string, ICut>>> {
  const cuts = new Map<number, Map<number, Map<number | string, ICut>>>();
  for (const resolved of statements) {
    const { statement, from, to, moments } = resolved;
    if ((statement.type !== "base" && statement.type !== "path") || statement.pace.type !== "keyed") continue;
    const span = spanOf(schedule, from, to, resolved.cuts);
    if (!span) continue;
    const add = (moment: number, body: number, field: number | string, value: boolean, rate: boolean): void => {
      const second = schedule.seconds[moment]!;
      if (second <= span.start || second > span.end || (!value && !rate)) return;
      const at = cuts.get(second) ?? new Map<number, Map<number | string, ICut>>();
      const own = at.get(body) ?? new Map<number | string, ICut>();
      const previous = own.get(field);
      own.set(field, { value: value || !!previous?.value, rate: rate || !!previous?.rate });
      at.set(body, own);
      cuts.set(second, at);
    };
    if (statement.type === "base") {
      let index = 0;
      for (const [i, key] of statement.keys.entries())
        for (const entry of key.values) {
          const use = resolved.coordinates[index++]!;
          if (!entry.incoming) continue;
          for (const coordinate of use.coordinates)
            add(moments[i + 2]!, use.body, coordinate,
              entry.value !== entry.incoming.value, entry.rate !== entry.incoming.rate);
        }
      continue;
    }
    const { course } = statement;
    if (course.type !== "points") continue;
    const target = rigidFrame(resolved.frames[0]!);
    if (!target || target.body < 0) continue;
    let index = 2;
    for (const point of course.points) {
      const moment = point.at ? moments[index++]! : to;
      if (point.incoming)
        add(moment, target.body, `place ${target.link}`, differs(point.place, point.incoming.place),
          differs(point.velocity, point.incoming.velocity));
    }
    if (course.attitude.type !== "keyed") continue;
    for (const key of course.attitude.keys) {
      const moment = moments[index++]!;
      if (!key.incoming) continue;
      const a = key.incoming.rotation;
      const b = key.rotation;
      const sign = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z < 0 ? -1 : 1;
      add(moment, target.body, `attitude ${target.link}`,
        a.w !== sign * b.w || a.x !== sign * b.x || a.y !== sign * b.y || a.z !== sign * b.z,
        differs(key.rate, key.incoming.rate));
    }
  }
  return cuts;
}

interface ICut {
  readonly value: boolean;
  readonly rate: boolean;
}

function differs(a: IAutoMovieVector3 | undefined, b: IAutoMovieVector3): boolean {
  return !a || a.x !== b.x || a.y !== b.y || a.z !== b.z;
}
