import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { listKeys } from "../joint-keeping/listKeys";
import { listStated } from "../joint-keeping/listStated";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { isRootAsked } from "../root-carrying/isRootAsked";
import { rootSections } from "../root-carrying/rootSections";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { pinSurface } from "../surface-touch/pinSurface";
import type { IRollingPlan } from "./IRollingPlan";
import { buildRollingIndex } from "./buildRollingIndex";
import { holdOf } from "./holdOf";

/**
 * Decide for each relation that rolls what leads and what follows, before anything moves.
 *
 * It follows from what is declared alone, so it cannot depend on its own answer:
 *
 * - The coordinates that turn or steer the round side follow its way where nothing states them.
 * - Where the turn is stated and nothing gives the root a place, the root follows the turn. If
 *   the round side's body has its place already, the body of the flat side follows, as a board
 *   on driven rollers does.
 * - Where a point of the root is led and nothing states how the root is turned, its round
 *   sides turn it about that point. This is a trailer behind its hitch, or a body on a way
 *   without an attitude.
 * - Where all is stated, both are played and the slip is judged.
 *
 * A round side that goes wherever its axis goes tells its body nothing, so it is laid behind
 * the others and heads as the body moves then.
 */
export function leadsOfRolling(timed: ITimed): IRollingPlan {
  const { staging, schedule: { seconds } } = timed;
  if (
    !staging.statements.some(({ statement }) => statement.type === "relation" && statement.meet === "surfaces")
  )
    return { layers: [], led: [], written: [] };
  const surfaced: ITimed["staging"] = timed.passes.prepareSurfaces(staging);
  const bodyLeads = new Map<number, ILeadGroup>();
  const led: IRollingPlan["led"][number][] = [];
  const local = staging.bodies.map((): IBodyInputs => ({
    borders: new Set(), stating: [], sections: [], roots: [], holds: [],
  }));
  for (const section of rootSections(timed, true)) {
    const own = local[section.body]!;
    own.sections.push(section);
    own.borders.add(section.interval.start).add(section.interval.end);
  }
  for (const row of statedIntervals(timed)) {
    for (const { body } of row.stated) {
      const own = local[body]!;
      if (own.stating.at(-1) === row) continue;
      own.stating.push(row);
      own.borders.add(row.interval.start).add(row.interval.end);
    }
  }
  const surfaces: { number: number; whole: IAutoMovieMotionInterval; touched: number[] }[] = [];
  for (const [number, { statement, frames }] of staging.statements.entries()) {
    for (const { body, root } of timed.reads.statements[number]!.may) {
      if (!root) continue;
      const list = local[body]!.roots;
      if (list.at(-1) !== number) list.push(number);
    }
    if (frames.length === 0) continue;
    const whole = statementInterval(staging, seconds, number);
    const touched: number[] = [];
    for (const [index, named] of frames.entries()) {
      const frame = statement.type === "relation" && statement.meet === "surfaces"
        ? pinSurface(staging, named)
        : named;
      if (frame.type !== "fixed" || frame.body < 0) continue;
      const own = local[frame.body]!;
      own.borders.add(whole.start).add(whole.end);
      if (index >= 2 || touched.includes(frame.body)) continue;
      touched.push(frame.body);
      if (statement.type === "relation" && statement.meet === "frames")
        own.holds.push(number);
    }
    if (statement.type === "relation" && statement.meet === "surfaces" && whole.start < whole.end)
      surfaces.push({ number, whole, touched });
  }

  for (const { number, whole, touched } of surfaces) {
    const cuts = new Set([whole.start, whole.end]);
    for (const body of touched)
      for (const second of local[body]!.borders)
        if (whole.start < second && second < whole.end) cuts.add(second);
    const borders = [...cuts].sort((a, b) => a - b);

    for (const [index, end] of borders.slice(1).entries()) {
      const interval: IAutoMovieMotionInterval = {
        start: borders[index]!,
        end,
      };
      // A rolling relation reads only the coordinates on its round side.
      const stated = touched.flatMap((body) => local[body]!.stating.flatMap(
        (one) => (overlapInTime(one.interval, interval) ? one.stated : []),
      ));
      const { value: rolling } = AutoMovieKinematicsSurfaceRolling.read({
        staging: surfaced,
        statement: number,
        stated,
      });
      // What rolls and cannot be calculated is told by whoever measures the relation.
      if (rolling === null || rolling.body < 0) continue;
      const { body, flat }: IRolling = rolling;
      const own: IFreedom = freedomOf(timed, local[body]!, body, interval, number);
      const other: IFreedom = flat < 0 || flat === body
        ? "none"
        : freedomOf(timed, local[flat]!, flat, interval, number);
      const shifts: boolean = rolling.driven && own === "all";
      const turns: boolean = (rolling.heads &&
        (shifts ||
        typeof own === "object")) ||
        (rolling.tumbles &&
        !isTurned(local[body]!.sections, body, interval));
      const add = (
        one: number,
        reads: number,
        behind: boolean,
        more: Omit<ILead, "statement" | "interval">,
      ): void => {
        const key = 2 * one + Number(behind);
        let group = bodyLeads.get(key);
        if (!group) {
          group = { body: one, behind, reads: new Set(), leads: [] };
          bodyLeads.set(key, group);
        }
        group.reads.add(reads);
        const { leads } = group;
        const previous = leads.at(-1);
        // Intervals of one statement are visited together in increasing order.
        if (previous?.statement === number && previous.interval.end === interval.start && isSame(previous, more))
          leads[leads.length - 1] = { ...previous, interval: { start: previous.interval.start, end } };
        else leads.push({ ...more, statement: number, interval });
      };
      if (rolling.coordinates.length > 0 || shifts || turns)
        add(body, flat, rolling.steers && !shifts, { coordinates: rolling.coordinates, shifts, turns: turns && !(rolling.steers && !shifts), pivot: typeof own === "object" ? own.pivot : null });
      if (rolling.driven && !shifts && other === "all")
        add(flat, body, false, { coordinates: new Int32Array(0), shifts: true, turns: rolling.heads, pivot: null });
      if (shifts) led.push({ body, interval });
      else if (rolling.driven && other === "all")
        led.push({ body: flat, interval });
    }
  }

  const layers: IRollingPlan.ILayer[] = [];
  const takenByBody = new Map<number, Set<number>>();
  for (const next of orderedGroups(bodyLeads)) {
    const { body, behind } = next;
    const taken = takenByBody.get(body);
    const leads = taken === undefined ? next.leads : next.leads.map((lead) => ({
      ...lead, coordinates: lead.coordinates.filter((coordinate) => !taken.has(coordinate)),
    }));
    if (!behind && bodyLeads.has(2 * body + 1))
      takenByBody.set(body, new Set(leads.flatMap(({ coordinates }) => Array.from(coordinates))));
    const { stating, sections } = local[body]!;
    layers.push({
      body,
      leads,
      taken: takenFrom(stating, sections, body, leads),
    });
  }
  const written: readonly IRollingPlan.IWritten[] = layers.flatMap((layer) => writtenBy(timed, layer));
  return {
    layers,
    led,
    written,
    ...(layers.length > 0 && written.length > 0 ? { index: buildRollingIndex(layers, written) } : {}),
  };
}
type ILead = AutoMovieKinematicsSurfaceRolling.ILead;

