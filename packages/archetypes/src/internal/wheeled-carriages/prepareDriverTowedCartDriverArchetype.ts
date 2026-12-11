import {
  AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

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
): AutoMovieArchetype.IAdmission<AutoMovieEngineRigidCarrierSample.IBinding> {
  const missing: IAutoMovieArchetypeError[] = [];
  for (const side of ["left", "right"]) {
    const line: string = `line-${side}`;
    if (ride.hasLine(line)) continue;
    missing.push(createArchetypeError({
      kind: "parameter",
      archetype: cart.archetype,
      axis: "lines",
      value: line,
      feasible: null,
      reason: "the towed cart does not lay its driving line",
      fix: "supply the cart's lines when authoring the tow",
    }));
  }
  if (missing.length !== 0) return refusedArchetypeConstruction(missing);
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
            const affordance: AutoMovieArchetypeCart.Affordance | undefined =
              AutoMovieArchetypeCart.AFFORDANCES.find(
                (known: AutoMovieArchetypeCart.Affordance): boolean =>
                  known === id,
              );
            if (affordance === undefined)
              throw new RangeError(`A cart has no affordance "${id}".`);
            const nominal: IAutoMovieTransform = current.frame(affordance);
            if (id !== "leftLineGrip" && id !== "rightLineGrip") return nominal;
            const line: string =
              id === "leftLineGrip" ? "line-left" : "line-right";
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
  const value: AutoMovieEngineRigidCarrierSample.IBinding = AutoMovieEngineRigidCarrierSample.bind(
    cart,
    (t: number): IAutoMovieRigidTransform => playback.sample(t).frame,
    (id: string): ((t: number) => IAutoMovieTransform) =>
      (t: number): IAutoMovieTransform =>
        playback.sample(t).point(id),
    [],
    playback,
  );
  return { success: true, value };
}
