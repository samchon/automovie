import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { MotionInventory } from "../../motions/package/MotionInventory";
import { stagedCases } from "../../playground/package/stagedCases";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";

/**
 * Whether a scene plays or is only planned, and what a record names that the
 * packages do not ship.
 *
 * A composition naming a missing piece is a broken record, not a state: the
 * gallery's unit suite fails on it. A scene that needs an unshipped piece is
 * planned and names the issue it waits on.
 */
export namespace SceneStatus {
  export type Status = IPlayable | IPlanned;

  /** An issue as the GitHub API returns it, by the fields a planned scene's dependency reads. */
  export interface IIssue {
    /** `open` or `closed`. */
    state: string;

    /** Present when the number is a pull request's. */
    pull_request?: object;
  }

  export function of(scene: IScene): Status {
    return scene.parts === undefined && scene.composition === null ? { kind: "planned" } : { kind: "plays" };
  }

  /**
   * The templates, mutuals and archetypes a composition names that the
   * packages do not export.
   *
   * @param composition The composition.
   * @returns One line per missing piece.
   */
  export function lacks(composition: IPlaygroundComposition): string[] {
    return [
      ...unbound(composition).map(MotionInventory.missingAction),
      ...unshipped(composition),
    ];
  }

  /**
   * What a scene record states against its own status: a scene that names a piece
   * the packages do not ship or publishes no take, or a planned scene that
   * publishes a take or names no issue it waits on.
   *
   * @param scene The scene record.
   * @returns One line per flaw.
   */
  export function flaws(scene: IScene): string[] {
    const found: string[] = [];
    if (of(scene).kind === "planned") {
      if (scene.takes.length !== 0) found.push("a planned scene cannot publish a take");
      if (scene.needs.length === 0) found.push("a planned scene needs a tracked limit");
      return found;
    }
    if (scene.takes.length === 0) found.push("a composed scene must publish at least one take");
    if (scene.composition !== null) found.push(...lacks(scene.composition));
    for (const { plays } of scene.parts ?? [])
      if (plays.type === "case" && !stagedCases().has(plays.name)) found.push(`no staged case has the name "${plays.name}"`);
    return found;
  }

  /**
   * Why a declared dependency tracks nothing, or null when its number is an
   * open issue.
   *
   * @param issue The dependency's number.
   * @param found What the repository holds under it.
   * @returns The reason, or null for an open issue.
   */
  export function untracked(issue: number, found: IIssue): string | null {
    if (found.pull_request !== undefined) return `#${issue} is a pull request`;
    return found.state === "open" ? null : `#${issue} is ${found.state}`;
  }

  /**
   * The names of the actions a composition calls that the inventory does not
   * bind, each once: nested `over` actions included, and the law each role of
   * a shipped mutual acts with, as the playground selects it.
   *
   * @param composition The composition.
   * @returns The unbound names.
   */
  function unbound(composition: IPlaygroundComposition): string[] {
    const names: Set<string> = new Set();
    function visit(action: IPlaygroundComposition.IAction): void {
      if (!MotionInventory.templates.has(action.name)) names.add(action.name);
      action.over?.forEach(visit);
    }
    for (const performer of composition.performers)
      performer.actions.forEach(visit);
    for (const mutual of composition.mutuals) {
      const binding = MotionInventory.mutual(mutual.name);
      for (const law of binding?.laws ?? []) {
        if (!MotionInventory.templates.has(law)) names.add(law);
      }
    }
    return [...names];
  }

  /** The mutuals and archetypes a composition names that are not exported. */
  function unshipped(composition: IPlaygroundComposition): string[] {
    const missing: Set<string> = new Set();
    for (const mutual of composition.mutuals)
      if (MotionInventory.mutual(mutual.name) === undefined)
        missing.add(`the mutual action "${mutual.name}" in @automovie/motions`);
    const exported: Set<string> = new Set(ArchetypeRegistry.rootIds());
    for (const object of composition.objects ?? [])
      if (!exported.has(object.producer))
        missing.add(`the archetype ${object.producer}`);
    return [...missing];
  }

  interface IPlayable {
    kind: "plays";
  }

  interface IPlanned {
    kind: "planned";
  }
}
