import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IScene } from "./structures/IScene";
import type { IScenePart } from "./structures/IScenePart";

/**
 * Applies a take to a scene's composition: the composition with the take's
 * seed, bodies and skill in place of the scene's own.
 */
export namespace SceneTake {
  /** The parts of a scene as the bodies of a take play them. */
  export function cast(parts: readonly IScenePart[], { bodies = {} }: Pick<IScene.ITake, "bodies">): readonly IScenePart[] {
    return parts.map((part): IScenePart => {
      const { plays } = part;
      if (plays.type === "case") {
        const person = bodies[part.player ?? part.id];
        return typeof person === "string" ? { ...part, plays: { ...plays, person } } : part;
      }
      const performers = plays.composition.performers.map((performer) => ({ ...performer, body: bodies[performer.subject] ?? performer.body }));
      return { ...part, plays: { ...plays, composition: { ...plays.composition, performers } } };
    });
  }

  /**
   * The composition a take performs.
   *
   * @param composition The scene's composition.
   * @param take The take.
   * @returns A new composition; the scene's is left as it was.
   */
  export function apply(
    composition: IPlaygroundComposition,
    take: IScene.ITake,
  ): IPlaygroundComposition {
    const next: IPlaygroundComposition = structuredClone(take.staging ?? composition);
    if (take.seed !== undefined) next.seed = take.seed;
    for (const performer of next.performers) {
      const body: IPlaygroundComposition.Body | undefined = take.bodies?.[performer.subject];
      if (body !== undefined) performer.body = body;
      const level: IPlaygroundComposition.Proficiency | undefined =
        take.proficiency?.[performer.subject];
      if (level !== undefined) performer.proficiency = level;
    }
    return next;
  }
}