type IRolling = AutoMovieKinematicsSurfaceRolling.IRolling;

/** How free the root of a body is to follow what rolls under it. */
type IFreedom = "none" | "all" | { readonly pivot: IAutoMovieVector3 };

function isSame(
  one: Omit<ILead, "statement" | "interval">,
  other: Omit<ILead, "statement" | "interval">,
): boolean {
  const { pivot, coordinates } = other;
  return one.shifts === other.shifts && one.turns === other.turns && one.coordinates.length === coordinates.length
    && one.coordinates.every((coordinate, index) => coordinate === coordinates[index])
    && (one.pivot === pivot ||
      (one.pivot !== null &&
      pivot !== null &&
      one.pivot.x === pivot.x &&
      one.pivot.y === pivot.y &&
      one.pivot.z === pivot.z));
}

function sectionsIn(
  sections: readonly IRootSection[],
  body: number,
  interval: IAutoMovieMotionInterval,
): readonly IRootSection[] {
  return sections.filter(
    (one) => one.body === body && overlapInTime(one.interval, interval),
  );
}

/** Whether something states how a root is turned. */
function isTurned(
  sections: readonly IRootSection[],
  body: number,
  interval: IAutoMovieMotionInterval,
): boolean {
  return sectionsIn(sections, body, interval).some(
    ({ by }) => by !== "rest" && (typeof by !== "object" || by.attitude !== null),
  );
}

