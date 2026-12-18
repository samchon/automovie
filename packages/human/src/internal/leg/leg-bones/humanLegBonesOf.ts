import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegBones,
} from "@automovie/interface";

import { HUMAN_LEG_BONES_ABDUCTION } from "./HUMAN_LEG_BONES_ABDUCTION";
import { HUMAN_LEG_BONES_FORWARD } from "./HUMAN_LEG_BONES_FORWARD";
import { HUMAN_LEG_BONES_HARA_DROP } from "./HUMAN_LEG_BONES_HARA_DROP";
import { HUMAN_LEG_BONES_HARA_DROP_SLOPE } from "./HUMAN_LEG_BONES_HARA_DROP_SLOPE";
import { HUMAN_LEG_BONES_HARA_LATERAL } from "./HUMAN_LEG_BONES_HARA_LATERAL";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "./HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";
import { HUMAN_LEG_BONES_HIP } from "./HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "./HUMAN_LEG_BONES_KNEE";

/**
 * The left leg's joint centres.
 *
 * @param input Stature, scale, ankle height and any observed place.
 * @returns The centres; the hip is above the knee and the knee above the ankle.
 * @throws {Error} When an input is not positive or the joints are not stacked.
 */
export function humanLegBonesOf(
  input: IAutoMovieHumanLegBones.IInput,
): IAutoMovieHumanLegBones.IBones {
  if (
    !Number.isFinite(input.stature) || input.stature <= 0 ||
    !Number.isFinite(input.scale) || input.scale <= 0 ||
    !Number.isFinite(input.ankleHeight) || input.ankleHeight <= 0
  )
    throw new Error("A leg needs a positive stature, scale and ankle height");

  if (input.hipForward !== undefined && !Number.isFinite(input.hipForward))
    throw new Error("Leg centre offsets must be finite");

  // An observed hip replaces the estimate, which stands the hip where the
  // thigh's sections were measured about.
  const hipX: number =
    input.hipForward ?? HUMAN_LEG_BONES_FORWARD * input.stature;

  // Each observed height replaces only its own stature estimate.
  const hipY: number = input.hipHeight ?? HUMAN_LEG_BONES_HIP * input.stature;
  const kneeY: number = input.kneeHeight ??
    HUMAN_LEG_BONES_KNEE * input.stature;
  const ankleY: number = input.ankleHeight;
  if (!Number.isFinite(hipY) || !(hipY > kneeY && kneeY > ankleY))
    throw new Error("The hip, knee and ankle must stand one above the other");

  // Hara's length from the spines to the medial malleolus: the spines stand
  // `drop` over the hip centre and `drop` itself grows with the length. The
  // ankle centre lies midway between the malleoli, so its height is theirs.
  const length: number =
    (hipY + HUMAN_LEG_BONES_HARA_DROP * input.scale - ankleY) /
      (1 - HUMAN_LEG_BONES_HARA_DROP_SLOPE);
  const hipZ: number =
    HUMAN_LEG_BONES_HARA_LATERAL * input.scale +
      HUMAN_LEG_BONES_HARA_LATERAL_SLOPE * length;
  const ankleZ: number = input.stanceBreadth === undefined
    ? hipZ + HUMAN_LEG_BONES_ABDUCTION * (hipY - ankleY)
    : input.stanceBreadth / 2;
  if (
    !(length > 0 &&
    Number.isFinite(hipZ) &&
    ankleZ > 0 &&
    Number.isFinite(ankleZ))
  )
    throw new Error("Leg geometry requires a positive finite pelvic run and stance");

  // The knee on the straight line from the hip to the ankle at its height,
  // in both planes: the extended knee of the Neutral-0 position.
  const share: number = (hipY - kneeY) / (hipY - ankleY);
  const kneeZ: number = hipZ + share * (ankleZ - hipZ);
  // The frame's origin is the ankles' midpoint, so the ankle stands at 0.
  const kneeX: number = hipX * (1 - share);
  const hip: AutoMovieVector3Tuple = [hipX, hipY, hipZ];
  const knee: AutoMovieVector3Tuple = [kneeX, kneeY, kneeZ];
  const ankle: AutoMovieVector3Tuple = [0, ankleY, ankleZ];
  const femur: number = Math.hypot(
    hipX - kneeX,
    hipY - kneeY,
    hipZ - kneeZ,
  );
  const tibia: number = Math.hypot(
    kneeX,
    kneeY - ankleY,
    kneeZ - ankleZ,
  );
  if (!Number.isFinite(femur) || !Number.isFinite(tibia))
    throw new Error("Leg segment lengths must be finite");
  return {
    hip,
    knee,
    ankle,
    femur,
    tibia,
  };
}
