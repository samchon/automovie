import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IJointedBuild } from "./IJointedBuild";
import { jointedCopies } from "./jointedCopies";

/**
 * What carries each copy of a part: the joint of its own side, or the one in the
 * middle that has the name.
 *
 * @param build What the animal is made of.
 * @param attachments Joints supplied by another component, such as a wing.
 * @returns For a copy, its joint, `null` for the root, or `undefined` when the
 *   part names a joint that the build does not have.
 */
export function jointedCarrier(
  build: IAutoMovieModelDeclaration.IBind<IJointedBuild, never>,
  attachments: readonly string[] = [],
): (part: IJointedBuild.IPart, prefix: string) => string | null | undefined {
  const named: ReadonlySet<string> = new Set([
    ...attachments,
    ...build.bodies.flatMap(({ joint, paired }) =>
      joint === undefined
        ? []
        : jointedCopies({ paired }).map(({ prefix }) => `${prefix}${joint.id}`),
    ),
    ...build.limbs.flatMap((limb) =>
      jointedCopies(limb).flatMap(({ prefix }) =>
        limb.points
          .slice(1)
          .map((_, index) => `${prefix}${limb.id}Joint${index + 1}`),
      ),
    ),
  ]);
  return (part, prefix) =>
    part.rides === undefined
      ? null
      : [`${prefix}${part.rides}`, part.rides].find((id) => named.has(id));
}
