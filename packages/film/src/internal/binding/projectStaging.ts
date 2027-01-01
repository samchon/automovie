import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerReference,
  IAutoMovieCompilerSelection,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

/** Structural non-model declaration kinds that carry no body picture. */
const STRUCTURAL: ReadonlySet<string> = new Set([
  "rig",
  "environment",
  "staging",
  "scene",
  "shot",
  "sequence",
]);

function sameEnvironmentSelection(
  a: IAutoMovieCompilerSelection<"environment">,
  b: IAutoMovieCompilerSelection<"environment">,
): boolean {
  if (a.id !== b.id) return false;
  const scopeA = a.scope ?? [];
  const scopeB = b.scope ?? [];
  if (scopeA.length !== scopeB.length) return false;
  for (let i: number = 0; i < scopeA.length; ++i) {
    if (scopeA[i]!.type !== scopeB[i]!.type || scopeA[i]!.id !== scopeB[i]!.id) {
      return false;
    }
  }
  return true;
}

/**
 * Read the bodies of a staging as the subjects of a shot.
 *
 * All bodies are one list, because no reader asks whether a body is an actor. A
 * body that states its rig in place, or names a rig alone, has no picture.
 *
 * @param environment The environment of the scene, or null when it has none.
 */
export function projectStaging(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"staging">,
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging>,
  environment: IBinding["environment"],
  clockOnly: boolean = false,
  eventFacts: boolean = false,
): Pick<IBinding.IProjected, "staging" | "models"> {
  if (clockOnly && !eventFacts)
    return {
      models: [],
      staging: {
        selection,
        replaces: new Map(),
        grounds: new Set(),
        tolerance: member.field("tolerance")!.value,
      },
    };
  const models: IBinding["models"][number][] = [];
  const replaces: Map<string, IAutoMovieStagingBody.IPlacement> = new Map();
  const grounds: Set<string> = new Set();
  let shadowedGround = false;
  for (const { id, rig, replaces: placement } of member.field(
    "bodies",
  )!.value) {
    if (id === environment?.id) shadowedGround = true;
    if (!clockOnly && isDrawn(rig))
      models.push({ id, selection: findScope(context, rig.target, rig, eachOwner(selection)) });
    if (placement) {
      if (!replaces.has(id)) replaces.set(id, placement);
    }
    else if (
      rig.type === "reference" &&
      rig.target === "environment" &&
      environment !== null &&
      sameEnvironmentSelection(
        findScope(context, "environment", rig, eachOwner(selection)),
        environment,
      )
    )
      grounds.add(id);
  }
  return {
    models,
    staging: {
      selection,
      replaces,
      grounds,
      ...(shadowedGround && !grounds.size ? { shadowedGround } : {}),
      tolerance: member.field("tolerance")!.value,
    },
  };
}

function isDrawn(
  rig: { readonly type: string; readonly target?: string },
): rig is IAutoMovieCompilerReference<IBinding.Subject> {
  return (
    rig.type === "reference" &&
    rig.target !== undefined &&
    !STRUCTURAL.has(rig.target)
  );
}
