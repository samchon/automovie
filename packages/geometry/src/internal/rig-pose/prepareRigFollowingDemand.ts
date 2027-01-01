import type { IAutoMovieSkinRig } from "@automovie/interface";

import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import { coordinatesOf } from "../rig-room/coordinatesOf";
import { followersOf } from "../rig-room/followersOf";
import { leadersOf } from "../rig-room/leadersOf";
import type { IFollowerOrder } from "./IFollowerOrder";
import type { INumberedRig } from "./INumberedRig";
import type { IRigDependency } from "./IRigDependency";
import type { IRigPoser } from "./IRigPoser";
import { listRigFollowers } from "./listRigFollowers";
import { prepareFollowerOrder } from "./prepareFollowerOrder";
import { prepareJointValues } from "./prepareJointValues";
import { prepareRigNumbers } from "./prepareRigNumbers";

/**
 * Prepare the question which coordinates of another rig can change what is read of a drawn rig
 * that follows it by `prepareRigFollowing`.
 *
 * While the other rig keeps the bits of the listed values, the frames and the values that are
 * asked for keep theirs. That holds for another rig whose root stays where it is and whose links
 * are placed by the values of their own joints and of those above them. A coordinate of it that
 * follows others is listed as itself, and the caller goes on to what gives its value.
 *
 * The list can name more than is read and never less. It goes back through the laws of the drawn
 * rig:
 *
 * - A shared link stands where the other rig puts it. One that has an axis which follows others,
 *   one that hangs on it and one over a floor count as placed by the values of the drawn rig too.
 * - The coordinates of one link, of one coupling and of one range over another coordinate are
 *   settled together, from the places of the shared links next to them and from shared channels.
 * - A spread twist reads its segment and both ends of it.
 * - A floor lays its whole chain anew, by all values on it, its carrier and its ceiling.
 *
 * @param poser What `prepareRigPoser` gave for the drawn rig.
 * @param lead The rig that it follows.
 * @param skin What that poser was prepared from. It names the twists and the floors.
 * @returns The numbers of the coordinates of the other rig, rising.
 */
