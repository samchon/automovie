import type { IAutoMovieCompilerLocation, IAutoMovieStagingStatement } from "@automovie/interface";

import type { IScenePart } from "../../scenes/structures/IScenePart";
import type { IStagedAct } from "../structures/IStagedAct";
import type { IStagedComposition } from "../structures/IStagedComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { stagedCases } from "./stagedCases";
import { stagingOf } from "./stagingOf";

/**
 * Turn a case of the motions into a staging, with its groups as the acts of the timeline.
 *
 * A case or a person that nobody knows gives the empty staging with a finding.
 *
 * @param id The id of the staging.
 */
export function stageCase(id: string, { name, person }: Omit<IScenePart.ICase, "type">): IStagedComposition {
  const found: stagedCases.ICase | undefined = stagedCases().get(name);
  if (found === undefined) return missing(id, "name", name, `No staged case has the name ${name}.`);
  let stage: ReturnType<stagedCases.ICase["stage"]>;
  try {
    stage = found.stage(person);
  } catch (error) {
    return missing(id, "person", person, `${name} cannot be staged with ${person}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const { seconds, bodies, declarations = [], statements, misses } = stage;
  const moving: ReadonlySet<string> = new Set(bodies.filter(({ fixed }) => fixed !== true).map((body) => body.id));
  return {
    staging: stagingOf({ id, location: LOCATION, bodies, statements, opens: "start", closes: { id: "close", second: seconds } }),
    declarations, findings: [], omitted: [],
    acts: statements.flatMap((statement): readonly IStagedAct[] => (statement.type === "group" ? [{ name: statement.id, path: [statement.id], bodies: bodiesOf(statement).filter((body) => moving.has(body)) }] : [])),
    ...(misses === undefined ? {} : { misses }),
  };
}

/** The bodies that a statement names, each once. */
function bodiesOf(statement: IAutoMovieStagingStatement): readonly string[] {
  const named = new Set<string>();
  const read = (value: unknown): void => {
    if (typeof value !== "object" || value === null) return;
    for (const [key, inside] of Object.entries(value))
      if (key === "body" && typeof inside === "string") named.add(inside);
      else if (key === "bodies" && Array.isArray(inside)) for (const body of inside) if (typeof body === "string") named.add(body); else read(body);
      else read(inside);
  };
  read(statement);
  return [...named];
}

function missing(id: string, path: string, value: string, reason: string): IStagedComposition {
  return {
    staging: stagingOf({ id, location: LOCATION, bodies: [], statements: [], opens: "start" }), declarations: [], acts: [], omitted: [id],
    findings: [PlaygroundConstraintRefusal.finding(id, path, value, reason, "Name a staged case of @automovie/motions and a person of the measured population.")],
  };
}

const LOCATION: IAutoMovieCompilerLocation = { file: "gallery/src/playground/package/stageCase.ts", line: 1, column: 1 };
