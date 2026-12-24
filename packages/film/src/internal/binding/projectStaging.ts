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

/** Every family of declaration whose picture a body can have. */
const DRAWN: { readonly [Family in IBinding.Subject]: true } =
  {
    human: true,
    skin: true,
    model: true,
    "supplied-model": true,
    dressing: true,
  };

/**
 * Read the bodies of a staging as the subjects of a shot.
 *
 * All bodies are one list, because no reader asks whether a body is an actor. A
 * body that states its rig in place, or names a rig alone, has no picture.
 */
export function projectStaging(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"staging">,
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging>,
): Pick<IBinding, "staging" | "performers" | "props" | "models"> {
  const performers: string[] = [];
  const models: IBinding["models"][number][] = [];
  const replaces: Map<string, IAutoMovieStagingBody.IPlacement> = new Map();
  for (const { id, rig, replaces: placement } of member.field(
    "bodies",
  )!.value) {
    performers.push(id);
    if (isDrawn(rig))
      models.push({ id, selection: findScope(context, rig.target, rig, eachOwner(selection)) });
    if (placement) replaces.set(id, placement);
  }
  return {
    performers,
    props: [],
    models,
    staging: {
      selection,
      replaces,
      tolerance: member.field("tolerance")!.value,
    },
  };
}

function isDrawn(
  rig: { readonly type: string; readonly target?: string }
): rig is IAutoMovieCompilerReference<IBinding.Subject> {
  return rig.type === "reference" &&
    rig.target !== undefined &&
    rig.target in DRAWN;
}
