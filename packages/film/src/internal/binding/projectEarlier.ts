import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSelection,
  IAutoMovieScene,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

type IMissing = IAutoMovieCompilerRegistry.IRelative<"edit">;

/**
 * Read which scenes went before a scene, the nearest one first.
 *
 * A scene that does not exist, or that would go on from itself, ends the row. The
 * scene before it then begins as it is declared, and that is told.
 *
 * @param missing Tells that a declaration does not exist in its scope.
 */
export function projectEarlier(
  context: IAutoMovieCompilerQueryContext,
  scene: IAutoMovieCompilerSelection<"scene">,
  current: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>,
  missing: (
    target: IAutoMovieCompilerSelection<"scene" | "staging">,
    segments: readonly string[],
    instead: string,
  ) => IMissing,
): { readonly before: IBinding["before"]; readonly errors: readonly IMissing[] } {
  const instead: string = " The scene that goes on from it begins as it is declared.";
  const before: IBinding.IEarlier[] = [];
  const passed: Set<string> = new Set([JSON.stringify(eachOwner(scene))]);
  let later: IAutoMovieCompilerSelection<"scene"> = scene;
  let stage = current;
  const segments: string[] = ["scene"];
  function end(error: IMissing): ReturnType<typeof projectEarlier> {
    return { before, errors: [error] };
  }
  for (;;) {
    const continues:
      | IAutoMovieCompilerQueryContext.IData<IAutoMovieScene["continues"]>
      | undefined = stage.field("continues")?.value;
    if (!continues) return { before, errors: [] };
    segments.push("continues", "scene");
    const earlier: IAutoMovieCompilerSelection<"scene"> = findScope(
      context,
      "scene",
      continues.scene,
      eachOwner(later),
    );
    const key: string = JSON.stringify(eachOwner(earlier));
    if (passed.has(key))
      return end({
        domain: "compiler",
        producer: "film.bind",
        kind: "edit",
        severity: "error",
        segments,
        path: "",
        value: earlier.id,
        sources: [],
        iterations: [],
        expected: "A scene that does not go on from this one",
        reason: "The scenes go on from one another in a ring." + instead,
        fix: "Leave `continues` out of the scene that comes first.",
      });
    passed.add(key);
    const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene> | undefined =
      context.member("scene", earlier.id, earlier.scope);
    if (!member) return end(missing(earlier, segments, instead));
    const staging: IAutoMovieCompilerSelection<"staging"> = findScope(
      context,
      "staging",
      member.field("staging")!.value,
      eachOwner(earlier),
    );
    if (!context.member("staging", staging.id, staging.scope))
      return end(missing(staging, [...segments, "staging"], instead));
    before.push({ scene: earlier, staging, at: continues.at });
    stage = member;
    later = earlier;
  }
}
