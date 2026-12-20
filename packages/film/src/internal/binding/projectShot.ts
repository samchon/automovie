import type {
  IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieMotionPerformance, IAutoMovieScene, IAutoMovieShot,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

export function projectShot(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"shot">,
): Omit<IBinding, "range"> | null {
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieShot> | undefined =
    context.member("shot", selection.id, selection.scope);
  if (!member) return null;
  const scene: IAutoMovieCompilerSelection<"scene"> =
    findScope(context, "scene", member.field("scene")!.value, eachOwner(selection));
  const stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene> | undefined =
    context.member("scene", scene.id, scene.scope);
  if (!stage) return null;
  const performance: IAutoMovieCompilerSelection<"performance"> =
    findScope(context, "performance", stage.field("performance")!.value, eachOwner(scene));
  const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieMotionPerformance> | undefined =
    context.member("performance", performance.id, performance.scope);
  if (!source) return null;
  const environment: IAutoMovieCompilerQueryContext.IData<IAutoMovieMotionPerformance["environment"]> =
    source.field("environment")?.value;
  const performers: string[] = [];
  const props: string[] = [];
  for (const performer of source.field("performers")!.value) performers.push(performer.id);
  for (const prop of source.field("props")?.value ?? []) props.push(prop.id);
  return {
    selection, scene, sceneName: stage.field("name")!.value, performance, performers, props,
    environment: environment ? findScope(context, "environment", environment, eachOwner(performance)) : null,
    shot: {
      type: "shot", id: selection.id, name: member.field("name")!.value,
      source: member.field("source")!.value, subjects: member.field("subjects")!.value,
      editorialMarkers: member.field("editorialMarkers")?.value ?? [],
      practicalSurfaces: member.field("practicalSurfaces")?.value ?? [],
      surfaceGraphics: member.field("surfaceGraphics")?.value ?? [],
      fonts: member.field("fonts")?.value ?? [],
      flames: member.field("flames")?.value ?? [],
      events: member.field("events")?.value ?? [], placement: member.field("placement")!.value,
      solve: member.field("solve")!.value, lens: member.field("lens")!.value,
      focus: member.field("focus")!.value, exposure: member.field("exposure")!.value,
      clearance: member.field("clearance")!.value, lightSet: member.field("lightSet")!.value,
    },
  };
}
