import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { ICarScene } from "./ICarScene";
import type { Site } from "./Site";

export function addMemberSite(scene: ICarScene, member: string, id: string, site: Site): void {
  scene.frameSites[member] ??= {};
  scene.frameSites[member][id] = site;
  scene.sites[id] = AutoMovieArchetypePart.ref(member, id);
}
