import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMassCourse } from "./IMassCourse";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { findSlide } from "./findSlide";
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
  { frame: { enter }, near }: Pick<IMassWorld, "frame" | "near">,
  findings: StagedFinding[],
): readonly (IMassCourse | null)[] {
  const borders: readonly number[] = holds.length
    ? [
        ...holds.flatMap(({ interval: { start, end } }) => [start, end]),
        ...groups.flatMap(({ phases }) =>
          phases.flatMap(({ interval: { start, end } }) => [start, end]),
        ),
      ]
    : [];
  const holdersAt = (group: number, second: number): readonly number[] =>
    holds.flatMap(({ a, b, interval: { start, end } }) =>
      start <= second && second <= end && (a === group || b === group)
        ? [a === group ? b : a]
        : [],
    );
  /** Whether a group or one that is held together with it has a contact. */
  const isBorne = (group: number, second: number): boolean => {
    const joined: Set<number> = new Set([group]);
    for (const one of joined) {
      if (
        groups[one]!.phases.some(({ contacts, interval: { start, end } }) => contacts.length && start < second && second < end)
      ) return true;
      holdersAt(one, second).forEach((other) => joined.add(other));
    }
    return false;
  };

  return groups.map((group, number): IMassCourse | null => {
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
      second: asked, along, rank, weight, statement,
    }: AutoMovieKinematicsMassMovement.IWish): IMassCourse["wants"][number] => {
      const second: number = Math.min(Math.max(asked, from), to);
      if (second !== asked)
        findings.push(tellMass("range", asked, "A second inside the phases", `Statement ${statement} wants a place at ${asked} s, outside the phases. It is asked at ${second} s.`, "Ask for the phases that contain the second."));
      return {
        second,
        rank: rank ?? Infinity,
        weight,
        along: along.map((one: Along): Along => ({
          ...one,
          direction: enter(one.direction),
        })),
      };
    });

    const stretches: IMassStretch[] = [];
    let carried: Pick<IMassStretch, "joins" | "pushes"> = { joins: [], pushes: [] };
    for (const [index, phase] of group.phases.entries()) {
      const joins = [...carried.joins, ...(phase.joins ?? [])];
      const pushes = [...carried.pushes, ...(phase.pushes ?? [])];
      const { interval, contacts } = phase;
      for (const { at: { relation, normal, friction } } of contacts)
        if (normal && friction === null)
          findings.push(tellMass("missing", relation, "A coefficient of friction", `Relation ${relation} states no friction in phase ${phase.phase}. It counts as one that never slips.`, "State the friction of the relation, or the materials of both sites.", index));
      if (!(interval.end > interval.start)) {
        carried = { joins, pushes };
        findings.push(tellMass("range", [interval.start, interval.end], "An end behind the begin", `The phase ${phase.phase} has no length, so it is left out.`, "Give it a length.", index));
        continue;
      }
      carried = { joins: [], pushes: [] };
      const source: AutoMovieKinematicsMassMovement.IPhase = {
        ...phase,
        contacts: contacts.map((contact) => (contact.at.normal && contact.at.friction === null
          ? { ...contact, at: { ...contact.at, friction: Infinity } }
          : contact)),
      };
      const inner: readonly number[] = [
        ...borders,
        ...contacts.flatMap(({ slides = [] }) => slides.flatMap(
          ({ interval: one }) => [one.start, one.end],
        )),
      ].filter((second) => second > interval.start + near && second < interval.end - near);
      const cuts: readonly number[] = [
        interval.start,
        ...sortSeconds(inner, near),
        interval.end,
      ];
      for (const [part, begin] of cuts.slice(0, -1).entries()) {
        const end: number = cuts[part + 1]!;
        const middle: number = (begin + end) / 2;
        const holders: readonly number[] = holdersAt(number, middle);
        const wanted: boolean = ((group.end !== null || group.repeats !== undefined) && end === to) || wants.some(
          ({ second }) => begin <= second && second <= end,
        );
        stretches.push({
          source,
          begin,
          end,
          joins: part ? [] : joins,
          pushes: part ? [] : pushes,
          holders,
          law: contacts.length
            ? findLaw(contacts, begin, end, holders.length > 0 || wanted, start.place)
            : isBorne(number, middle)
              ? "borne"
              : "free",
        });
      }
    }
    const turnBy = (degrees: number): ((vector: Vector) => Vector) => {
      const angle: number = AutoMovieGeometryMath.radians(degrees);
      const [c, s]: readonly [number, number] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
      return ({ x, y, z }) => ({ x: c * x + s * z, y, z: c * z - s * x });
    };
    const { repeats } = group;
    return {
      stretches,
      start,
      repeats: repeats
        ? { turn: turnBy(repeats.turn), back: turnBy(-repeats.turn), shift: enter(repeats.shift) }
        : null,
      end: !group.end || repeats ? null : {
        place: enter(group.end.centre),
        rate: enter(group.end.velocity),
      },
      wants,
      base: group.base ?? null,
    };
  });

  /** Tell what decides the movement over some contacts. */
  function findLaw(
    contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
    begin: number,
    end: number,
    led: boolean,
    start: Vector,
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
