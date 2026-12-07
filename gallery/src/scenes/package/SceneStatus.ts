import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";

/** Whether a scene has each template and archetype its saved record names. */
export namespace SceneStatus {
  export type Status =
    | { kind: "plays" }
    | { kind: "refused"; until: number }
    | { kind: "waits"; missing: string[] }
    | { kind: "planned" };

  export function of(scene: IScene): Status {
    if (scene.composition === null) return { kind: "planned" };
    const missing: string[] = lacks(scene.composition);
    if (missing.length !== 0) return { kind: "waits", missing };
    return scene.refusedUntil === undefined
      ? { kind: "plays" }
      : { kind: "refused", until: scene.refusedUntil };
  }

  export function computes(status: Status): boolean {
    return status.kind === "plays" || status.kind === "refused";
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
    for (const mutual of composition.mutuals) {
      const binding = MotionInventory.mutual(mutual.name);
      if (binding === undefined)
        missing.add(`the mutual action "${mutual.name}" in @automovie/motions`);
      else binding.actions.forEach(check);
    }
    const exported: Set<string> = new Set(ArchetypeRegistry.rootIds());
    for (const object of composition.objects ?? [])
      if (!exported.has(object.producer))
        missing.add(`the archetype ${object.producer}`);
    return [...missing];
  }
}
