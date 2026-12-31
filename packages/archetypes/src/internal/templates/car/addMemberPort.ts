import type { IAutoMoviePartRef } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { Frame } from "./Frame";
import type { ICarScene } from "./ICarScene";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";

export function addMemberPort(scene: ICarScene, member: string, id: string, frame: Frame): IAutoMoviePartRef {
  scene.framePorts[member] ??= { base: mkPort(identityFrame(), "base") };
  const fp = scene.framePorts[member];
  fp[id] = mkPort(frame, "both");
  const r = AutoMovieArchetypePart.ref(member, id);
  scene.ports[id] = r;
  return r;
}
