import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import { mirrorFrame } from "./mirrorFrame";

/** Reflect the frame of a surface in the contact on which it lies, whose `across` turns back. */
export function mirrorLaidFrame(
  frame: IAutoMovieRigidTransform,
  across: "x" | "z",
): IAutoMovieRigidTransform {
  const origin: IAutoMovieTransform = identity();
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0, [across]: 1 };
  const { translation, rotation }: IAutoMovieTransform = mirrorFrame(
    { ...origin, translation: frame.position, rotation: frame.rotation },
    { point: origin.translation, normal },
    across,
  );
  return { position: translation, rotation };
}
