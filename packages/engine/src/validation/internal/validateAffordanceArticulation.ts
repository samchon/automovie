import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineAffordanceArticulation } from "../AutoMovieEngineAffordanceArticulation";
import { affordanceFollowedTravel } from "./affordanceFollowedTravel";
import { affordanceLeadingTravel } from "./affordanceLeadingTravel";
import { affordanceTravelRange } from "./affordanceTravelRange";
import { readAffordanceCoupling } from "./readAffordanceCoupling";

/*
 * Admit a model's articulation references: every `parts` id names a part of the
 * model, sits on an articulation kind and is claimed once; every `rides` and
 * every `follows` chain is independently acyclic; and each coupling names
 * another articulation, gives one ratio or a table spanning its leader's
 * range, stays within its follower's range, and is one-to-one when marked
 * reversible.
 * Parameter affordances: The model's affordances, in authored order.
 * Parameter parts: The model's part ids.
 * Parameter path: The caller-relative path of the affordance list, such as
 * `$input.affordances`.
 * Parameter collector: The caller's collector; each fault is appended at the
 * offending field.
 */
export function validateAffordanceArticulation(
  affordances: readonly IAutoMovieAffordance[],
  parts: ReadonlySet<string>,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const byId: Map<string, IAutoMovieAffordance> = new Map();
  for (const affordance of affordances)
    if (!byId.has(affordance.id)) byId.set(affordance.id, affordance);
  const claimed: Map<string, string> = new Map();

  affordances.forEach((affordance: IAutoMovieAffordance, i: number): void => {
    const ap: string = `${path}[${i}]`;
    if (
      affordance.materialPart !== undefined &&
      !parts.has(affordance.materialPart)
    )
      collector.push(
        "type",
        `${ap}.materialPart`,
        `part id "${affordance.materialPart}" does not resolve to any of the model's parts`,
        affordance.materialPart,
      );

    // Parts move only with a kind that travels, exist in the model and ride one articulation.
    if (affordance.parts !== undefined) {
      if (!ARTICULATIONS.has(affordance.kind) && affordance.parts.length > 0)
        collector.push(
          "type",
          `${ap}.parts`,
          `a "${affordance.kind}" affordance does not travel and must not bind parts`,
          affordance.parts,
        );
      affordance.parts.forEach((part: string, k: number): void => {
        if (!parts.has(part))
          collector.push(
            "type",
            `${ap}.parts[${k}]`,
            `part id "${part}" does not resolve to any of the model's parts`,
            part,
          );
        const owner: string | undefined = claimed.get(part);
        if (owner !== undefined)
          collector.push(
            "type",
            `${ap}.parts[${k}]`,
            `part id "${part}" is already bound to the articulation "${owner}"`,
            part,
          );
        else claimed.set(part, affordance.id);
      });
    }

    if (affordance.follows !== undefined)
      admitFollows(affordance, byId, `${ap}.follows`, collector);

    // A carrier is another affordance that travels, reached without a cycle.
    if (affordance.rides === undefined) return;
    const carrier: IAutoMovieAffordance | undefined = byId.get(
      affordance.rides,
    );
    if (carrier === undefined || affordance.rides === affordance.id) {
      collector.push(
        "type",
        `${ap}.rides`,
        `rides "${affordance.rides}" does not resolve to another affordance of the model`,
        affordance.rides,
      );
      return;
    }
    if (!ARTICULATIONS.has(carrier.kind)) {
      collector.push(
        "type",
        `${ap}.rides`,
        `rides "${affordance.rides}" names a "${carrier.kind}" affordance, which does not travel`,
        affordance.rides,
      );
      return;
    }
    const seen: Set<string> = new Set([affordance.id]);
    let at: IAutoMovieAffordance | undefined = carrier;
    while (at !== undefined) {
      if (seen.has(at.id)) {
        collector.push(
          "type",
          `${ap}.rides`,
          at.id === affordance.id
            ? `the rides chain from "${affordance.id}" returns to itself`
            : `the rides chain from "${affordance.id}" never ends: it circles through "${at.id}"`,
          affordance.rides,
        );
        return;
      }
      seen.add(at.id);
      at = at.rides === undefined ? undefined : byId.get(at.rides);
    }
  });
}

/*
 * The kinds whose travel moves parts and riding affordances.
 */
const ARTICULATIONS: ReadonlySet<IAutoMovieAffordance["kind"]> =
  AutoMovieEngineAffordanceArticulation.KINDS;

/*
 * Admit one follower's coupling, its invertibility when requested, and its
 * acyclic follows chain.
 * Parameter follower: The affordance that declares `follows`.
 * Parameter byId: The model's affordances by id.
 * Parameter fp: The path of its `follows`.
 * Parameter collector: The caller's collector.
 */
