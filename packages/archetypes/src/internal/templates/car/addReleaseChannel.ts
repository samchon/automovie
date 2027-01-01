import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import type { ICarScene } from "./ICarScene";

export function addReleaseChannel(scene: ICarScene, id: string): void {
  scene.channels.push(AutoMovieArchetypeCoupling.release(id));
  scene.controls[id] = { channel: id };
}
