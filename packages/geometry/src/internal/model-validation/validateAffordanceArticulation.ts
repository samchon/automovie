import {
  IAutoMovieAffordance,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieGeometryAffordanceAdmissionOperations } from "../../operations/AutoMovieGeometryAffordanceAdmissionOperations";
import { admitFollows } from "./admitFollows";

const ARTICULATION_KINDS = AutoMovieGeometryAffordanceAdmissionOperations.ARTICULATION_KINDS;

/**
 * Admit a model's articulation references: every `parts` id names a part of
 * the model, sits on an articulation kind and is claimed once; every cavity's
 * `gate` names an articulation; every `rides`
 * and every `follows` chain is independently acyclic; and each coupling names
 * another articulation, gives one finite ratio or a table spanning its
 * leader's range, stays within its follower's range, and is one-to-one when
 * marked reversible.
 *
 * @param affordances The model's affordances, in authored order.
 * @param parts The model's part ids.
 * @param path The caller-relative path of the affordance list, such as
 *   `$input.affordances`.
 * @param collector The caller's collector; each fault is appended at the
 *   offending field.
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
      if (
        !ARTICULATION_KINDS.includes(affordance.kind) && affordance.parts.length > 0
      )
        collector.push(
          "type",
          `${ap}.parts`,
          `a "${affordance.kind ?? "plain"}" affordance does not travel and must not bind parts`,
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

    if (affordance.gate !== undefined) {
      const gate: IAutoMovieAffordance | undefined = byId.get(affordance.gate);
      if (gate === undefined || !ARTICULATION_KINDS.includes(gate.kind))
        collector.push(
          "type",
          `${ap}.gate`,
          `gate "${affordance.gate}" does not resolve to an articulation of the model`,
          affordance.gate,
        );
    }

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
    if (!ARTICULATION_KINDS.includes(carrier.kind)) {
      collector.push(
        "type",
        `${ap}.rides`,
        `rides "${affordance.rides}" names a "${carrier.kind ?? "plain"}" affordance, which does not travel`,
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
