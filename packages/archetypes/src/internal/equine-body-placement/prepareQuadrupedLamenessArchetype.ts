import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { aboutEquinePitch } from "./aboutEquinePitch";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import type { AutoMovieArchetypeQuadrupedLameness } from "../../animals/AutoMovieArchetypeQuadrupedLameness";

import { pelvisQuadrupedLamenessArchetype } from "./pelvisQuadrupedLamenessArchetype";
import { headQuadrupedLamenessArchetype } from "./headQuadrupedLamenessArchetype";

/** Admit a lameness and prepare its offsets from the animal's neutral geometry. */
export function prepareQuadrupedLamenessArchetype(
  archetype: string,
  lameness: AutoMovieArchetypeQuadrupedLameness.ILameness | undefined,
  legs: readonly AutoMovieArchetypeQuadruped.IRideLeg[],
  fallback: AutoMovieArchetypeQuadrupedGait.Gait,
  parts: readonly IAutoMovieModelPart[],
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
): AutoMovieArchetypeQuadrupedLameness.Offset | undefined {
  if (lameness === undefined) return undefined;
  if (
    lameness === null ||
    !(lameness.limb in limbs) ||
    !["subtle", "mild", "moderate"].includes(lameness.grade)
  )
    refuse("Name a limb and one of the grades subtle, mild or moderate");
  if (
    legs.some((leg: AutoMovieArchetypeQuadruped.IRideLeg): boolean => {
      const gait: AutoMovieArchetypeQuadrupedGait.Gait = leg.gait ?? fallback;
      return gait !== "walk" && gait !== "trot";
    })
  )
    refuse(
      "Lameness is measured at the walk and trot only; name walk or trot on every leg",
    );
  const fore: boolean = lameness.limb.endsWith("Fore");
  const nodder: AutoMovieArchetypeQuadrupedBody.Limb | undefined = fore
    ? lameness.limb
    : lameness.compensation === true
      ? lameness.limb.startsWith("left")
        ? "leftFore"
        : "rightFore"
      : undefined;
  const withers: number = (limbs.leftFore[0]!.z + limbs.rightFore[0]!.z) / 2;
  const rear: IAutoMovieVector3 = centre(parts, "hindquarters");
  const pivot: number = (withers + 0.55 * rear.z) / 1.55;
  const tiltAngle: number = fore
    ? 0
    : Math.asin(pelvisQuadrupedLamenessArchetype(lameness.grade) / (pivot - rear.z));
  // The hind's pitch already lowers the head during the lame hind's stance, the ipsilateral fore's half-stride away; a compensatory nod adds only what the measured head asymmetry wants beyond it.
  const skull: IAutoMovieVector3 = centre(parts, "head");
  const passive: number =
    (skull.z - pivot) * Math.sin(tiltAngle) -
    skull.y * (Math.cos(tiltAngle) - 1);
  const nodAngle: number =
    nodder === undefined
      ? 0
      : raise(parts, fore ? headQuadrupedLamenessArchetype(lameness.grade) : headQuadrupedLamenessArchetype("subtle") - passive);
  return (
    strides: IQuadrupedStridePlanPlan,
    phase: number,
    timing: AutoMovieArchetypeQuadrupedGait.ITiming,
  ): AutoMovieArchetypeQuadrupedLameness.IOffset => {
    function duty(limb: AutoMovieArchetypeQuadrupedBody.Limb): number {
      return limb.endsWith("Fore")
        ? timing.duty
        : (timing.hindDuty ?? timing.duty);
    }
    const nodShare: number =
      nodder === undefined ? 0 : share(strides, phase, nodder, duty(nodder));
    const tiltShare: number = fore
      ? 0
      : share(strides, phase, lameness.limb, duty(lameness.limb));
    return {
      nod: (-nodAngle * nodShare * 180) / Math.PI,
      tilt: aboutEquinePitch({ y: 0, z: pivot }, -tiltAngle * tiltShare),
    };
  };

  /**
   * Report an inadmissible lameness.
   */
  function refuse(reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "lameness",
      value: lameness,
      feasible: null,
      reason,
      fix: "Ride the lame horse at the walk or trot with a declared grade.",
    });
  }
}

/**
   * The sin² weight of a limb's current stance, zero in swing.
   */
function share(
  strides: IQuadrupedStridePlanPlan,
  phase: number,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  duty: number,
): number {
  const landed: number = strides.landing(limb, strides.latest(limb, phase));
  const u: number = (phase - landed) / duty;
  return u >= 0 && u <= 1 ? Math.sin(Math.PI * u) ** 2 : 0;
}

/**
   * The nod angle, radians, that lifts the head's centre by a height.
   */
function raise(parts: readonly IAutoMovieModelPart[], lift: number): number {
  const root: IAutoMovieVector3 = end(parts, "neck");
  const head: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    centre(parts, "head"),
    root,
  );
  const reach: number = Math.hypot(head.y, head.z);
  return Math.asin((lift + head.y) / reach) - Math.atan2(head.y, head.z);
}

/**
   * A part's centre, model metres.
   */
function centre(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  if (part?.transform === undefined || part.transform === null)
    throw new RangeError(`The animal has no placed ${id}`);
  return part.transform.translation;
}

/**
   * A bar's lower end along its local -Y, model metres: the neck's root.
   */
function end(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IAutoMovieVector3 {
  const part: IAutoMovieModelPart = parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  )!;
  const half: number =
    part.geometry.type === "primitive" &&
    part.geometry.shape.type !== "sphere" &&
    part.geometry.shape.type !== "plane"
      ? part.geometry.shape.height / 2
      : 0;
  return AutoMovieEngineVector3.add(
    part.transform!.translation,
    AutoMovieEngineQuaternion.rotateVector(part.transform!.rotation, {
      x: 0,
      y: -half,
      z: 0,
    }),
  );
}
