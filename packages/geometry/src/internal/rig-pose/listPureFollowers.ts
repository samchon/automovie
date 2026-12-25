import type {
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
} from "@automovie/interface";

import type { RigCoupling } from "../rig-room/RigCoupling";
import { boundsOf } from "../rig-room/boundsOf";
import { coordinatesOf } from "../rig-room/coordinatesOf";
import { leadersOf } from "../rig-room/leadersOf";
import type { INumberedRig } from "./INumberedRig";
import type { IRigFollowers } from "./IRigFollowers";
import { listRigFollowers } from "./listRigFollowers";

/**
 * List the links of a rig that decide nothing: whoever has the rest of a pose can place them.
 *
 * Such a link has no solid, no mass, no contents and no use anywhere in the rig. Every coordinate
 * of its joint takes its value from others by one coupling, its range holds none of them back, and
 * nothing is stated about its forces or its comfort. It carries only links of the same kind, and
 * nothing that stays reads one of its coordinates. So the links of a chain, a belt and a cable are
 * found alike, however many there are.
 *
 * It is the greatest set of that kind. All bare links are taken first, and one that something
 * needs goes back until none does.
 *
 * @param used Ids of links and joints that something names. Those stay.
 */
export function listPureFollowers(
  rig: INumberedRig,
  used: ReadonlySet<string>,
): IRigFollowers {
  const { links, coordinates, couplings } = rig;
  const declared: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
    rig.rig.links.map((link) => [link.id, link]),
  );
  const least: Float64Array = Float64Array.from(coordinates, (one) => one.least);
  const most: Float64Array = Float64Array.from(coordinates, (one) => one.most);
  const left: Set<number> = new Set(
    links.flatMap((_, link) => (isBare(link) ? [link] : [])),
  );
  for (;;) {
    const laws: ReadonlyMap<number, number> = orderLaws();
    const needed: ReadonlySet<number> = listNeeded(laws);
    if (needed.size === 0)
      return { links: [...left].sort((a, b) => a - b), couplings: [...laws.keys()] };
    for (const link of needed) left.delete(link);
  }

  /** Whether the link and its joint state nothing that a solve or a question could read. */
  function isBare(link: number): boolean {
    const { id, joint } = links[link]!;
    const { solids, mass, contents, flow }: IAutoMovieRigLink = declared.get(id)!;
    if (joint < 0 || used.has(id) || solids.length > 0 || mass?.mass !== 0 || contents || flow)
      return false;
    const { id: name, motion, breaks }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
    return !used.has(name) && !breaks && motion.type === "axes" && motion.axes.every(isFree);
  }

  /** The follower of each coupling that places a left link, by the coupling, behind its leaders. */
  function orderLaws(): ReadonlyMap<number, number> {
    const known: Set<number> = new Set(
      [...coordinates.keys()].filter((one) => !left.has(coordinates[one]!.link)),
    );
    // Each law waits for the leaders that another law has to give first.
    const followers: readonly number[] = listRigFollowers(rig, known);
    const missing: Map<number, number> = new Map();
    const readers: Map<number, number[]> = new Map();
    const ready: number[] = [];
    followers.forEach((follower, index): void => {
      if (follower < 0 || !isInside(couplings[index]!, follower)) return;
      const open: ReadonlySet<number> = new Set(
        leadersOf(couplings[index]!, follower).filter((one) => !known.has(one)),
      );
      missing.set(index, open.size);
      if (open.size === 0) ready.push(index);
      for (const one of open) {
        const own: number[] | undefined = readers.get(one);
        if (own) own.push(index);
        else readers.set(one, [index]);
      }
    });
    const laws: Map<number, number> = new Map();
    // The list grows while it is read.
    for (const index of ready) {
      const follower: number = followers[index]!;
      laws.set(index, follower);
      for (const reader of readers.get(follower) ?? []) {
        const rest: number = missing.get(reader)! - 1;
        missing.set(reader, rest);
        if (rest === 0) ready.push(reader);
      }
    }
    return laws;
  }

  /** Whether a coupling does nothing but give the follower its value, whose range cuts it nowhere. */
  function isInside(coupling: RigCoupling, follower: number): boolean {
    if (coupling.type === "sum" && (coupling.holds ?? follower) !== follower) return false;
    const bounds: ReturnType<typeof boundsOf> = boundsOf(rig, coupling, follower, least, most);
    const [low, high]: readonly [number, number] = [least[follower]!, most[follower]!];
    return bounds !== null &&
      (low === -Infinity || bounds.least >= low - NEAR * Math.max(1, Math.abs(low))) &&
      (high === Infinity || bounds.most <= high + NEAR * Math.max(1, Math.abs(high)));
  }

  /**
   * The left links without which the others, or one that stays, would lack something.
   *
   * What a needed link needs itself is found at once, along the chain of its leaders: with one
   * coordinate less to give, one of the laws that gave them all is too many, and all that it reads
   * stays.
   */
  function listNeeded(laws: ReadonlyMap<number, number>): ReadonlySet<number> {
    const needed: Set<number> = new Set();
    const need = (link: number): void => {
      if (left.has(link)) needed.add(link);
    };
    const lawOf: ReadonlyMap<number, number> = new Map([...laws].map(([index, follower]) => [follower, index]));
    couplings.forEach((coupling, index): void => {
      if (coupling.type === "loop") [coupling.a, coupling.b].forEach(({ link }) => need(link));
      else if (!laws.has(index)) numbersOf(coupling).forEach((one) => need(coordinates[one]!.link));
    });
    const led: ReadonlySet<number> = new Set(laws.values());
    coordinates.forEach(({ link, by }, coordinate): void => {
      if (!led.has(coordinate)) need(link);
      if (by) need(coordinates[by.coordinate]!.link);
    });
    // What carries a link that stays has to stay, and a rigid link leaves only with its carrier.
    const rigid: Map<number, number[]> = new Map();
    links.forEach(({ parent, count }, link): void => {
      if (link === 0) return;
      if (!left.has(link)) need(parent);
      else if (count > 0) return;
      else if (!left.has(parent)) need(link);
      else if (rigid.has(parent)) rigid.get(parent)!.push(link);
      else rigid.set(parent, [link]);
    });
    // The set grows while it is read.
    for (const link of needed) {
      const { parent, first, count } = links[link]!;
      need(parent);
      rigid.get(link)?.forEach(need);
      for (let one: number = first; one < first + count; ++one) {
        const law: number | undefined = lawOf.get(one);
        if (law !== undefined)
          leadersOf(couplings[law]!, one).forEach((leader) => need(coordinates[leader]!.link));
      }
    }
    return needed;
  }
}

/** Every coordinate that a coupling of coordinates reads or binds. */
function numbersOf(coupling: Exclude<RigCoupling, { readonly type: "loop" }>): readonly number[] {
  if (coupling.type === "latch") return [coupling.locked, coupling.by];
  const when: readonly number[] = (coupling.while ?? []).map(({ coordinate }) => coordinate);
  if (coupling.type === "sum") return [...coordinatesOf(coupling), ...when];
  if (coupling.type === "swing") return [coupling.ball, coupling.ball + 1, coupling.follower, ...when];
  return [coupling.leader, coupling.follower, ...when];
}

/** Whether an axis states nothing but where it may be and where it rests. */
function isFree(axis: IAutoMovieRigFreedom): boolean {
  return [
    axis.rangeBy, axis.comfort, axis.stiffness, axis.damping, axis.friction, axis.speed, axis.acceleration, axis.strength,
  ].every((one) => one === undefined);
}

/** The rounding between a range that was written from a law and the law itself, as a share. */
const NEAR: number = 1e-9;
