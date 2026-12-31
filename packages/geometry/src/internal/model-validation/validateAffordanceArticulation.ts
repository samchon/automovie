import {
  IAutoMovieModelPlace,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Admit a model's articulation references: every `parts` id names a part of
 * the model and is claimed once; every room's `gate` names an articulation;
 * and every `rides` chain ends.
 *
 * @param affordances The model's affordances, in authored order.
 * @param parts The model's part ids.
 * @param path The caller-relative path of the affordance list, such as
 *   `$input.affordances`.
 * @param collector The caller's collector; each fault is appended at the
 *   offending field.
 */
export function validateAffordanceArticulation(
  affordances: readonly IAutoMovieModelPlace[],
  parts: ReadonlySet<string>,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const byId: Map<string, IAutoMovieModelPlace> = new Map();
  for (const affordance of affordances)
    if (!byId.has(affordance.id)) byId.set(affordance.id, affordance);
  const claimed: Map<string, string> = new Map();
  const sound: Set<string> = new Set();

  affordances.forEach((affordance: IAutoMovieModelPlace, i: number): void => {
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

    // Parts exist in the model and ride one articulation.
    if (affordance.parts !== undefined) {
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

    if (affordance.gate !== undefined) {
      const gate: IAutoMovieModelPlace | undefined = byId.get(affordance.gate);
      if (gate?.kind === undefined)
        collector.push(
          "type",
          `${ap}.gate`,
          `gate "${affordance.gate}" does not resolve to an articulation of the model`,
          affordance.gate,
        );
    }

    // A carrier is another affordance that travels, reached without a cycle.
    if (affordance.rides === undefined) return;
    const carrier: IAutoMovieModelPlace | undefined = byId.get(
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
    if (carrier.kind === undefined) {
      collector.push(
        "type",
        `${ap}.rides`,
        `rides "${affordance.rides}" names a place, which does not travel`,
        affordance.rides,
      );
      return;
    }
    const seen: Set<string> = new Set([affordance.id]);
    let at: IAutoMovieModelPlace | undefined = carrier;
    while (at !== undefined) {
      if (sound.has(at.id)) break;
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
    for (const id of seen) sound.add(id);
  });
}
