import {
  AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeTowedCartDriver } from "../../vehicles/AutoMovieArchetypeTowedCartDriver";

/**
 * Bind a towed cart's driver to its placement, footboard, seat and driving
 * lines.
 */
export function prepareDriverTowedCartDriverArchetype(
  cart: AutoMovieArchetype<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  ride: AutoMovieArchetypeRide.ITowedRide<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
): AutoMovieArchetypeTowedCartDriver.IPrepared {
  const contacts: Map<string, AutoMovieArchetypeCart.Affordance> = new Map();
  for (const affordance of cart.affordances) contacts.set(affordance.id, affordance.id);
  function lineOf(id: string): string | undefined {
    if (id === "leftLineGrip") return "line-left";
    if (id === "rightLineGrip") return "line-right";
    return undefined;
  }
  const playback: IAutoMovieMotionPlayback<AutoMovieEngineRigidCarrierSample.IRead> =
    {
      sample: (t: number): AutoMovieEngineRigidCarrierSample.IRead => {
        const current: AutoMovieArchetypeRide.ITowedSample<AutoMovieArchetypeCart.Affordance> =
          ride.geometry(t);
        const frame: IAutoMovieRigidTransform = {
          position: current.placement.translation,
          rotation: current.placement.rotation,
        };
        return {
          frame,
          point: (id: string): IAutoMovieTransform => {
            const nominal: IAutoMovieTransform = current.frame(contacts.get(id)!);
            const line: string | undefined = lineOf(id);
            if (line === undefined) return nominal;
            const { from: approach, to: held } = current.tail(line)!;
            const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              approach,
              held,
            );
            const along: IAutoMovieVector3 =
              AutoMovieEngineVector3.normalize(span);
            const share: number = Math.min(
              1,
              Math.max(
                0,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(nominal.translation, held),
                  span,
                ) / AutoMovieEngineVector3.dot(span, span),
              ),
            );
            return AutoMovieArchetypeFrame.facing(
              AutoMovieEngineVector3.prepareLerp(held, approach)(share),
              AutoMovieEngineVector3.addScaled(
                { x: 0, y: 1, z: 0 },
                along,
                -along.y,
              ),
              along,
            );
          },
        };
      },
    };
  const binding: AutoMovieEngineRigidCarrierSample.IBinding = AutoMovieEngineRigidCarrierSample.bind(
    cart,
    (t: number): IAutoMovieRigidTransform => playback.sample(t).frame,
    (id: string): ((t: number) => IAutoMovieTransform) =>
      (t: number): IAutoMovieTransform =>
        playback.sample(t).point(id),
    [],
    playback,
  );
  return {
    motion: binding.motion,
    point(id: string): AutoMovieArchetype.IAdmission<ReturnType<AutoMovieEngineRigidCarrierSample.Point>> {
      if (!contacts.has(id))
        return refuseArchetypeOperation({
          kind: "affordance",
          archetype: cart.archetype,
          axis: "affordance",
          value: id,
          feasible: { kind: "alternatives", values: [...contacts.keys()] },
          reason: `the cart has no affordance "${id}"`,
          fix: "name a contact this cart declares",
        });
      const line: string | undefined = lineOf(id);
      if (line !== undefined && !ride.hasLine(line))
        return refuseArchetypeOperation({
          kind: "parameter",
          archetype: cart.archetype,
          axis: "lines",
          value: line,
          feasible: null,
          reason: "the towed cart does not lay its driving line",
          fix: "supply the cart's corresponding driving line when authoring the tow",
        });
      return { success: true, value: binding.point(id) };
    },
  };
}
