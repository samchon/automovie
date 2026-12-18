import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentPlace,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";

import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { declareRigidFrame } from "./declareRigidFrame";

/**
 * Compile a recipe's items as the entries of one declaration.
 *
 * A refused item leaves the others usable, as in `createEnvironment` of automovie
 * `aae68a6b2c` (`environment-assembly/createEnvironment.ts`): the compiler runs
 * again without the items that its findings name, and what stood on one of them
 * goes with it and is not reported again.
 *
 * @param recipe Named items, optional seed and optional rigid world frame.
 * @returns The environment, or every finding with the environment of the items
 *   that stand without the refused ones.
 */
export function composeEnvironment(
  recipe: IAutoMovieEnvironmentRecipe,
): IAutoMovieResult<
  IAutoMovieEnvironment,
  IAutoMovieError,
  IAutoMovieEnvironment | null
> {
  const { id, seed, frame, items } = recipe;
  const root: ReturnType<typeof declareRigidFrame> | null =
    frame === undefined ? null : declareRigidFrame(id, "frame", frame);
  if (root !== null && !root.success) return root;

  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const refused: Set<string> = new Set();
  let entries: IAutoMovieEnvironmentEntry[] = [];
  for (const [key, item] of Object.entries(items)) {
    const content: ReturnType<IAutoMovieEnvironmentItem["use"]> = item.use(
      seed === undefined ? undefined : deriveArchetypeSeed(seed, `${id}/${key}`),
    );
    warnings.push(...(content.warnings ?? []));
    if (!content.success) {
      errors.push(...content.errors);
      refused.add(key);
    } else if (content.value.type === "passage")
      entries.push({ id: key, content: content.value });
    else
      entries.push({ id: key, content: content.value, place: placeItem(item) });
  }

  const compile: typeof AutoMovieCoreEnvironmentCompiler.compile =
    AutoMovieCoreEnvironmentCompiler.prepare();
  while (entries.length !== 0 || refused.size === 0) {
    const result: IAutoMovieResult<
      IAutoMovieCompiledEnvironment,
      IAutoMovieError,
      null
    > = compile({
      id,
      ...(seed === undefined ? {} : { seed }),
      ...(root === null ? {} : { frame: root.value }),
      entries,
    });
    if (result.success) {
      warnings.push(...(result.warnings ?? []));
      return errors.length === 0
        ? { success: true, value: result.value, warnings }
        : { success: false, value: result.value, errors, warnings };
    }
    const named: Set<string> = new Set();
    let nameless: boolean = false;
    for (const error of result.errors) {
      const entry: string | null = findEntry(entries, error.path);
      if (entry === null) nameless = true;
      else named.add(entry);
      if (!followsRefusal(refused, error)) errors.push(error);
    }
    if (nameless) break;
    for (const key of named) refused.add(key);
    entries = entries.filter((entry): boolean => !named.has(entry.id));
  }
  return { success: false, value: null, errors, warnings };
}

function placeItem({
  at,
  rotation,
}: IAutoMovieEnvironmentItem): IAutoMovieEnvironmentPlace {
  return {
    ...(at === undefined
      ? {}
      : at.anchor === undefined
        ? { offset: { x: at.x, y: at.y, z: at.z } }
        : {
            on: at.anchor,
            ...(at.offset === undefined ? {} : { offset: at.offset }),
          }),
    ...(rotation === undefined ? {} : { turn: rotation }),
  };
}

/** The entry that a finding's path names, or `null`. */
function findEntry(
  entries: readonly IAutoMovieEnvironmentEntry[],
  path: string,
): string | null {
  // An id may hold a point, so the longest one that fits is the entry.
  return entries.reduce((found: string | null, { id }): string | null => {
    const own: string = `entries.${id}`;
    return (path === own || path.startsWith(`${own}.`)) &&
      (found === null || id.length > found.length)
      ? id
      : found;
  }, null);
}

/** Whether a finding only says that an anchor of a refused item is missing. */
function followsRefusal(
  refused: ReadonlySet<string>,
  error: IAutoMovieError,
): boolean {
  return (
    error.domain === "archetype" &&
    error.kind === "affordance" &&
    typeof error.value === "string" &&
    refused.has(error.value.split("/", 1)[0]!)
  );
}
