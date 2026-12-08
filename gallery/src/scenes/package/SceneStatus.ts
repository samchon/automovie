import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";

/**
 * Whether a scene plays, is refused until a tracked issue lands, or is only
 * planned, and which templates, mutuals and archetypes a composition names
 * that the packages do not export.
 *
 * A composition naming a missing piece is a broken record, not a state: the
 * gallery's unit suite fails on it and the bake fails when it plays it.
 */
export namespace SceneStatus {
  export type Status =
    | { kind: "plays" }
    | { kind: "refused"; until: number }
    | { kind: "planned" };

  export function of(scene: IScene): Status {
    if (scene.composition === null) return { kind: "planned" };
    return scene.refusedUntil === undefined
      ? { kind: "plays" }
      : { kind: "refused", until: scene.refusedUntil };
  }

  export function lacks(composition: IPlaygroundComposition): string[] {
    const missing: Set<string> = new Set();
    function check(name: string): void {
      if (!MotionInventory.templates.has(name))
        missing.add(MotionInventory.missingAction(name));
    }
    function visit(action: IPlaygroundComposition.IAction): void {
      check(action.name);
      action.over?.forEach(visit);
    }
    for (const performer of composition.performers)
      performer.actions.forEach(visit);
    for (const mutual of composition.mutuals)
      if (MotionInventory.mutual(mutual.name) === undefined)
        missing.add(`the mutual action "${mutual.name}" in @automovie/motions`);
    const exported: Set<string> = new Set(ArchetypeRegistry.rootIds());
    for (const object of composition.objects ?? [])
      if (!exported.has(object.producer))
        missing.add(`the archetype ${object.producer}`);
    return [...missing];
  }
}
