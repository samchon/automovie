import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { carryMotion } from "../frame-moving/carryMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { restMotion } from "../frame-moving/restMotion";
import type { IPasses } from "../leg-solving/IPasses";
import type { IHung } from "./IHung";
import { placeBearer } from "./placeBearer";

/**
 * Let a body that hangs on a link go along with it before its own place is searched.
 *
 * The parts are solved one after the other, so its bearer stands already where this second wants it. From its
 * old place the body would have the whole way of the bearer to go. A free turn costs little beside a way that is
 * long for the size of the body, so it would also turn on that way, although nothing asks for it.
 *
 * Only a root without open joints goes along. Others share the way between their joints and their root.
 *
 * @param pose Every body, with the bearer where it is now.
 * @param unknowns What is searched next.
 * @returns The same pose where nothing hangs or no bearer has gone anywhere.
 */
export function goAlong(
  staging: Pick<IAutoMovieResolvedStaging, "bodies">,
  sweepTree: IPasses["sweepTree"],
  pose: IAutoMovieResolvedPose,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  hung: readonly IHung[],
): IAutoMovieResolvedPose {
  let moved: IAutoMovieResolvedPose = pose;
  for (const { body, on, from } of hung) {
    if (
      !unknowns.some((one) => one.body === body && one.root && one.coordinates.length === 0)
    )
      continue;
    const before: IAutoMovieRigidTransform | null = placeBearer(
      staging,
      sweepTree,
      from,
      on,
    );
    const now: IAutoMovieRigidTransform | null = placeBearer(
      staging,
      sweepTree,
      moved,
      on,
    );
    const had: IAutoMovieResolvedPose.IBody | undefined = from.bodies.find(
      (one) => one.body === body,
    );
    if (
      before === null ||
      now === null ||
      had === undefined ||
      isSame(before, now, had, moved)
    )
      continue;
    const { at: root } = carryMotion(
      restMotion(now),
      restMotion(relativeTo(before, had.root)),
    );
    moved =
      { bodies: moved.bodies.map((one) => (one.body === body ? { ...one, root } : one)) };
  }
  return moved;
}

/** Whether neither the bearer nor the body stands elsewhere than when it hung there last. */
function isSame(
  before: IAutoMovieRigidTransform,
  now: IAutoMovieRigidTransform,
  had: IAutoMovieResolvedPose.IBody,
  { bodies }: IAutoMovieResolvedPose,
): boolean {
  const { root } = bodies.find((one) => one.body === had.body)!;
  return [[before, now], [had.root, root]].every(([a, b]) =>
    (["x", "y", "z"] as const).every((axis) => a!.position[axis] === b!.position[axis]) &&
    (["x", "y", "z", "w"] as const).every((axis) => a!.rotation[axis] === b!.rotation[axis]));
}
