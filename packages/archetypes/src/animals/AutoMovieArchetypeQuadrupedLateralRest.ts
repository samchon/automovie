import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { copyArchetypePose } from "../core/internal/copyArchetypePose";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "./AutoMovieArchetypeQuadrupedLateralRestPlan";
import { AutoMovieArchetypeQuadrupedRest } from "./AutoMovieArchetypeQuadrupedRest";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "./AutoMovieArchetypeQuadrupedRestPlan";
import { AutoMovieArchetypeQuadrupedSkeleton } from "./AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedRecord } from "./quadruped/QuadrupedRecord";
import { prepareQuadrupedRestFloor } from "./quadruped/QuadrupedRestFloor";

/** Deterministic lateral-rest planning for a quadruped. */
export namespace AutoMovieArchetypeQuadrupedLateralRest {
  /**
   * Insert a supported lateral hold and authored roll into a sternal rest clip.
   * Lateral and sternal rest are distinct observed postures. Durations, roll
   * angle and side travel are authored rather than fitted to those
   * observations. https://pmc.ncbi.nlm.nih.gov/articles/PMC13491436/
   *
   * @param animal The rigged animal and attached geometry to support.
   * @param restParams The existing sternal plan and its complete carrier
   *   bindings.
   * @param params Explicit rolling shape, direction and durations for this
   *   take.
   * @returns One seekable rest performance with the lateral and return cues on
   *   its own clock.
   * @throws {RangeError} For inconsistent time, geometry or support at the held
   *   side.
   */
  export function plan<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    restParams: AutoMovieArchetypeQuadrupedRestPlan.IParams,
    params: AutoMovieArchetypeQuadrupedLateralRestPlan.IParams,
  ): AutoMovieArchetypeQuadrupedLateralRestPlan.IClip<Id, D> {
    const { floorY } = restParams;
    const { turnSeconds, holdSeconds, side, offset, rollDegrees, tuckDegrees } =
      params;
    if (
      turnSeconds <= 0 ||
      holdSeconds < 0 ||
      offset < 0 ||
      rollDegrees <= 0 ||
      rollDegrees > 180 ||
      tuckDegrees < 0 ||
      tuckDegrees >= 90 ||
      (side !== "left" && side !== "right")
    )
      throw new RangeError(
        "Lateral rest requires a side, offset, admitted durations and roll and tuck angles",
      );
    const rest: AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, D> =
      AutoMovieArchetypeQuadrupedRest.plan(animal, restParams);
    const start: number = rest.events.riseStart;
    const sideOn: number = start + turnSeconds;
    const sideOff: number = sideOn + holdSeconds;
    const sternal: number = sideOff + turnSeconds;
    const extended: number = sternal - start;
    const end: number = rest.duration + extended;
    if (start >= sideOn || sideOn > sideOff || sideOff >= sternal)
      throw new RangeError("The roll clock is unrepresentable");
    const sign: number = side === "left" ? 1 : -1;
    const roll: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
    const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();

    // Both halves join the same independently sampled sternal animal.
    const held: AutoMovieArchetypeQuadrupedRestPlan.ISample<Id, D> =
      rest.sample(start);
    const base: Bound = support(held.animal, rotation(0));
    if (!held.bellySupported || Math.abs(base.lowest - floorY) > 1e-9)
      throw new RangeError(
        "Lateral rest requires an admitted sternal support at entry",
      );
    const neutral: readonly (IAutoMovieTransform | undefined)[] =
      AutoMovieEngineKinematics.prepareArticulatedRig(
        AutoMovieArchetypeQuadrupedSkeleton.prepareOf(held.animal)(held.animal),
      )
        .demand()
        .read();
    const partCarriers: AutoMovieArchetypeQuadrupedRestPlan.IParams["parts"] = [
      ...restParams.parts,
    ];
    const contactCarriers: AutoMovieArchetypeQuadrupedRestPlan.IParams["contacts"] =
      [...restParams.contacts];
    const lowSide: readonly (readonly AutoMovieArchetypeQuadrupedBody.Bone[])[] =
      [
        AutoMovieArchetypeQuadrupedBody.BONES[
          side === "left" ? "leftFore" : "rightFore"
        ],
        AutoMovieArchetypeQuadrupedBody.BONES[
          side === "left" ? "leftHind" : "rightHind"
        ],
      ];
    const tucked: readonly {
      bone: AutoMovieArchetypeQuadrupedBody.Bone;
      next: AutoMovieArchetypeQuadrupedBody.Bone;
      distal: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
      root: IAutoMovieTransform;
      link: IAutoMovieVector3;
      turn: (angleDeg: number) => IAutoMovieQuaternion;
    }[] = lowSide.map(([bone, next, ...distal]) => {
      const root: IAutoMovieTransform = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone!]]!;
      const joint: IAutoMovieTransform = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[next!]]!;
      const link: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        joint.translation,
        root.translation,
      );
      return {
        bone: bone!,
        next: next!,
        distal,
        root,
        link,
        turn: AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.cross(link, { x: -sign, y: 0, z: 0 }),
        ),
      };
    });
    const sideAnimal: AutoMovieArchetype<Id, D> = tuck(1);
    const sidePlacement: IAutoMovieTransform = rotation(1);
    const sideSole: Bound = support(sideAnimal, sidePlacement);
    if (sideSole.body > sideSole.lowest + 1e-9)
      throw new RangeError(
        `The ${side} lateral rest at ${rollDegrees} degrees rests on ${sideSole.sites.join(", ")} and leaves the flank ${sideSole.body - sideSole.lowest} m above the floor`,
      );
    sidePlacement.translation.y = floorY - sideSole.lowest;

    return {
      duration: end,
      events: Object.freeze({
        rollStart: start,
        lateralOn: sideOn,
        lateralOff: sideOff,
        sternal,
        standing: rest.events.standing + extended,
      }),
      sample,
    };

    /*
     * Turn each proximal bar inward and keep the attached distal fold carried by
     * its endpoint.
     */
    function tuck(amount: number): AutoMovieArchetype<Id, D> {
      const joints: (IAutoMovieTransform | undefined)[] = [...neutral];
      for (const {
        bone,
        next,
        distal,
        root,
        link,
        turn,
      } of tucked) {
        const inward: IAutoMovieQuaternion = turn(tuckDegrees * amount);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          AutoMovieEngineQuaternion.rotateVector(inward, link),
          link,
        );
        joints[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = {
          ...root,
          rotation: AutoMovieEngineQuaternion.multiply(inward, root.rotation),
        };
        for (const child of [next, ...distal]) {
          const frame: IAutoMovieTransform = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[child]]!;
          joints[AutoMovieArchetypeQuadrupedSkeleton.INDEX[child]] = {
            ...frame,
            translation: AutoMovieEngineVector3.add(frame.translation, shift),
          };
        }
      }
      return AutoMovieArchetypeQuadrupedSkeleton.apply(
        held.animal,
        neutral,
        joints,
        partCarriers,
        contactCarriers,
      );
    }

    /*
     * Map the explicit rotation fraction to a reflected, reversible path.
     */
    function rotation(amount: number): IAutoMovieTransform {
      return {
        translation: { x: sign * offset * amount, y: 0, z: 0 },
        rotation: roll(-sign * rollDegrees * amount),
        scale: { x: 1, y: 1, z: 1 },
      };
    }

    /*
     * Return one stateless composable rest frame on the expanded time line.
     */
    function sample(
      t: number,
    ): AutoMovieArchetypeQuadrupedLateralRestPlan.ISample<Id, D> {
      if (t < 0 || t > end)
        throw new RangeError(
          "Lateral rest time lies outside the authored clip",
        );
      if (t < start || t >= sternal) {
        const original: AutoMovieArchetypeQuadrupedRestPlan.ISample<Id, D> =
          rest.sample(
            t < start
              ? t
              : Math.min(rest.duration, t - extended),
          );
        const placement: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
          x: 0,
          y: 0,
          z: 0,
        });
        return {
          kind: "lateral",
          animal: original.animal,
          placement,
          support: support(original.animal, placement).sites,
          phase: original.phase,
        };
      }
      const entering: boolean = t < sideOn;
      const holding: boolean = t >= sideOn && t < sideOff;
      if (holding || t === sideOff)
        return {
          kind: "lateral",
          animal: copyArchetypePose(sideAnimal),
          placement: AutoMovieArchetypeFrame.copy(sidePlacement),
          support: [...sideSole.sites],
          phase: holding ? "lateral" : "rolling-to-sternum",
        };
      const fraction: number = entering
        ? jerk.profile((t - start) / turnSeconds).s
        : jerk.profile((sternal - t) / turnSeconds).s;
      const animal: AutoMovieArchetype<Id, D> = tuck(fraction);
      const placement: IAutoMovieTransform = rotation(fraction);
      const bound: Bound = support(animal, placement);
      placement.translation.y = floorY - bound.lowest;
      return {
        kind: "lateral",
        animal,
        placement,
        support: bound.sites,
        phase: entering ? "rolling-to-side" : "rolling-to-sternum",
      };
    }
  }
}