interface ILeadGroup {
  readonly body: number;
  readonly behind: boolean;
  readonly reads: Set<number>;
  readonly leads: ILead[];
}

/** Preserve the first ready body, breaking a cycle at the first remaining body. */
function orderedGroups(groups: ReadonlyMap<number, ILeadGroup>): readonly ILeadGroup[] {
  const keys = [...groups.keys()].sort((a, b) => a - b);
  const waiting = new Map<number, number[]>();
  const degrees = new Map<number, number>();
  for (const key of keys) {
    const { body, behind, reads } = groups.get(key)!;
    const wait = (on: number): void => {
      if (!groups.has(on)) return;
      const next = waiting.get(on);
      if (next) next.push(key);
      else waiting.set(on, [key]);
      degrees.set(key, (degrees.get(key) ?? 0) + 1);
    };
    if (behind) wait(2 * body);
    for (const on of reads) {
      if (on === body) continue;
      wait(2 * on);
      wait(2 * on + 1);
    }
  }
  if (!waiting.size) return keys.map((key) => groups.get(key)!);
  const ready = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<number>((a, b) => a < b);
  for (const key of keys) if (!degrees.has(key)) ready.push(key);
  const ordered: ILeadGroup[] = [];
  let first = 0;
  while (ordered.length < keys.length) {
    while (degrees.get(keys[first]!) === -1) ++first;
    const key = ready.size() ? ready.pop() : keys[first]!;
    degrees.set(key, -1);
    ordered.push(groups.get(key)!);
    for (const after of waiting.get(key) ?? []) {
      const degree = degrees.get(after)!;
      if (degree < 0) continue;
      degrees.set(after, degree - 1);
      if (degree === 1) ready.push(after);
    }
  }
  return ordered;
}

interface IBodyInputs {
  readonly borders: Set<number>;
  readonly stating: IStatedInterval[];
  readonly sections: IRootSection[];
  readonly roots: number[];
  readonly holds: number[];
}

function freedomOf(
  timed: ITimed,
  { sections, roots, holds }: IBodyInputs,
  body: number,
  interval: IAutoMovieMotionInterval,
  relation: number,
): IFreedom {
  const { staging, schedule } = timed;
  if (staging.bodies[body]!.fixed) return "none";
  for (const { by } of sectionsIn(sections, body, interval)) {
    if (by === "rest") continue;
    if (
      typeof by !== "object" ||
      by.attitude !== null ||
      by.way.frame.type !== "fixed"
    )
      return "none";
    return { pivot: by.way.frame.transform.position };
  }
  if (isRootAsked(timed, body, interval, relation, roots)) return "none";
  for (const number of holds) {
    const { frames } = staging.statements[number]!;
    if (
      number === relation ||
      !overlapInTime(statementInterval(staging, schedule.seconds, number), interval)
    )
      continue;
    const own: IAutoMovieResolvedFrame | undefined = frames.slice(0, 2).find(
      (frame) => frame.type === "fixed" && frame.body === body,
    );
    if (own?.type !== "fixed" || !isRigid(timed, body, own.link)) continue;
    const { x, z, turnY } = holdOf(staging, number);
    if (x?.type === "open" || z?.type === "open") continue;
    if (turnY?.type !== "open") return "none";
    const pivot: IAutoMovieVector3 | null = placeInRoot(timed, body, own);
    if (pivot !== null) return { pivot };
  }
  return "all";
}

/** Whether no joint lies between a link and the root. */
function isRigid({ staging }: ITimed, body: number, link: number): boolean {
  const { links } = staging.bodies[body]!.rig;
  for (let one: number = link; one > 0; one = links[one]!.parent)
    if (
    links[one]!.count >
    0
  )
    return false;
  return true;
}

