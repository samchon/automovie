import type { IAutoMovieTransform } from "@automovie/interface";

import { identity } from "../../rigid-transforms/transform/identity";
import { of } from "../../rigid-transforms/transform/of";
import { identity as unturned } from "../../rotation/quaternion/identity";
import type { ILiftPlan } from "./ILiftPlan";

/**
 * The anchors that a stop gives, from its floor at the car's sill: its own, its
 * landing's, its call plate's, and the car's where the car rests.
 *
 * @param id The stop's id.
 * @param plan The lift.
 */
export function anchorLiftStop(
  id: string,
  { content: { rest }, car, call, end }: ILiftPlan,
): Map<string, IAutoMovieTransform> {
  const anchors: Map<string, IAutoMovieTransform> = new Map([
    [id, identity()],
    [`${id}/approach`, of({ x: 0, y: 0, z: end }, unturned())],
  ]);
  if (call !== null) anchors.set(`${id}/call`, call.press);
  if (id === rest.stop)
    for (const [site, frame] of car.sites(rest.doors))
      anchors.set(`cab/${site}`, frame);
  return anchors;
}
