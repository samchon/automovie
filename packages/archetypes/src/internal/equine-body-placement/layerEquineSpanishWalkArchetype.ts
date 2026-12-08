import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { EQUINE_LATERAL } from "./EQUINE_LATERAL";
import { EQUINE_SPANISH_WALK_OFF } from "./EQUINE_SPANISH_WALK_OFF";
import { EQUINE_SPANISH_WALK_RAISE } from "./EQUINE_SPANISH_WALK_RAISE";
import type { IEquineSpanishWalkLimb } from "./IEquineSpanishWalkLimb";
import { endEquineBar } from "./endEquineBar";
import { prepareLandingsEquineSpanishWalk } from "./prepareLandingsEquineSpanishWalk";
import { soleEquineSpanishWalk } from "./soleEquineSpanishWalk";
import { startEquineBar } from "./startEquineBar";

/**
 * Layer the Spanish walk over a walk: each fore limb in its swing turns
 * forward about the shoulder by a sine of its progress between the two
 * footprints it swings between, and its carpus straightens on the same share.
 * @param ride The base walk.
 * @returns The layered ride, with the base's plan, duration and instants.
 */
export function layerEquineSpanishWalkArchetype<
  Id extends string,
  D extends string,
>(ride: AutoMovieArchetypeRide.IRide<Id, D>): AutoMovieArchetypeRide.IRide<Id, D> {
  const limbs: readonly IEquineSpanishWalkLimb[] =
    prepareLandingsEquineSpanishWalk(ride);
  const lift: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(EQUINE_LATERAL);
  function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
    const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
    const archetype: AutoMovieArchetypeRide.ISample<Id, D>["archetype"] =
      base.archetype;
    const model: readonly IAutoMovieModelPart[] = archetype.parts;
    let parts: IAutoMovieModelPart[] | undefined;
    for (const limb of limbs) {
      const hoof: string = limb.bones[3]!;
      const terminal: IAutoMovieModelPart = model.find(
        (part: IAutoMovieModelPart): boolean => part.id === hoof,
      )!;
      if (soleEquineSpanishWalk(terminal, base.placement) <= EQUINE_SPANISH_WALK_OFF)
        continue;
      const after: number = limb.after(t);
      const from: number | undefined = limb.landings[after - 1];
      const to: number | undefined = limb.landings[after];
      if (from === undefined || to === undefined) continue;
      const now: number = AutoMovieArchetypeFrame.point(
        base.placement,
        endEquineBar(terminal),
      ).z;
      const progress: number =
        to === from ? 0 : Math.max(0, Math.min(1, (now - from) / (to - from)));
      const places: readonly number[] = limb.bones.map((bone: string): number =>
        model.findIndex(
          (part: IAutoMovieModelPart): boolean => part.id === bone,
        ),
      );
      const share: number = Math.sin(Math.PI * progress);
      const turn: IAutoMovieQuaternion = lift(
        -EQUINE_SPANISH_WALK_RAISE * share,
      );
      const shoulder: IAutoMovieVector3 = startEquineBar(model[places[0]!]!);
      parts ??= model.slice();

      // The carpus straightens on the same share: the cannon and pastern turn about the carpus toward the forearm's line.
      const forearm: IAutoMovieModelPart = model[places[1]!]!;
      const cannon: IAutoMovieModelPart = model[places[2]!]!;
      const carpus: IAutoMovieVector3 = startEquineBar(cannon);
      const straighten: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          AutoMovieEngineQuaternion.identity(),
          AutoMovieEngineMath.rotationBetween(
            AutoMovieEngineVector3.subtract(endEquineBar(cannon), carpus),
            AutoMovieEngineVector3.subtract(
              endEquineBar(forearm),
              startEquineBar(forearm),
            ),
          ),
        )(share);
      for (const index of places.slice(2)) {
        parts[index] = {
          ...parts[index]!,
          transform: AutoMovieArchetypeFrame.move(
            {
              rotation: straighten,
              translation: AutoMovieEngineVector3.subtract(
                carpus,
                AutoMovieEngineQuaternion.rotateVector(straighten, carpus),
              ),
            },
            parts[index]!.transform!,
          ),
        };
      }
      for (const index of places) {
        const frame: IAutoMovieTransform = parts[index]!.transform!;
        parts[index] = {
          ...parts[index]!,
          transform: AutoMovieArchetypeFrame.move(
            {
              rotation: turn,
              translation: AutoMovieEngineVector3.subtract(
                shoulder,
                AutoMovieEngineQuaternion.rotateVector(turn, shoulder),
              ),
            },
            frame,
          ),
        };
      }
    }
    if (parts === undefined) return base;
    return {
      ...base,
      archetype: archetype.reposed(
        parts,
        archetype.affordances.map(
          (contact: { frame: IAutoMovieTransform }): IAutoMovieTransform =>
            contact.frame,
        ),
      ),
    };
  }
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants: ride.instants,
    at,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}
