import type {
  IAutoMovieContactReceipt,
  IAutoMoviePerformanceMode,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type {
  AutoMovieCoreXpbdWorld,
} from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { scale } from "../vectors/vector3";
import { prepareRecordPhysicalContact } from "./prepareRecordPhysicalContact";

export function prepareCollectPhysicalContacts(
  world: AutoMovieCoreXpbdWorld,
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieCorePhysicalBinding,
  record = prepareRecordPhysicalContact(bound.colliders),
): (
  t: number,
  contacts: IAutoMovieContactReceipt[],
  active: IAutoMovieContactReceipt[],
  found: IAutoMovieContactReceipt[],
) => void {
  const dt: number = 1 / input.rate;
  // The exaggeration of each collider's body, by the collider's handle.
  const gains: readonly (number | undefined)[] = bound.colliders.map(
    (
      identity: IAutoMovieContactReceipt["a"] | undefined,
    ): number | undefined => {
      const policy: IAutoMoviePerformanceMode | undefined = input.bodies.find(
        (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
          candidate.id === identity?.body,
      )?.mode;
      return policy?.kind === "exaggerated" ? policy.impulse - 1 : undefined;
    },
  );
  return (
    t: number,
    contacts: IAutoMovieContactReceipt[],
    active: IAutoMovieContactReceipt[],
    found: IAutoMovieContactReceipt[],
  ): void => {
    for (const manifold of world.manifolds()) {
      const a: IAutoMovieContactReceipt["a"] | undefined = bound.colliders[
        manifold.a.handle
      ];
      const b: IAutoMovieContactReceipt["a"] | undefined = bound.colliders[
        manifold.b.handle
      ];
      if (!a || !b || a.body === b.body || manifold.points.length === 0)
        continue;
      let impulse: number = 0;
      let separation: number = Infinity;
      for (const point of manifold.points) {
        impulse += point.impulse;
        separation = Math.min(separation, point.separation);
      }
      if (impulse <= 0 || separation > 0) continue;
      const point: IAutoMovieVector3 = manifold.points[0]!.point;
      const normal: IAutoMovieVector3 = manifold.normal;
      record(manifold.a.handle, manifold.b.handle, {
        time: t,
        dt,
        point,
        normal,
        impulse,
        separation,
        contacts,
        active,
        found,
      });

      // The first collider took -impulse along the normal, the second +impulse.
      for (const [collider, sign] of [
        [manifold.a, -1],
        [manifold.b, 1],
      ] as const) {
        const gain: number | undefined = gains[collider.handle];
        if (gain === undefined) continue;
        const extra: number = sign * impulse * gain;
        collider
          .parent()
          .applyImpulseAtPoint(
            scale(normal, extra),
            point,
          );
      }
    }
  };
}
