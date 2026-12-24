import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRig, Rigs } from "../performance/retainedRigs";
import type { IGroupMember } from "./IGroupMember";
import type { IGroupSite } from "./IGroupSite";
import type { IGroupTouch } from "./IGroupTouch";
import type { IGroupTrack } from "./IGroupTrack";
import type { IPreparedGroupContacts } from "./IPreparedGroupContacts";
import { certifyGroupBodies } from "./certifyGroupBodies";
import { certifyGroupTouch } from "./certifyGroupTouch";
import { groupFinding } from "./groupFinding";
import { groupReader } from "./groupReader";
import { placeGroup } from "./placeGroup";
import { prepareGroupMember } from "./prepareGroupMember";
import { prepareGroupSite } from "./prepareGroupSite";

export function prepareGroupContacts(
  snapshot: IPerformanceSnapshot,
  plans: readonly IGroupTrack[],
  rigs: Rigs,
): IAutoMovieResult<IPreparedGroupContacts, Finding, IPreparedGroupContacts | null> {
  const offsets: Map<string, Vector> = new Map();
  const published: IGroupTouch[] = [];
  const errors: Finding[] = [];
  if (!snapshot.groupContacts.length)
    return { success: true, value: { offsets, read: groupReader(published) } };
  const indices: Map<string, number> = new Map(
    plans.map(({ id }, i) => [id, i]),
  );
  const actions: Map<string, Reader.IAction[]> = new Map();
  for (const action of snapshot.timing.actions) {
    const rows: Reader.IAction[] = actions.get(action.performer) ?? [];
    rows.push(action);
    actions.set(action.performer, rows);
  }
  let readable: boolean = true;
  for (const [group, declaration] of snapshot.groupContacts.entries()) {
    const { members, contacts, anchor, material } = declaration;
    const before: number = errors.length;
    const participants: Map<number, IGroupMember> = new Map();
    const ids: Set<string> = new Set();
    const used: Set<string> = new Set();
    const touches: IGroupTouch[] = [];
    const knots: Set<number> = new Set();
    let opening: number = Infinity;
    let closing: number = -Infinity;
    let commonStart: number = snapshot.timing.interval.start;
    let commonEnd: number = snapshot.timing.interval.end;
    const valid: boolean = !material ||
      (Number.isFinite(material.radius) &&
      material.radius > 0);
    if (!valid) errors.push(groupFinding(group, "range", material?.radius,
      "a positive marker radius in metres", "The marker radius is invalid.", ["material", "radius"]));
    if (!contacts.length) errors.push(groupFinding(group, "range", contacts.length,
      "at least one contact", "The group has no contact windows.", ["contacts"]));
    for (const [i, id] of members.entries()) {
      const path: readonly (string | number)[] = ["members", i];
      if (ids.has(id)) {
        errors.push(
          groupFinding(
            group,
            "duplicate",
            id,
            "distinct members",
            "This member occurs twice.",
            path,
          ),
        );
        continue;
      }
      ids.add(id);
      const index: number | undefined = indices.get(id);
      const rig: IRig | undefined = rigs.get(id);
      if (index === undefined || !rig) {
        errors.push(
          groupFinding(
            group,
            "reference",
            id,
            "a placed performer with a rig",
            "This member has no prepared rig or placement.",
            path,
          ),
        );
        continue;
      }
      const rows: readonly Reader.IAction[] = actions.get(id) ?? [];
      const span: IAutoMovieMotionInterval = rows[0]?.interval ??
        snapshot.timing.interval;
      commonStart = Math.max(commonStart, span.start);
      commonEnd = Math.min(commonEnd, span.end);
      if (rows.length > 1 || snapshot.simulations.some((window) =>
        window.kind !== "kinematic" && Object.hasOwn(window.subjects, id))) {
        errors.push(
          groupFinding(
            group,
            "service",
            id,
            "one continuous kinematic span",
            "The member has several actions or participates in simulation.",
            path,
          ),
        );
        continue;
      }
      if (!valid) continue;
      const member: IGroupMember | null = prepareGroupMember(
        plans[index]!,
        index,
        rig,
        span.start,
        material,
      );
      if (member) participants.set(index, member);
      else errors.push(groupFinding(group, "service", id, "posed colliders and a bounded track",
        "The group lacks a carrier, its material or a continuous motion bound.", path));
    }
    if (anchor !== undefined && !ids.has(anchor))
      errors.push(groupFinding(group, "reference", anchor, "a group member as anchor",
        "The anchor is outside the group.", ["anchor"]));
    for (const [contact, edge] of contacts.entries()) {
      const { start, end } = edge;
      const path: readonly (string | number)[] = ["contacts", contact];
      if (!(commonStart <= start && start < end && end <= commonEnd))
        errors.push(groupFinding(group, "timing", [start, end], "a nonempty window covered by all members",
          "The contact window is outside the shared span or empty.", path));
      if (edge.a.subject === edge.b.subject)
        errors.push(groupFinding(group, "reference", edge.a.subject, "two different members",
          "A group contact cannot connect a performer to itself.", path));
      const sites: IGroupSite[] = [];
      for (const side of ["a", "b"] as const) {
        const endpoint = edge[side];
        const id: string = endpoint.subject;
        used.add(id);
        if (!ids.has(id)) {
          errors.push(
            groupFinding(
              group,
              "reference",
              id,
              "a declared group member",
              "The contact names a performer outside the group.",
              [...path, side, "subject"],
            ),
          );
          continue;
        }
        const member: IGroupMember | undefined = participants.get(
          indices.get(id)!,
        );
        if (!member) continue;
        const site: IGroupSite | null = prepareGroupSite(member, endpoint);
        if (site) sites.push(site);
        else errors.push(groupFinding(group, "service", id, "a measured site on the declared part",
          "The contact has no matching material carrier.", [...path, side]));
      }
      if (sites.length === 2)
        touches.push({ group, contact, start, end, a: sites[0]!, b: sites[1]! });
      opening = Math.min(opening, start);
      closing = Math.max(closing, end);
      knots.add(start);
      knots.add(end);
    }
    for (const id of ids) if (!used.has(id))
      errors.push(groupFinding(group, "reference", id, "a contact for every member",
        "This member has no contact.", ["members", members.indexOf(id)]));
    if (errors.length !== before) {
      readable = false;
      continue;
    }
    if (anchor !== undefined) {
      const error: Finding | null = placeGroup(
        group,
        participants,
        touches,
        participants.get(indices.get(anchor)!)!,
      );
      if (error) {
        errors.push(error);
        readable = false;
        continue;
      }
    }
    for (const { id, offset, times } of participants.values()) {
      const prior: Vector | undefined = offsets.get(id);
      if (prior && !V.equals(prior, offset)) {
        readable = false;
        errors.push(
          groupFinding(
            group,
            "contact",
            id,
            "one consistent placement per performer",
            "Two groups require different starting places for the same performer.",
          ),
        );
      } else offsets.set(id, offset);
      for (const time of times)
        if (opening < time && time < closing) knots.add(time);
    }
    if (errors.length !== before) continue;
    const times: number[] = [...knots].sort((a, b) => a - b);
    const collision: Finding | null = certifyGroupBodies(
      group,
      [...participants.values()],
      times,
    );
    if (collision) errors.push(collision);
    for (const touch of touches) {
      const error: Finding | null = certifyGroupTouch(
        touch,
        participants,
        times,
      );
      if (error) errors.push(error);
    }
    published.push(...touches);
  }
  const value: IPreparedGroupContacts = {
    offsets,
    read: groupReader(published),
  };
  return errors.length
    ? { success: false, errors, value: readable ? value : null }
    : { success: true, value };
}
