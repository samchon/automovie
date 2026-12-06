import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { ContactImpactBodyFrames } from "./ContactImpactBodyFrames";
import type { IContactFound } from "./IContactFound";
import type { IContactImpactScan } from "./IContactImpactScan";
import type { IContactImpactScanState } from "./IContactImpactScanState";
import type { IContactImpactScanStep } from "./IContactImpactScanStep";
import type { IContactStriking } from "./IContactStriking";
import { earlierContactFound } from "./earlierContactFound";
import { prepareContactImpactScan } from "./prepareContactImpactScan";
import { prepareSampleContactWeapon } from "./prepareSampleContactWeapon";
import { stopContactImpactBody } from "./stopContactImpactBody";

/**
 * Prepare the mutual stops of several moving weapons against several bodies.
 *
 * Admission checks each weapon once in input order, then places the weapons
 * in the order they become live, ties by code-unit id, and indexes them by
 * id. Each round scans every moving weapon a grid step at a time against the
 * bodies as the stops so far leave them, stops only the earliest impact
 * (Mirtich 1996, ch. 3), and stops at the same second the still-moving weapon
 * the met body names as `carried`, which must be one of that body's own.
 *
 * A body's change under the stops (`IBody.stopped`) is prepared before the
 * first search and again only after a stop of one of its own weapons, so an
 * event prepares again only the bodies whose weapons it stops, as Box2D wakes
 * and rebuilds only the solver sets a contact touches (`b2WakeSolverSet` and
 * `b2TrySleepIsland`, `src/solver_set.c:35,181`, box2d 4f5245d, MIT).
 *
 * @param input The weapons, the bodies and the grid's step.
 * @returns The reader of the span's start and end: the stops, in time order.
 */
