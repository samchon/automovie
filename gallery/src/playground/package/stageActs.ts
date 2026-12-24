import type {
  IAutoMovieCompilerLocation,
  IAutoMovieError,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import * as motions from "@automovie/motions";

import type { IPlaygroundStaging } from "../structures/IPlaygroundStaging";
import type { IStagedAct } from "../structures/IStagedAct";
import type { IStagedComposition } from "../structures/IStagedComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

/**
 * Call the builder of each act and keep the groups that they return.
 *
 * Builders are found by the names under which `@automovie/motions` exports them, so a new one
 * needs no line here. An act whose builder is unknown or refuses its props is left out with a
 * finding. The others stay, and an act that would have followed it follows the one before.
 *
 * @param begin The moment at which the staging begins.
 */
export function stageActs(
  acts: readonly IPlaygroundStaging.IAct[],
  begin: IAutoMovieInstantReference,
  location: IAutoMovieCompilerLocation,
): stageActs.IActs {
  const groups: IAutoMovieStagingGroup[] = [];
  const staged: IStagedAct[] = [];
  const findings: IAutoMovieError[] = [];
  const omitted: string[] = [];
  for (const act of acts) {
    const { id, name, bodies } = act;
    const before = staged.filter((other) => other.bodies.some((body) => bodies.includes(body))).at(-1);
    const from: IAutoMovieInstantReference = act.from ??
      (before === undefined ? begin : { type: "instant", id: `${before.path.join("/")}/end` });
    const result = call(act, from, location);
    if (typeof result === "string") {
      omitted.push(id);
      findings.push(PlaygroundConstraintRefusal.finding(
        id, "name", name, result, "Name a public builder of a staged act and state what it takes.",
      ));
      continue;
    }
    groups.push(result);
    staged.push({ name, path: [result.id], bodies });
  }
  return { groups, acts: staged, findings, omitted };
}
export namespace stageActs {
  /** The groups, how they are called and what is wrong with the others. */
  export interface IActs extends Pick<IStagedComposition, "acts" | "findings" | "omitted"> {
    readonly groups: readonly IAutoMovieStagingGroup[];
  }
}

/** The group of an act, or why there is none. */
function call(
  { id, name, until, props }: IPlaygroundStaging.IAct,
  from: IAutoMovieInstantReference,
  location: IAutoMovieCompilerLocation,
): IAutoMovieStagingGroup | string {
  const build: unknown = name.split(".").reduce<unknown>(
    (owner, key) => typeof owner === "object" && owner !== null && Object.hasOwn(owner, key) ? Reflect.get(owner, key) : undefined,
    motions,
  );
  if (typeof build !== "function") return `@automovie/motions exports no builder ${name}.`;
  try {
    const group: unknown = Reflect.apply(build, undefined, [{ ...props, id, location, from, ...(until === undefined ? {} : { until }) }]);
    return isGroup(group) ? group : `${name} returns no group of statements.`;
  } catch (error) {
    return `${name} refuses what it is given: ${error instanceof Error ? error.message : String(error)}`;
  }
}

function isGroup(value: unknown): value is IAutoMovieStagingGroup {
  return typeof value === "object" && value !== null && "type" in value && value.type === "group" && "statements" in value;
}
