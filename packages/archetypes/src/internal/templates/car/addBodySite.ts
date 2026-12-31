import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { ICarScene } from "./ICarScene";
import type { Site } from "./Site";

export function addBodySite(scene: ICarScene, id: string, site: Site): void {
  scene.frameSites.body![id] = site;
  scene.sites[id] = AutoMovieArchetypePart.ref("body", id);
}
