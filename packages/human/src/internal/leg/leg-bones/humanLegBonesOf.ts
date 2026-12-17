import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegBones,
} from "@automovie/interface";

import { HUMAN_LEG_BONES_HARA_DROP } from "./HUMAN_LEG_BONES_HARA_DROP";
import { HUMAN_LEG_BONES_HARA_DROP_SLOPE } from "./HUMAN_LEG_BONES_HARA_DROP_SLOPE";
import { HUMAN_LEG_BONES_HARA_LATERAL } from "./HUMAN_LEG_BONES_HARA_LATERAL";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "./HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";
import { HUMAN_LEG_BONES_HIP } from "./HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "./HUMAN_LEG_BONES_KNEE";
import { HUMAN_LEG_BONES_STANCE } from "./HUMAN_LEG_BONES_STANCE";

/**
 * The left leg's joint centres.
 *
 * @param input Stature, scale, ankle height and the forward places.
 * @returns The centres; the hip is above the knee and the knee above the ankle.
 * @throws {Error} When an input is not positive or the joints are not stacked.
 */
export function humanLegBonesOf(
  input: IAutoMovieHumanLegBones.IInput,
): IAutoMovieHumanLegBones.IBones {
  if (
    !Number.isFinite(input.stature) || input.stature <= 0 ||
    !Number.isFinite(input.scale) || input.scale <= 0 ||
    !Number.isFinite(input.ankleHeight) || input.ankleHeight <= 0 ||
    !Number.isFinite(input.medial) || input.medial <= 0
  )
    throw new Error(
      "A leg needs a positive stature, scale, ankle height and malleolus ratio",
    );

  if (
    !Number.isFinite(input.hipForward) ||
    !Number.isFinite(input.ankleForward)
  )
    throw new Error("Leg centre offsets must be finite");

  // Each observed height replaces only its own stature estimate.
  const hipY: number = input.hipHeight ?? HUMAN_LEG_BONES_HIP * input.stature;
  const kneeY: number = input.kneeHeight ??
    HUMAN_LEG_BONES_KNEE * input.stature;
  const ankleY: number = input.ankleHeight;
  if (!Number.isFinite(hipY) || !(hipY > kneeY && kneeY > ankleY))
    throw new Error("The hip, knee and ankle must stand one above the other");

  // Hara's length from the spines to the medial malleolus: the spines stand
  // `drop` over the hip centre and `drop` itself grows with the length.
  const medialY: number = input.medial * ankleY;
  const length: number =
    (hipY + HUMAN_LEG_BONES_HARA_DROP * input.scale -
      medialY) /
      (1 -
      HUMAN_LEG_BONES_HARA_DROP_SLOPE);
  const hipZ: number =
    HUMAN_LEG_BONES_HARA_LATERAL * input.scale +
      HUMAN_LEG_BONES_HARA_LATERAL_SLOPE * length;
  const ankleZ: number = input.stanceBreadth === undefined
    ? HUMAN_LEG_BONES_STANCE * input.scale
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
  const kneeX: number =
    input.hipForward + share * (input.ankleForward - input.hipForward);
  const hip: AutoMovieVector3Tuple = [input.hipForward, hipY, hipZ];
  const knee: AutoMovieVector3Tuple = [kneeX, kneeY, kneeZ];
  const ankle: AutoMovieVector3Tuple = [input.ankleForward, ankleY, ankleZ];
  const femur: number = Math.hypot(
    input.hipForward - kneeX,
    hipY - kneeY,
    hipZ - kneeZ,
  );
  const tibia: number = Math.hypot(
    kneeX - input.ankleForward,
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
