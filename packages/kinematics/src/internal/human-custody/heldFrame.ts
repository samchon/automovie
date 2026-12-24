import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { Rigs } from "../performance/retainedRigs";
import type { IHold } from "./IHold";
import { gripFrame } from "./gripFrame";

export function heldFrame(
  hold: IHold,
  owner: Reader.ISubject,
  second: number,
  rigs: Rigs,
): Frame | null {
  const path = hold.paths.at(-1);
  if (path) return path.start <= second ? path.at(second, owner) : null;
  const grip = hold.grips[0]!;
  const hand: Frame | null = gripFrame(rigs, owner, grip.side);
  return hand ? Rigid.prepareParent(grip.local)(hand) : null;
}