/*
 * The low surface heights and all coincident lowest part ids.
 */
interface Bound {
  /*
   * Lowest supported surface before vertical placement, metres.
   */
  lowest: number;
  /*
   * Lowest of the trunk and hindquarters surfaces, metres.
   */
  body: number;
  /*
   * Parts supplying the lowest support.
   */
  sites: readonly string[];
}

/*
 * Find the exact set support over the transformed rigid solids.
 */
function support(
  animal: Pick<
    AutoMovieArchetype,
    "archetype" | "record" | "parts" | "convexCells"
  >,
  placement: IAutoMovieTransform,
): Bound {
  let lowest: number = Infinity;
  let body: number = Infinity;
  const bounds: ISupportBound[] = [];
  const cells: AutoMovieArchetype["convexCells"] = animal.convexCells;
  // The body is the barrel its producer published.
  const barrel: AutoMovieArchetypeQuadrupedBody.IBarrel =
    QuadrupedRecord(animal).barrel;
  for (const part of animal.parts) {
    if (part.transform === null)
      throw new RangeError(`Lateral rest requires a posed part ${part.id}`);
    const height: number = prepareQuadrupedRestFloor(
      part,
      cells,
    )(AutoMovieArchetypeFrame.compose(placement, part.transform));
    lowest = Math.min(height, lowest);
    if (Object.hasOwn(barrel, part.id)) body = Math.min(body, height);
    bounds.push({ id: part.id, height });
  }
  if (lowest === Infinity || body === Infinity)
    throw new RangeError("Lateral rest requires the actual supported body");
  return {
    lowest,
    body,
    sites: bounds
      .filter(
        (bound: { height: number }): boolean =>
          Math.abs(bound.height - lowest) <= 1e-9,
      )
      .map((bound: { id: string }): string => bound.id),
  };
}

interface ISupportBound {
  id: string;
  height: number;
}
