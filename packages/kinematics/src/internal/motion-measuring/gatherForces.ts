import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IForceContact } from "./IForceContact";
import type { IForceSystem } from "./IForceSystem";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IWeighedBody } from "./IWeighedBody";
import { anchorFrame } from "./anchorFrame";
import { forceBodies } from "./forceBodies";
import { loadStatement } from "./loadStatement";
import { nameStatement } from "./nameStatement";
import { openMeasure } from "./openMeasure";
import type { prepareBearingMeasure } from "./prepareBearingMeasure";

/**
 * Gather a body with every other one that relations join to it, up to those that never
 * move, and the contacts between them.
 *
 * Bodies that hold each other are one system: the unknown force between two of them acts on
 * both, in opposite directions.
 */
export function gatherForces(
  context: IMeasureContext,
  second: number,
  side: AutoMovieCompilerSide,
  body: number,
  measure: ReturnType<typeof prepareBearingMeasure>,
): IForceSystem | IMeasureOpen {
  const { motion, schedule, staging } = context;
  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: false,
  });
  const phase: number = schedule.phases.findIndex(({ interval }) =>
    holdsAt(interval, second, side),
  );
  if (phase < 0) return open("a phase of the schedule at this second");
  const numbers: number[] = [body];
  const touching = new Map<number, (typeof motion.relations)[number][]>();
  for (const relation of motion.relations) {
    if (!holdsAt(relation.interval, second, side)) continue;
    for (const owner of new Set(forceBodies(relation))) {
      const list = touching.get(owner);
      if (list) list.push(relation);
      else touching.set(owner, [relation]);
    }
  }
  for (const number of numbers)
    for (const relation of touching.get(number) ?? []) {
      const index = loadStatement(context, relation.statement);
      if (typeof index === "string") return open(index);
      const [a, b]: readonly (IAutoMovieResolvedFrameFixed | null)[] = [
        anchorFrame(relation.a),
        anchorFrame(relation.b),
      ];
      if (!a || !b)
        return open(`the link that carries a frame of relation ${nameStatement(relation.statement)}`);
      if (a.body !== number && b.body !== number) continue;
      if (a.body === b.body)
        return open(`force of relation ${nameStatement(relation.statement)}, which joins two links of one body`);
      const other: number = a.body === number ? b.body : a.body;
      if (
        other >= 0 &&
        !staging.bodies[other]!.fixed &&
        !numbers.includes(other)
      )
        numbers.push(other);
    }

  const { weigh } = measure.at(second, side);
  const members: IWeighedBody[] = [];
  for (const number of numbers) {
    const weighed: IWeighedBody | string = weigh(number);
    if (typeof weighed === "string") return open(weighed);
    members.push(weighed);
  }
  const contacts: IForceContact[] = [];
  const seen: Set<number> = new Set();
  for (const [member, number] of numbers.entries()) {
    const found = measure.contactsAt(phase, number, second, side);
    if (!found.success) return openMeasure(found);
    for (const { at: contact } of found.value) {
      if (seen.has(contact.relation)) continue;
      seen.add(contact.relation);
      const resolved: IAutoMovieResolvedStatement | undefined = staging.statements[contact.relation];
      if (resolved?.statement.type !== "relation" || resolved.frames.length < 2)
        return open(`staging relation ${resolved ? nameStatement(resolved.address) : contact.relation}`);
      const { address, frames, statement } = resolved;
      if (contact.share !== null)
        return open(`force of the stated share of ${nameStatement(address)}`);
      if (contact.normal && contact.friction === null)
        return open(`friction of relation ${nameStatement(address)}`);
      const a = anchorFrame(frames[0]!);
      const b = anchorFrame(frames[1]!);
      if (!a || !b) return open(`the link that carries a frame of relation ${nameStatement(address)}`);
      const [own, other] = a.body === number ? [a, b] : [b, a];
      const against: number = numbers.indexOf(other.body);
      const hold = statement.hold;
      contacts.push({
        contact,
        turns: contact.normal === null && [hold?.turnX, hold?.turnY, hold?.turnZ].every((
          one,
        ) => one?.type !== "open"),
        sides: [
          { member, link: own.link, factor: 1 },
          ...(against < 0 ? [] : [{ member: against, link: other.link, factor: -1 as const }]),
        ],
      });
    }
  }
  return {
    members,
    fixed: numbers.map((number) => staging.bodies[number]!.fixed),
    contacts,
  };
}
