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
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const bodyLeads: { readonly body: number; readonly reads: number; readonly behind: boolean; readonly lead: ILead }[] = [];
  const led: IRollingPlan["led"][number][] = [];
  const stating = statedIntervals(timed);

  for (const [number, { statement, frames }] of staging.statements.entries()) {
    const whole: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (
      statement.type !== "relation" ||
      statement.meet !== "surfaces" ||
      !(whole.start <
      whole.end)
    )
      continue;
    const touched: readonly number[] = frames.slice(0, 2).flatMap(
      (frame) => (frame.type === "fixed" && frame.body >= 0 ? [frame.body] : []),
    );
    const borders: readonly number[] = [...new Set([
      whole.start, whole.end,
      ...stating.flatMap(({ stated, interval }) => (stated.some(({ body }) => touched.includes(body)) ? [interval.start, interval.end] : [])),
      ...staging.statements.flatMap(({ frames: named }, other) =>
        named.some((frame) => frame.type === "fixed" && touched.includes(frame.body)) ? Object.values(statementInterval(staging, seconds, other)) : []),
      ...sections.flatMap(({ body, interval }) => (touched.includes(body) ? [interval.start, interval.end] : [])),
    ])].filter((second) => whole.start <= second && second <= whole.end).sort((
      a,
      b,
    ) => a - b);

    for (const [index, end] of borders.slice(1).entries()) {
      const interval: IAutoMovieMotionInterval = {
        start: borders[index]!,
        end,
      };
      const stated = stating.flatMap(
        (one) => (overlapInTime(one.interval, interval) ? one.stated : []),
      );
      const { value: rolling } = AutoMovieKinematicsSurfaceRolling.read({
        staging: surfaced,
        statement: number,
        stated,
      });
      // What rolls and cannot be calculated is told by whoever measures the relation.
      if (rolling === null || rolling.body < 0) continue;
      const { body, flat }: IRolling = rolling;
      const own: IFreedom = freedomOf(timed, sections, body, interval, number);
      const other: IFreedom = flat < 0 || flat === body
        ? "none"
        : freedomOf(timed, sections, flat, interval, number);
      const shifts: boolean = rolling.driven && own === "all";
      const turns: boolean = (rolling.heads &&
        (shifts ||
        typeof own === "object")) ||
        (rolling.tumbles &&
        !isTurned(sections, body, interval));
      const add = (
        one: number,
        reads: number,
        behind: boolean,
        more: Omit<ILead, "statement" | "interval">,
      ): void => {
        const before: number = bodyLeads.findIndex((
          { body: same, behind: there, lead },
        ) =>
          same === one && there === behind && lead.statement === number && lead.interval.end === interval.start && isSame(lead, more));
        const lead: ILead = {
          ...more,
          statement: number,
          interval: before < 0
            ? interval
            : { start: bodyLeads[before]!.lead.interval.start, end },
        };
        if (before < 0) bodyLeads.push({ body: one, reads, behind, lead });
        else bodyLeads[before] = { body: one, reads, behind, lead };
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
  const names: { readonly body: number; readonly behind: boolean; readonly reads: ReadonlySet<number> }[] = [];
  for (const body of staging.bodies.keys())
    for (const behind of [false, true]) {
      const leads = bodyLeads.filter(
        (one) => one.body === body && one.behind === behind,
      );
      if (leads.length > 0)
        names.push({ body, behind, reads: new Set(leads.map((
        { reads },
      ) => reads)) });
    }
  // A body is laid behind those that it touches. Where two wait for each other, the first one goes.
  for (let rest = names; rest.length > 0; ) {
    const free: number = rest.findIndex(
      ({ body, behind, reads }) => !rest.some((one) => (one.body !== body && reads.has(one.body)) || (behind && one.body === body && !one.behind)),
    );
    const next = rest[Math.max(0, free)]!;
    rest = rest.filter((one) => one !== next);
    const { body, behind } = next;
    const taken: ReadonlySet<number> = new Set(
      layers.filter((one) => one.body === body).flatMap(({ leads }) =>
        leads.flatMap(({ coordinates }) => Array.from(coordinates)),
      ),
    );
    const leads: readonly ILead[] = bodyLeads.filter((one) => one.body === body && one.behind === behind)
      .map(({ lead }) => ({ ...lead, coordinates: lead.coordinates.filter((
        coordinate,
      ) => !taken.has(coordinate)) }));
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

function freedomOf(
  timed: ITimed,
  sections: readonly IRootSection[],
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
  if (isRootAsked(timed, body, interval, relation)) return "none";
  for (const [number, { statement, frames }] of staging.statements.entries()) {
    if (
      number === relation ||
      statement.type !== "relation" ||
      statement.meet !== "frames" ||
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
