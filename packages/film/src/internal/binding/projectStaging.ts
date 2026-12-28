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
const STRUCTURAL: Readonly<Record<string, true>> = {
  rig: true,
  environment: true,
  staging: true,
  scene: true,
  shot: true,
  sequence: true,
};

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
): Pick<IBinding.IProjected, "staging" | "models"> {
  if (clockOnly)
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
  for (const { id, rig, replaces: placement } of member.field(
    "bodies",
  )!.value) {
    if (isDrawn(rig))
      models.push({ id, selection: findScope(context, rig.target, rig, eachOwner(selection)) });
    if (placement) replaces.set(id, placement);
    else if (
      rig.type === "reference" &&
      rig.target === "environment" &&
      rig.id === environment?.id
    )
      grounds.add(id);
  }
  return {
    models,
    staging: {
      selection,
      replaces,
      grounds,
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
    !(rig.target in STRUCTURAL)
  );
}
