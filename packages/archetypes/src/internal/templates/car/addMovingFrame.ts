import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { E } from "./E";
import type { Frame } from "./Frame";
import type { ICarScene } from "./ICarScene";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";

export function addMovingFrame(
  scene: ICarScene,
  onFrame: string,
  name: string,
  jointType: "hinge" | "slide",
  frame: Frame,
  range: readonly [E, E] | "endless",
  options?: {
    readonly home?: E;
    readonly drive?: "follower";
    readonly publishControl?: boolean;
    readonly controlWhen?: IAutoMovieModelDeclaration.IOccurrence["when"];
    readonly joinWhen?: IAutoMovieModelDeclaration.IOccurrence["when"];
  },
): string {
  scene.framePorts[onFrame] ??= { base: mkPort(identityFrame(), "both") };
  const fp = scene.framePorts[onFrame];
  const parentPort = `j_${name}`;
  fp[parentPort] = mkPort(frame, "support");
  scene.framePorts[name] ??= { base: mkPort(identityFrame(), "base") };
  scene.frameSites[name] ??= {};
  const from = AutoMovieArchetypePart.ref(onFrame, parentPort);
  const to = AutoMovieArchetypePart.ref(name, "base");
  const axisOptions = {
    home: options?.home ?? 0,
    ...(options?.drive === undefined ? {} : { drive: options.drive }),
    ...(options?.joinWhen === undefined ? {} : { when: options.joinWhen }),
  };
  scene.joins[name] = jointType === "hinge"
    ? AutoMovieArchetypePart.hinge(from, to, range, axisOptions)
    : AutoMovieArchetypePart.slide(from, to, range as Exclude<typeof range, "endless">, axisOptions);
  if (options?.publishControl !== false) {
    scene.controls[name] = {
      joint: name,
      ...(options?.controlWhen === undefined ? {} : { when: options.controlWhen }),
    };
  }
  return name;
}
