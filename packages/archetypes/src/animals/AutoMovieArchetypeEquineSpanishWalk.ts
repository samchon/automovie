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
 * its previous and next footprints, prepared from the walk's named landings
 * (`leftForeOn`, `rightForeOn`). On the same half-sine share the cannon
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
    const limbs: readonly ILimb[] = prepareLandings(ride);
    const lift: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
      const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(t);
      const archetype: AutoMovieArchetypeRide.ISample<Id, D>["archetype"] = base.archetype;
      const model: readonly IAutoMovieModelPart[] = archetype.parts;
      let parts: IAutoMovieModelPart[] | undefined;
      for (const limb of limbs) {
        const hoof: string = limb.bones[3]!;
        const terminal: IAutoMovieModelPart = model.find(
          (part) => part.id === hoof,
        )!;
        if (sole(terminal, base.placement) <= OFF) continue;
        const after: number = limb.after(t);
        const from: number | undefined = limb.landings[after - 1];
        const to: number | undefined = limb.landings[after];
        if (from === undefined || to === undefined) continue;
        const now: number = AutoMovieArchetypeFrame.point(
          base.placement,
          end(terminal),
        ).z;
        const progress: number =
          to === from
            ? 0
            : Math.max(0, Math.min(1, (now - from) / (to - from)));
        const places: readonly number[] = limb.bones.map((bone) =>
          model.findIndex((part) => part.id === bone),
        );
        const share: number = Math.sin(Math.PI * progress);
        const turn: IAutoMovieQuaternion = lift(-RAISE * share);
        const shoulder: IAutoMovieVector3 = start(model[places[0]!]!);
        parts ??= model.slice();

        // The carpus straightens on the same share: the cannon and pastern turn about the carpus toward the forearm's line.
        const forearm: IAutoMovieModelPart = model[places[1]!]!;
        const cannon: IAutoMovieModelPart = model[places[2]!]!;
        const carpus: IAutoMovieVector3 = start(cannon);
        const straighten: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            { x: 0, y: 0, z: 0, w: 1 },
            AutoMovieEngineMath.rotationBetween(
              AutoMovieEngineVector3.subtract(end(cannon), carpus),
              AutoMovieEngineVector3.subtract(end(forearm), start(forearm)),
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

  /** Read each named landing once in the base ride and retain the footprints. */
  function prepareLandings<Id extends string, D extends string>(
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
  ): readonly ILimb[] {
    const atTime: Map<number, IFootprint[]> = new Map();
    const limbs: readonly ILimb[] = FORES.map((limb: Fore): ILimb => {
      const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb];
      const label: string = `${limb}On`;
      const times: readonly number[] = ride.instants
        .filter((instant: Instant): boolean => instant.label === label)
        .map((instant: Instant): number => instant.time);
      const landings: number[] = [];
      if (times.length > 1)
        for (const [index, time] of times.entries()) {
          const footprint: IFootprint = { hoof: bones[3]!, landings, index };
          const feet: IFootprint[] | undefined = atTime.get(time);
          if (feet === undefined) atTime.set(time, [footprint]);
          else feet.push(footprint);
        }
      return {
        bones,
        landings,
        after: AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          times.length,
          (index: number): number => times[index]!,
        ),
      };
    });
    for (const [time, feet] of atTime) {
      const { archetype, placement } = ride.at(time);
      for (const foot of feet)
        foot.landings[foot.index] = landing(archetype.parts, placement, foot.hoof);
    }
    return limbs;
  }

  /*
   * The world forward coordinate of a sample's terminal bar end, metres: the
   * footprint a swing is measured between, since the body moves a stride
   * between two landings.
   */
  function landing(
    parts: readonly IAutoMovieModelPart[],
    placement: IAutoMovieTransform,
    hoof: string,
  ): number {
    const part: IAutoMovieModelPart = parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === hoof,
    )!;
    return AutoMovieArchetypeFrame.point(placement, end(part)).z;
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
 * A forelimb's bones and prepared landing positions.
 */
interface ILimb {
  bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
  landings: readonly number[];
  after: (t: number) => number;
}

/** The landing slot for one forefoot at a shared time. */
interface IFootprint {
  hoof: AutoMovieArchetypeQuadrupedBody.Bone;
  landings: number[];
  index: number;
}
