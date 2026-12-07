import type {
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieSoftCollider,
} from "@automovie/interface";

import type { SoftBodyCapsuleReaction } from "./SoftBodyCapsuleReaction";
import type {
  SoftBodyCapsuleSpatialReaction,
} from "./SoftBodyCapsuleSpatialReaction";
import type { SoftBodyContactProjection } from "./SoftBodyContactProjection";
import type { SoftBodyEscape } from "./SoftBodyEscape";
import { prepareEscapeBox } from "./prepareEscapeBox";
import { prepareEscapeCapsule } from "./prepareEscapeCapsule";
import { prepareEscapePlane } from "./prepareEscapePlane";
import { prepareEscapeSphere } from "./prepareEscapeSphere";

/**
 * Prepare the static colliders' escapes once, then bind each step's resolved
 * capsules into one contact projection.
 */
export function prepareSoftBodyContactProjection(
  colliders: readonly IAutoMovieSoftCollider[],
): (
  capsules: readonly IAutoMovieSoftBodyResolvedCapsule[] | null,
  react?: SoftBodyCapsuleReaction,
  reactSpatial?: SoftBodyCapsuleSpatialReaction,
) => SoftBodyContactProjection {
  const still: SoftBodyEscape[] = colliders.flatMap(
    (collider: IAutoMovieSoftCollider): SoftBodyEscape[] =>
      collider.kind === "plane"
        ? [prepareEscapePlane(collider)]
        : collider.kind === "sphere"
          ? [prepareEscapeSphere(collider)]
          : collider.kind === "box"
            ? [prepareEscapeBox(collider)]
            : [],
  );
  const stillOnly: SoftBodyContactProjection = (
    predicted,
    particle,
    contacts,
  ): number => {
    const base: number = particle * 3;
    let total: number = contacts;
    for (const escape of still) {
      const wasX: number = predicted[base];
      const wasY: number = predicted[base + 1];
      const wasZ: number = predicted[base + 2];
      escape(predicted, base);
      if (
        predicted[base] !== wasX ||
        predicted[base + 1] !== wasY ||
        predicted[base + 2] !== wasZ
      )
        ++total;
    }
    return total;
  };
  return (capsules, react, reactSpatial): SoftBodyContactProjection => {
    if (capsules === null || capsules.length === 0) return stillOnly;
    const capsuleEscapes: SoftBodyEscape[] = capsules.map(
      (capsule): SoftBodyEscape =>
        prepareEscapeCapsule(capsule, react, reactSpatial),
    );
    return (predicted, particle, contacts): number => {
      const base: number = particle * 3;
      let total: number = stillOnly(predicted, particle, contacts);
      for (const escape of capsuleEscapes) {
        const wasX: number = predicted[base];
        const wasY: number = predicted[base + 1];
        const wasZ: number = predicted[base + 2];
        escape(predicted, base);
        if (
          predicted[base] !== wasX ||
          predicted[base + 1] !== wasY ||
          predicted[base + 2] !== wasZ
        )
          ++total;
      }
      return total;
    };
  };
}
