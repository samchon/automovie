import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { Frame } from "./Frame";
import type { ICarScene } from "./ICarScene";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";

export function addFixedLeaf(
  scene: ICarScene,
  onFrame: string,
  name: string,
  frame: Frame,
  leaf: IAutoMoviePartLeaf,
  drawingKey?: string,
): string {
  const portName = `m_${name}`;
  scene.framePorts[onFrame] ??= { base: mkPort(identityFrame(), "both") };
  const fp = scene.framePorts[onFrame];
  fp[portName] = mkPort(frame, "support");
  const drawn = drawingKey !== undefined ? scene.drawings?.[drawingKey] : undefined;
  scene.uses[name] = AutoMovieArchetypePart.use(
    drawn === undefined ? leaf : { ...leaf, drawing: drawn },
  );
  scene.joins[name] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref(onFrame, portName),
    AutoMovieArchetypePart.ref(name, "base"),
  );
  return name;
}