export function prepareResolveContactEvents(
  input: Omit<IAutoMovieResolveContactEvents.IInput, "start" | "end">,
): (start: number, end: number) => IAutoMovieResolveContactEvents.IEvent[] {
  if (input.step <= 0) throw new Error("A contact scan step is positive");
  const ids: Set<string> = new Set();
  for (const w of input.weapons) {
    if (ids.has(w.id)) throw new Error(`Repeated contact weapon ${w.id}`);
    ids.add(w.id);
    if (w.start !== undefined && w.end !== undefined && w.end < w.start)
      throw new Error(
        `Contact weapon ${w.id} has a live span that ends before it begins`,
      );
    if (
      w.tailRadius !== undefined &&
      (w.tail === undefined || w.tailRadius < 0)
    )
      throw new Error(
        `Contact weapon ${w.id} has a tail radius without a tail, or a negative one`,
      );
  }
  // In the order the weapons become live, so the earliest impact is found
  // early and bounds the scans after it; ties in time go to the lesser id.
  // Each group's place, in the order its first weapon is placed. The weapons
  // by id let a met body name the weapon it carries in one lookup.
  const groups: Map<string, number> = new Map();
  const byId: Map<string, IContactStriking> = new Map();
  const bodyPlaces: Map<string, number> = new Map(
    input.bodies.map(
      (body: IAutoMovieResolveContactEvents.IBody, place: number): [string, number] => [
        body.id,
        place,
      ],
    ),
  );
  const weapons: readonly IContactStriking[] = [...input.weapons]
    .sort(
      (
        a: IAutoMovieResolveContactEvents.IWeapon,
        b: IAutoMovieResolveContactEvents.IWeapon,
      ): number =>
        (a.start ?? -Infinity) - (b.start ?? -Infinity) ||
        compareCodeUnits(a.id, b.id),
    )
    .map(
      (
        weapon: IAutoMovieResolveContactEvents.IWeapon,
        place: number,
      ): IContactStriking => {
        const name: string | undefined = weapon.group;
        let group: number = -1;
        if (name !== undefined) {
          group = groups.get(name) ?? groups.size;
          groups.set(name, group);
        }
        const striking: IContactStriking = {
          weapon,
          place,
          group,
          start: weapon.start ?? -Infinity,
          sample:
            weapon.sample === undefined
              ? undefined
              : prepareSampleContactWeapon(weapon),
          scan: prepareContactImpactScan(weapon, input),
        };
        byId.set(weapon.id, striking);
        return striking;
      },
    );

  return (
    start: number,
    end: number,
  ): IAutoMovieResolveContactEvents.IEvent[] => {
    if (end <= start) throw new Error("A contact span ends after it begins");
    const events: IAutoMovieResolveContactEvents.IEvent[] = [];

    // The weapons that have met something, and the groups whose part has
    // stopped, by place: their remaining weapons meet nothing more, and they
    // are not added to the stops, which name only weapons that met.
    const met: boolean[] = [];
    const halted: boolean[] = [];

    // The bodies as the stops so far leave them: each prepared before the
    // first search, then again only once a stop of its own weapon is added.
    const bodies: IAutoMovieResolveContactEvents.IBody[] = input.bodies.map(
      (
        body: IAutoMovieResolveContactEvents.IBody,
      ): IAutoMovieResolveContactEvents.IBody =>
        stopContactImpactBody(body, []),
    );
    function resting({ place, group }: IContactStriking): boolean {
      return met[place] === true || halted[group] === true;
    }
    function stop(
      { weapon, place, group }: IContactStriking,
      against: string,
      time: number,
    ): void {
      events.push({ weapon: weapon.id, against, time: time });
      met[place] = true;
      if (group >= 0) halted[group] = true;
      const owner: number | undefined = bodyPlaces.get(weapon.owner);
      if (owner !== undefined)
        bodies[owner] = stopContactImpactBody(input.bodies[owner]!, events.slice());
    }
    for (;;) {
      let best: IContactFound | undefined;
      const after: number = events.at(-1)?.time ?? start;

      // The moving weapons' scans of this search, read together a grid step
      // at a time: every scan reads the same seconds, a contact found at a
      // step lies in the bracket that step closes, and a scan still clear
      // there can only meet something later. So the step at which the first
      // scan finds a contact ends the search for all, and no weapon is read
      // past the earliest contact. A weapon that becomes live after the
      // earliest contact found so far cannot be earlier, and is not read.
      const from: number = Math.max(start, after);
      const scans: IContactImpactScan[] = [];
      const scanned: IContactStriking[] = [];
      const states: IContactImpactScanState[] = [];
      for (const striking of weapons) {
        if (resting(striking)) continue;
        if (striking.start > (best?.time ?? end)) break;
        const scan: IContactImpactScan = striking.scan(
          bodies,
          events,
          from,
          best?.time ?? end,
        );
        const opened: IContactImpactScanStep = scan.start();
        scans.push(scan);
        scanned.push(striking);
        states.push(opened.state);
        best = earlierContactFound(best, striking, opened.hit);
      }
      while (best === undefined) {
        let step: number = Infinity;
        for (const state of states) step = Math.min(step, state.next);
        if (step === Infinity) break;

        // Each body is composed once at this grid second, by the first scan
        // that reads it there, and that frame serves every scan reading the
        // same second (#4774); the frames are dropped with the step.
        const second: number = from + step * input.step;
        const frames: (IAutoMovieResolveContactEvents.IBodyFrame | undefined)[] = [];
        const posed: ContactImpactBodyFrames = (
          place: number,
          t: number,
        ): IAutoMovieResolveContactEvents.IBodyFrame | undefined =>
          t === second
            ? (frames[place] ??= bodies[place]!.at?.(t, events))
            : undefined;
        for (let i: number = 0; i < scans.length; ++i) {
          const striking: IContactStriking = scanned[i]!;
          if (best !== undefined && striking.start > best.time) break;
          if (states[i]!.next !== step) continue;
          const read: IContactImpactScanStep = scans[i]!.advance(
            states[i]!,
            best?.time,
            posed,
          );
          states[i] = read.state;
          best = earlierContactFound(best, striking, read.hit);
        }
      }
      if (best === undefined) return events;

      // The contact is mutual: when the part met carries a weapon of its own
      // that is still moving, that weapon has met the striker in the same
      // touch and stops at the same second.
      const { weapon: striker, sample }: IContactStriking = best.striking;
      const body: IAutoMovieResolveContactEvents.IBody = bodies[best.against]!;
      const frame: IAutoMovieResolveContactEvents.IWeaponFrame | undefined =
        sample?.(best.time, events);
      const p: IAutoMovieVector3 =
        frame === undefined
          ? striker.position(best.time, events)
          : frame.position;
      const own: string | undefined = body.carried?.(
        p,
        frame === undefined
          ? (striker.tail?.(best.time, events) ?? p)
          : (frame.tail ?? p),
        best.time,
        events,
        striker.owner,
      );
      stop(best.striking, body.id, best.time);
      if (own === undefined) continue;
      const carried: IContactStriking | undefined = byId.get(own);
      if (carried === undefined || carried.weapon.owner !== body.id)
        throw new Error(`Body ${body.id} carries no contact weapon ${own}`);
      if (!resting(carried)) stop(carried, striker.owner, best.time);
    }
  };
}
