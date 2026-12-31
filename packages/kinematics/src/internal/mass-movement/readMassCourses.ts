import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IContactMotion } from "./IContactMotion";
import type { IMassConnection } from "./IMassConnection";
import type { IMassCourse } from "./IMassCourse";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { findSlide } from "./findSlide";
import { prepareContactMotions } from "./prepareContactMotions";
import { prepareMassBearers } from "./prepareMassBearers";
import { prepareMassConnections } from "./prepareMassConnections";
import { sortSeconds } from "./sortSeconds";
import { tellMass } from "./tellMass";

/**
 * Turn each group so that y points against the weight, and tell what decides its movement when.
 *
 * A phase is cut where a hold or a slide begins or ends, and where another group of the call that
 * is held gets or loses its contacts.
 *
 * What is asked against itself is read as near as it can be, and told: a phase without a length is
 * left out, and what joins and pushes in it does so in the next one. A wish outside the phases is
 * asked at their nearest second. A contact without a friction does not slip.
 *
 * @param moves Whether each group moves. One that does not gives `null`.
 */
export function readMassCourses(
  groups: readonly AutoMovieKinematicsMassMovement.IGroup[],
  holds: readonly AutoMovieKinematicsMassMovement.IHold[],
  moves: readonly boolean[],
  { frame: { enter } }: Pick<IMassWorld, "frame"> & Partial<Pick<IMassWorld, "near">>,
  findings: StagedFinding[],
  connections: readonly IMassConnection[] = prepareMassConnections(groups, holds),
): readonly (IConnectedCourse | null)[] {
  const holdersDuring = (group: number, begin: number, finish: number): readonly number[] => {
    // Every hold boundary is a cut, so positive overlap identifies
    // the owner even when the span contains no representable midpoint.
    return connections[group]!.holds.flatMap(({ a, b, interval: { start, end } }) =>
      start < finish && begin < end
        ? [a === group ? b : a]
        : [],
    );
  };
  const reported = new Set<IContactMotion>();
  const prepareContact = prepareContactMotions((motion, second, side) => {
    if (reported.has(motion)) return;
    reported.add(motion);
    findings.push(tellMass("undecided", second, "A resolved contact frame and velocity",
      `The contact frame for body ${motion.body} could not be read at ${second} s on the ${side}. Its contribution to the movement is unresolved.`,
      "Supply the frame and its movement on this side of the boundary."));
  });
  const courses = groups.map((group, number): IMassCourse | null => {
    if (!moves[number]) return null;
    const start = {
      place: enter(group.start.centre),
      rate: enter(group.start.velocity),
    };
    const lasting = group.phases.filter(
      ({ interval }) => interval.end > interval.start,
    );
    const from: number = lasting[0]!.interval.start;
    const to: number = lasting[lasting.length - 1]!.interval.end;
    type Along = AutoMovieKinematicsMassMovement.IAlong;
    const wants: IMassCourse["wants"] = group.wishes.map(({
      second: asked, along, rank, weight, statement, transferLimits,
    }: AutoMovieKinematicsMassMovement.IWish): IMassCourse["wants"][number] => {
      const second: number = Math.min(Math.max(asked, from), to);
      if (second !== asked)
        findings.push(tellMass("range", asked, "A second inside the phases", `Statement ${statement} wants a place at ${asked} s, outside the phases. It is asked at ${second} s.`, "Ask for the phases that contain the second."));
      return {
        second,
        rank: rank ?? Infinity,
        weight,
        ...(transferLimits && {
          transferLimits: transferLimits.map(({ direction, least, most }) => ({
            direction: enter(direction), least, most,
          })),
        }),
        along: along.map((one: Along): Along => ({
          ...one,
          direction: enter(one.direction),
        })),
      };
    });

    const wantSeconds: Float64Array = Float64Array.from(
      wants,
      ({ second }) => second,
    ).sort();
    let wantCursor: number = 0;
    const { borders } = connections[number]!;
    let cursor = 0;
    const stretches: IMassStretch[] = [];
    let carried: Pick<IMassStretch, "joins" | "pushes"> = { joins: [], pushes: [] };
    for (const [index, phase] of group.phases.entries()) {
      const joins = [...carried.joins, ...(phase.joins ?? [])];
      const pushes = [...carried.pushes, ...(phase.pushes ?? [])];
      const { interval, contacts } = phase;
      for (const { at: { relation, normal, friction } } of contacts)
        if (normal && friction === null)
          findings.push(tellMass("missing", relation, "A coefficient of friction", `Relation ${relation} states no friction in phase ${phase.phase}. It counts as one that never slips.`, "State the friction of the relation, or the materials of both sites.", index));
      if (interval.end <= interval.start) {
        carried = { joins, pushes };
        findings.push(tellMass("range", [interval.start, interval.end], "An end behind the begin", `The phase ${phase.phase} has no length, so it is left out.`, "Give it a length.", index));
        continue;
      }
      carried = { joins: [], pushes: [] };
      const source: AutoMovieKinematicsMassMovement.IPhase = {
        ...phase,
        contacts: contacts.map((contact) => prepareContact(contact.at.normal && contact.at.friction === null
          ? { ...contact, at: { ...contact.at, friction: Infinity } }
          : contact)),
      };
      while (cursor < borders.length && borders[cursor]! <= interval.start) ++cursor;
      const first = cursor;
      while (cursor < borders.length && borders[cursor]! < interval.end) ++cursor;
      const inner: readonly number[] = [
        ...borders.slice(first, cursor),
        ...contacts.flatMap(({ slides = [] }) => slides.flatMap(
          ({ interval: one }) => [one.start, one.end],
        )),
      ].filter((second) => second > interval.start && second < interval.end);
      const cuts: readonly number[] = [
        interval.start,
        ...sortSeconds(inner, 0),
        interval.end,
      ];
      for (const [part, begin] of cuts.slice(0, -1).entries()) {
        const end: number = cuts[part + 1]!;
        const holders: readonly number[] = holdersDuring(number, begin, end);
        while (wantCursor < wantSeconds.length && wantSeconds[wantCursor]! < begin)
          ++wantCursor;
        const wanted: boolean = (group.end !== null && end === to) ||
          (wantCursor < wantSeconds.length && wantSeconds[wantCursor]! <= end);
        stretches.push({
          source,
          begin,
          end,
          joins: part ? [] : joins,
          pushes: part ? [] : pushes,
          holders,
          law: contacts.length
            ? findLaw(contacts, begin, end, holders.length > 0 || wanted, start.place)
            : "free",
        });
      }
    }
    return {
      stretches,
      start,
      end: group.end && {
        place: enter(group.end.centre),
        rate: enter(group.end.velocity),
      },
      wants,
      base: group.base ?? null,
    };
  });

  if (!holds.length) return courses;
  // The graph reads the original, undirected holds. A contactless group is
  // carried exactly when a shorter path to a support starts at a neighbour.
  const connected: (IConnectedCourse | null)[] = courses.slice();
  for (const [group, { members }] of connections.entries()) {
    if (members.length < 2 || group !== members[0]) continue;
    const graph = prepareMassBearers(courses, members);
    for (const one of members) {
      const course = courses[one]!;
      const stretches = course.stretches.map((stretch): IMassStretch => {
        if (stretch.source.contacts.length || !stretch.holders.length) return stretch;
        const holders = graph(stretch.begin).bearers[one]!;
        return { ...stretch, holders, law: holders.length ? "borne" : "free" };
      });
      connected[one] = { ...course, stretches, graph };
    }
  }
  return connected;

  /** Tell what decides the movement over some contacts. */
  function findLaw(
    contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
    begin: number,
    end: number,
    led: boolean,
    start: IAutoMovieVector3,
  ): IMassStretch["law"] {
    if (contacts.every(({ slides }) => findSlide(slides ?? [], { begin, end })))
      return "slides";
    if (contacts.every(({ passes }) => passes && (passes.least || passes.most)))
      return "rolls";
    const hangs: boolean = contacts.every(
      ({ at: { normal, corners } }) => !normal && corners.every((corner) => enter(corner).y > start.y),
    );
    return hangs && !led ? "swings" : "borne";
  }
}

interface IConnectedCourse extends IMassCourse {
  readonly graph?: ReturnType<typeof prepareMassBearers>;
}