function admitFollows(
  follower: IAutoMovieAffordance,
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
  fp: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const input: IAutoMovieAffordanceCoupling.IInput = follower.follows!;
  if (!ARTICULATIONS.has(follower.kind)) {
    collector.push(
      "type",
      fp,
      `a "${follower.kind}" affordance does not travel and cannot follow another`,
      input,
    );
    return;
  }
  const leader: IAutoMovieAffordance | undefined = byId.get(input.id);
  if (
    leader === undefined ||
    input.id === follower.id ||
    !ARTICULATIONS.has(leader.kind)
  ) {
    collector.push(
      "type",
      `${fp}.id`,
      `follows "${input.id}" does not resolve to another articulation of the model`,
      input.id,
    );
    return;
  }

  // One rule, with a table's leader travels rising over the leader's whole range.
  const lead: IAdmitFollowsLead = affordanceTravelRange(leader);
  const own: IAdmitFollowsOwn = affordanceTravelRange(follower);
  const follows: IAutoMovieAffordanceCoupling = readAffordanceCoupling(input);
  if (
    follows.reversible === true &&
    affordanceLeadingTravel(follows, follows.table?.[0]?.follower ?? 0) === null
  )
    collector.push(
      "range",
      `${fp}.reversible`,
      "a reversible coupling needs a nonzero ratio or strictly monotone table outputs",
      follows,
    );
  const outputs: number[] = [];
  if (follows.type === "ratio") {
    // A ratio on an endless leader gives an endless travel unless it is zero.
    if (lead.minimum === null || lead.maximum === null) {
      if (follows.ratio !== 0 && (own.minimum !== null || own.maximum !== null))
        collector.push(
          "range",
          `${fp}.ratio`,
          `"${leader.id}" turns without limit, so a ratio of ${follows.ratio} drives "${follower.id}" past its range`,
          follows.ratio,
        );
      if (follows.ratio === 0) outputs.push(0);
    } else {
      const first: number = follows.ratio * lead.minimum;
      const last: number = follows.ratio * lead.maximum;
      if (Math.abs(first) === Infinity || Math.abs(last) === Infinity)
        collector.push(
          "range",
          `${fp}.ratio`,
          `a ratio of ${follows.ratio} cannot drive "${follower.id}" across "${leader.id}"'s range without overflowing binary64`,
          follows.ratio,
        );
      else outputs.push(first, last);
    }
  } else {
    const table: IAutoMovieAffordanceCoupling.IPoint[] = follows.table;
    let ordered: boolean = table.length >= 2;
    table.forEach(
      (
        { leader: input }: IAutoMovieAffordanceCoupling.IPoint,
        k: number,
      ): void => {
        if (k > 0 && input <= table[k - 1]!.leader) {
          ordered = false;
          collector.push(
            "range",
            `${fp}.table[${k}].leader`,
            `a follows table's leader travels must strictly increase, but ${input} follows ${table[k - 1]!.leader}`,
            input,
          );
        }
      },
    );
    if (!ordered) {
      if (table.length < 2)
        collector.push(
          "range",
          `${fp}.table`,
          `a follows table needs at least two rows, but had ${table.length}`,
          table.length,
        );
      return;
    }
    if (
      lead.minimum === null ||
      lead.maximum === null ||
      table[0]!.leader > lead.minimum ||
      table[table.length - 1]!.leader < lead.maximum
    ) {
      collector.push(
        "range",
        `${fp}.table`,
        `a follows table runs from ${table[0]!.leader} to ${table[table.length - 1]!.leader}, short of "${leader.id}"'s range ${lead.minimum ?? "unbounded"} to ${lead.maximum ?? "unbounded"}`,
        table,
      );
      return;
    }

    // Linear between rows, so the travels it gives are extreme at rows inside the leader's range or at the range's ends.
    outputs.push(
      affordanceFollowedTravel(follows, lead.minimum),
      affordanceFollowedTravel(follows, lead.maximum),
    );
    for (const { leader: input, follower: output } of table)
      if (input > lead.minimum && input < lead.maximum) outputs.push(output);
  }
  for (const output of outputs)
    if (
      (own.minimum !== null && output < own.minimum) ||
      (own.maximum !== null && output > own.maximum)
    ) {
      collector.push(
        "range",
        fp,
        `follows "${leader.id}" drives "${follower.id}" to ${output}, outside its range ${own.minimum ?? "unbounded"} to ${own.maximum ?? "unbounded"}`,
        output,
      );
      break;
    }

  // Travel dependencies form their own DAG; spatial parentage is checked above.
  const seen: Set<string> = new Set();
  const stack: IAutoMovieAffordance[] = [leader];
  while (stack.length > 0) {
    const at: IAutoMovieAffordance = stack.pop()!;
    if (at.id === follower.id) {
      collector.push(
        "type",
        `${fp}.id`,
        `the follows chain from "${follower.id}" returns to itself`,
        follows.id,
      );
      return;
    }
    if (seen.has(at.id)) continue;
    seen.add(at.id);
    for (const next of [at.follows?.id]) {
      const found: IAutoMovieAffordance | undefined =
        next === undefined ? undefined : byId.get(next);
      if (found !== undefined) stack.push(found);
    }
  }
}

interface IAdmitFollowsLead {
  minimum: number | null;
  maximum: number | null;
}

interface IAdmitFollowsOwn {
  minimum: number | null;
  maximum: number | null;
}