/** Where a frame lies in the axes of the root to which it is rigid. */
function placeInRoot(
  { passes, staging }: ITimed,
  body: number,
  { link, transform }: Extract<IAutoMovieResolvedFrame, { readonly type: "fixed" }>,
): IAutoMovieVector3 | null {
  const root: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const { rig } = staging.bodies[body]!;
  const placed = placeFramesIn({
    passes,
    staging,
    relations: [],
    frames: [{ type: "fixed", body, link, site: -1, transform }],
    pose: {
      bodies: [
        {
          body,
          root,
          values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
          velocity: null,
          rates: null,
        },
      ],
    },
  });
  return placed.success ? placed.value[0]!.at.position : null;
}

interface IStatedInterval {
  readonly interval: IAutoMovieMotionInterval;
  readonly stated: ReturnType<typeof listStated>;
  readonly rate: boolean;
}

/** Use the same times to choose the driver and to end the wheel's free movement. */
function statedIntervals(
  { staging, schedule: { seconds }, opened }: ITimed,
): readonly IStatedInterval[] {
  return staging.statements.flatMap((resolved, number): IStatedInterval[] => {
    const { statement } = resolved;
    const interval = statementInterval(staging, seconds, number);
    if (statement.type === "keys") {
      const rows = new Map<string, IStatedInterval>();
      for (const { moment, use: { body, coordinates } } of listKeys(resolved)) {
        const second = seconds[moment]!;
        if (second === Infinity) continue;
        const name = statement.pace.type === "keyed" ? coordinates.join() : coordinates.join() + ":" + second;
        const previous = rows.get(name);
        rows.set(name, {
          stated: previous?.stated ?? Array.from(coordinates, (coordinate) => ({ body, coordinate })),
          interval: {
            start: Math.min(previous?.interval.start ?? second, second),
            end: Math.max(previous?.interval.end ?? second, second),
          },
          rate: false,
        });
      }
      return [...rows.values()];
    }
    const stated = listStated(resolved);
    if (!stated.length) return [];
    if (statement.type === "lock" && statement.while !== undefined)
      return (opened.get(number) ?? []).flatMap((time) => {
        const start = Math.max(interval.start, time.start);
        const end = Math.min(interval.end, time.end);
        return start < end ? [{ interval: { start, end }, stated, rate: false }] : [];
      });
    return [{ interval, stated, rate: statement.type === "path" }];
  });
}

/** Where statements begin that take over what rolling has moved. */
function takenFrom(
  stating: readonly IStatedInterval[],
  sections: readonly IRootSection[],
  body: number,
  leads: readonly ILead[],
): IRollingPlan.ILayer["taken"] {
  const begin = (moves: (lead: ILead) => boolean): number => Math.min(
    Infinity,
    ...leads.filter(moves).map(({ interval }) => interval.start),
  );
  const root: number = begin(({ shifts, turns }) => shifts || turns);
  return [
    ...stating.flatMap(({ interval: { start: second }, stated, rate }) =>
      stated.flatMap(({ body: one, coordinate }) => {
        if (
          one !== body || second <= begin(({ coordinates }) => coordinates.includes(coordinate))
        )
          return [];
        // A rate states a change and no value.
        return [rate ? { coordinate, second, goesOn: true as const } : { coordinate, second }];
      })),
    ...sections.flatMap(({ body: one, by, interval: { start } }) =>
      one === body && start > root && by !== "rest" && (typeof by !== "object" || by.attitude !== null) ? [{ coordinate: -1, second: start }] : []),
  ];
}

function writtenBy(
  { staging, schedule: { seconds } }: ITimed,
  { body, leads, taken }: IRollingPlan.ILayer,
): readonly IRollingPlan.IWritten[] {
  const end: number = seconds[staging.bodies[body]!.to]!;
  const written: IRollingPlan.IWritten[] = [];
  for (const { coordinates, interval } of leads)
    for (const coordinate of coordinates) {
      const until: number = Math.min(
        end,
        ...taken.filter((one) => one.coordinate === coordinate && one.second >= interval.end).map((
          { second },
        ) => second),
      );
      const before: number = written.findIndex(
        (one) => one.coordinate === coordinate && one.interval.start <= until && interval.start <= one.interval.end,
      );
      if (before < 0)
        written.push({ body, coordinate, interval: { start: interval.start, end: until } });
      else {
        const { start, end: last } = written[before]!.interval;
        written[before] =
          { body, coordinate, interval: { start: Math.min(start, interval.start), end: Math.max(last, until) } };
      }
    }
  return written;
}