export function prepareRigFollowingDemand(
  poser: Pick<IRigPoser, "rig" | "rest">,
  lead: { readonly rig: Pick<INumberedRig, "links" | "coordinates"> },
  { twists = [], floors = [] }: Pick<IAutoMovieSkinRig, "twists" | "floors">,
): (read: IRigDependency) => readonly number[] {
  const { rig, rest } = poser;
  const { links, coordinates, couplings } = rig;
  const numberOf: ReturnType<typeof prepareRigNumbers> = prepareRigNumbers(coordinates);
  const linkNumbers: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, link) => [id, link]),
  );
  const leadNumbers: ReadonlyMap<string, number> = new Map(
    lead.rig.links.map(({ id }, link) => [id, link]),
  );
  const leadChannels: Map<string, number[]> = new Map();
  lead.rig.coordinates.forEach(({ motion, of }, number): void => {
    if (motion !== "channel") return;
    const same: number[] | undefined = leadChannels.get(of);
    if (same) same.push(number);
    else leadChannels.set(of, [number]);
  });
  /** Number of each link in the other rig, or -1. */
  const shared: Int32Array = Int32Array.from(links, ({ id }) => leadNumbers.get(id) ?? -1);
  /** The same number of the nearest shared link, from the link itself upward. */
  const nearest: Int32Array = shared.slice();
  links.forEach(({ parent }, link): void => {
    if (parent >= 0 && nearest[link]! < 0) nearest[link] = nearest[parent]!;
  });

  const stops: readonly IStop[] = floors.flatMap(({ chain, ceiling }): readonly IStop[] => {
    const turn: number = numberOf(chain[0]!.coordinate);
    const from: number = turn < 0 ? -1 : coordinates[turn]!.link;
    return from < 0 ? [] : [{
      from,
      to: links[from]!.last,
      roof: ceiling ? linkNumbers.get(ceiling.link) ?? -1 : -1,
    }];
  });
  /** The links that each spread twist reads, by its follower. */
  const spreads: Map<number, number[]> = new Map();
  for (const { follower, segment, parent, end } of twists) {
    const read: number[] = spreads.get(numberOf(follower)) ?? [];
    spreads.set(numberOf(follower), read);
    for (const id of [segment, parent, end])
      if (id !== null) read.push(linkNumbers.get(id) ?? -1);
  }

  const following: readonly number[] = listRigFollowers(rig, new Set());
  /** Whether the values of this rig can place a link, 1 or 0. */
  const own: Uint8Array = placeOwn();
  const sets: number[] = joinSettled();
  const members: Map<number, number[]> = new Map();
  for (let one: number = 0; one < coordinates.length; ++one) {
    const root: number = findDisjointSet(sets, one);
    const list: number[] | undefined = members.get(root);
    if (list) list.push(one);
    else members.set(root, [one]);
  }

  // Frames, values, floors and settled sets are the nodes of one graph, in this order.
  const values: number = links.length;
  const laid: number = values + coordinates.length;
  const settled: number = laid + stops.length;

  return (read): readonly number[] => {
    const found: Uint8Array = new Uint8Array(lead.rig.coordinates.length);
    const placed: Uint8Array = new Uint8Array(lead.rig.links.length);
    const seen: Uint8Array = new Uint8Array(settled + coordinates.length);
    const open: number[] = [];
    for (const link of read.links) ask(link);
    for (const one of read.coordinates) ask(values + one);
    for (let node: number | undefined = open.pop(); node !== undefined; node = open.pop())
      if (node < values) readFrame(node);
      else if (node < laid) readValue(node - values);
      else if (node < settled) readFloor(node - laid);
      else readSettled(node - settled);
    const result: number[] = [];
    for (let one = 0; one < found.length; ++one)
      if (found[one]) result.push(one);
    return result;

    /** Go on to a node once. A link that the rig lacks is -1. */
    function ask(node: number): void {
      if (node < 0 || seen[node]) return;
      seen[node] = 1;
      open.push(node);
    }

    /** Each link of the other rig stands by its own values and by those of all links above it. */
    function askLead(link: number): void {
      for (let at: number = link; at >= 0 && !placed[at]; at = lead.rig.links[at]!.parent) {
        placed[at] = 1;
        const { first, count } = lead.rig.links[at]!;
        for (let slot: number = 0; slot < count; ++slot) found[first + slot] = 1;
      }
    }

    function askFloors(link: number): void {
      stops.forEach(({ from, to }, index): void => {
        if (link >= from && link <= to) ask(laid + index);
      });
    }

    function readFrame(link: number): void {
      askLead(shared[link]!);
      if (shared[link]! >= 0 && !own[link]) return;
      const { parent, first, count } = links[link]!;
      ask(parent);
      for (let slot: number = 0; slot < count; ++slot) ask(values + first + slot);
      askFloors(link);
    }

    function readValue(one: number): void {
      ask(settled + findDisjointSet(sets, one));
      spreads.get(one)?.forEach(ask);
      askFloors(coordinates[one]!.link);
    }

    function readFloor(index: number): void {
      const { from, to, roof } = stops[index]!;
      ask(links[from]!.parent);
      ask(roof);
      // The chain starts on a joint with a coordinate. Descendant
      // coordinates follow without gaps, even across fixed links.
      for (let one = links[from]!.first; one < coordinates.length; ++one) {
        const { link } = coordinates[one]!;
        if (link < from || link > to) break;
        // A floor needs the whole settled set, even beyond the chain.
        const root = findDisjointSet(sets, one);
        if (seen[values + root] === 2) continue;
        for (const other of members.get(root)!) ask(values + other);
        // The root itself is now queued or visited. Mark its value
        // only after asking for it, independently of the settled node.
        seen[values + root] = 2;
      }
    }

    function readSettled(root: number): void {
      for (const one of members.get(root)!) {
        const { link, of } = coordinates[one]!;
        if (link < 0) {
          for (const number of leadChannels.get(of) ?? []) found[number] = 1;
          continue;
        }
        const { parent } = links[link]!;
        askLead(nearest[link]!);
        if (parent >= 0) askLead(nearest[parent]!);
      }
    }
  };

  function placeOwn(): Uint8Array {
    const found: Uint8Array = new Uint8Array(links.length);
    for (const { from, to } of stops) found.fill(1, from, to + 1);
    for (const one of following)
      if (one >= 0 && coordinates[one]!.link >= 0) found[coordinates[one]!.link] = 1;
    links.forEach(({ parent }, link): void => {
      if (parent >= 0 && found[parent]) found[link] = 1;
    });
    return found;
  }

  /** Join the coordinates whose values are settled together. */
  function joinSettled(): number[] {
    const joined: number[] = createDisjointSet(coordinates.length);
    for (const { first, count } of links)
      for (let slot: number = 1; slot < count; ++slot) joinDisjointSet(joined, first, first + slot);
    coordinates.forEach(({ by }, one): void => {
      if (by) joinDisjointSet(joined, one, by.coordinate);
    });
    const tied: readonly (readonly number[])[] = couplings.map((coupling) => coupling.type === "sum"
      ? coordinatesOf(coupling)
      : followersOf(coupling).flatMap((one) => [one, ...leadersOf(coupling, one)]));
    for (const [one, ...others] of tied)
      for (const other of others) joinDisjointSet(joined, one!, other);
    if (goesOn()) {
      const [one, ...others]: readonly number[] = tied.flat();
      for (const other of others) joinDisjointSet(joined, one!, other);
    }
    return joined;
  }

  /**
   * Whether one coupling can start a further pass over another one that has not come to rest.
   *
   * A pass over couplings in their order changes nothing the next time. Only a swing that its ball
   * takes back and couplings that read each other can go on, and a range that takes something back
   * is what starts all of them again.
   */
  function goesOn(): boolean {
    if (!couplings.some((one) => one.type === "sum" && one.least !== one.most)) return false;
    const read: ReturnType<typeof prepareJointValues> = prepareJointValues(rig, following);
    // Which values the pose states is the same in every pose.
    const stated: ReadonlySet<number> = new Set([
      ...coordinates.flatMap(({ motion, of }, one) =>
        motion === "channel" && leadChannels.has(of) ? [one] : []),
      ...links.flatMap((_, link) =>
        shared[link]! < 0 ? [] : read(link, rest.frames).map(([one]) => one)),
    ]);
    const { followers, cyclic }: IFollowerOrder = prepareFollowerOrder(rig)(stated);
    return cyclic || followers.some((one) => {
      const motion: string | undefined = coordinates[one]?.motion;
      return motion === "swing-x" || motion === "swing-y";
    });
  }
}

/** The links that a floor lays anew, and the one that carries its ceiling, or -1. */
interface IStop {
  readonly from: number;
  readonly to: number;
  readonly roof: number;
}
