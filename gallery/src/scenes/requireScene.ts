import { SCENES } from "./SCENES";
import type { IScene } from "./structures/IScene";

/**
 * The cataloged scene of an id.
 *
 * @param id The scene's route segment.
 * @returns The scene.
 * @throws When the catalog holds no scene of that id.
 */
export function requireScene(id: string): IScene {
  const found: IScene | undefined = SCENES.find((scene: IScene): boolean => scene.id === id);
  if (found === undefined) throw new Error(`The catalog holds no scene ${id}`);
  return found;
}
