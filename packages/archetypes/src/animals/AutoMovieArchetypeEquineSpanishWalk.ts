import {
  AutoMovieEngineKeyframeSearch,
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

import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/**
 * The Spanish walk, a layer over an equid's walk: each forelimb, while it
 * swings, is carried straight up and forward from the shoulder and set down on
 * the footprint the walk gives it.
 *
 * The walk's own stride, footfalls and stance limbs are kept exactly. A fore
 * limb whose displayed sole is off the floor is in its swing; its progress
 * through the swing is the hoof's displayed forward travel in the world between
 * its previous and next footprints, read from the walk at the landings the ride
 * names (`leftForeOn`, `rightForeOn`). On the same half-sine share the cannon
 * and pastern turn about the carpus into the forearm's line, and the whole limb
 * turns forward about the shoulder joint by up to `RAISE`, so it rises extended
 * and comes back to the walk's own path at lift-off and landing. The peak swing
 * is authored.
 */
export namespace AutoMovieArchetypeEquineSpanishWalk {
  /**
   * Layer the Spanish walk over a walk.
   *
   * @param ride The equid's walking ride.
   * @returns The layered ride.
   */
  export function layer<Id extends string, D extends string>(
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
  ): AutoMovieArchetypeRide.IRide<Id, D> {
    // Every sample keeps the model's parts in order, so each bone is found once, in the first sample.
    const model: readonly IAutoMovieModelPart[] = ride.at(0).archetype.parts;
    function placeOf(bone: string): number {
      return model.findIndex(
        (each: IAutoMovieModelPart): boolean => each.id === bone,
      );
    }
    const limbs: readonly ILimb[] = FORES.map((limb: Fore): ILimb => {
      const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb];
      const places: readonly number[] = bones.map(placeOf);
      // The landings the ride names for this limb, each with the terminal bar's world forward coordinate there, taken once.
      const times: readonly number[] = ride.instants
        .filter((instant: Instant): boolean => instant.label === `${limb}On`)
        .map((instant: Instant): number => instant.seconds);
      return {
        places,
        reaches: times.map((time: number): number =>
          forward(ride.at(time), places[3]!),
        ),
        after: AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          times.length,
          (index: number): number => times[index]!,
        ),
      };
    });
    const lift: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
      const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
      // The fore limbs in their swing, each with its progress through it.
      const swinging: { limb: ILimb; progress: number }[] = [];
      for (const limb of limbs) {
        const places: readonly number[] = limb.places;
        const terminal: IAutoMovieModelPart = base.archetype.parts[places[3]!]!;
        if (sole(terminal, base.placement) <= OFF) continue;
        const after: number = limb.after(t);
        // The landing before and the landing after the second.
        const previous: number | undefined = limb.reaches[after - 1];
        const next: number | undefined = limb.reaches[after];
        if (next === undefined || previous === undefined) continue;
        const from: number = previous;
        const to: number = next;
        const now: number = forward(base, places[3]!);
        const progress: number =
          to === from
            ? 0
            : Math.max(0, Math.min(1, (now - from) / (to - from)));
        swinging.push({ limb, progress });
      }
      if (swinging.length === 0) return base;
      const parts: IAutoMovieModelPart[] = base.archetype.parts.map(
        (each: IAutoMovieModelPart): IAutoMovieModelPart => ({ ...each }),
      );
      for (const { limb, progress } of swinging) {
        const places: readonly number[] = limb.places;
        const turn: IAutoMovieQuaternion = lift(
          -RAISE * Math.sin(Math.PI * progress),
        );
        const shoulder: IAutoMovieVector3 = start(
          base.archetype.parts[places[0]!]!,
        );

        // The carpus straightens on the same share: the cannon and pastern turn about the carpus toward the forearm's line.
        const forearm: IAutoMovieModelPart = base.archetype.parts[places[1]!]!;
        const cannon: IAutoMovieModelPart = base.archetype.parts[places[2]!]!;
        const carpus: IAutoMovieVector3 = start(cannon);
        const straighten: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            { x: 0, y: 0, z: 0, w: 1 },
            AutoMovieEngineMath.rotationBetween(
              AutoMovieEngineVector3.subtract(end(cannon), carpus),
              AutoMovieEngineVector3.subtract(end(forearm), start(forearm)),
            ),
          )(Math.sin(Math.PI * progress));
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
      return {
        ...base,
        archetype: base.archetype.reposed(
          parts,
          base.archetype.affordances.map(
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

  /*
   * The world forward coordinate of a sample's terminal bar end, metres: the
   * footprint a swing is measured between, since the body moves a stride
   * between two landings.
   */
  function forward(
    sample: AutoMovieArchetypeRide.ISample<string, string>,
    place: number,
  ): number {
    return AutoMovieArchetypeFrame.point(
      sample.placement,
      end(sample.archetype.parts[place]!),
    ).z;
  }

  /*
   * A bar's half length along its local +Y.
   */
  function half(part: IAutoMovieModelPart): IAutoMovieVector3 {
    const height: number =
      part.geometry.type === "primitive" &&
      (part.geometry.shape.type === "cylinder" ||
        part.geometry.shape.type === "capsule")
        ? part.geometry.shape.height
        : 0;
    return AutoMovieEngineQuaternion.rotateVector(part.transform!.rotation, {
      x: 0,
      y: height / 2,
      z: 0,
    });
  }

  /*
   * A bar's start, model space.
   */
  function start(part: IAutoMovieModelPart): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      part.transform!.translation,
      half(part),
    );
  }

  /*
   * A bar's end, model space.
   */
  function end(part: IAutoMovieModelPart): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(part.transform!.translation, half(part));
  }

  /*
   * A terminal cylinder's lowest point above the floor under a placement,
   * metres.
   */
  function sole(
    part: IAutoMovieModelPart,
    placement: IAutoMovieTransform,
  ): number {
    const top: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
      placement,
      start(part),
    );
    const bottom: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
      placement,
      end(part),
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(bottom, top),
    );
    const radius: number =
      part.geometry.type === "primitive" &&
      (part.geometry.shape.type === "cylinder" ||
        part.geometry.shape.type === "capsule")
        ? part.geometry.shape.radius
        : 0;
    return Math.min(top.y, bottom.y) - radius * Math.hypot(axis.x, axis.z);
  }
}

/*
 * The forelimb's peak forward swing about the shoulder at mid-swing, degrees:
 * authored.
 */
const RAISE: number = 60;

/*
 * The fore limbs.
 */
const FORES: readonly Fore[] = ["leftFore", "rightFore"];

/*
 * A sole this far above the floor, metres, is in its swing; below it the hoof
 * bears on the floor.
 */
const OFF: number = 1e-6;

/*
 * A fore limb.
 */
type Fore = Extract<AutoMovieArchetypeQuadrupedBody.Limb, `${string}Fore`>;

/*
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];

/*
 * One fore limb's places in the model's parts, from the shoulder bar to the
 * terminal bar, and its landings with the terminal bar's world forward
 * coordinate at each and the search of them.
 */
interface ILimb {
  places: readonly number[];
  reaches: readonly number[];
  after: (t: number) => number;
}
