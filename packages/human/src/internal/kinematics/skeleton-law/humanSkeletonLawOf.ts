import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanCalibrationBone } from "../../../typings/IAutoMovieHumanCalibrationBone";
import type { IHumanHandBones } from "../../hand/IHumanHandBones";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import type { IHumanLimbRest } from "../IHumanLimbRest";
import { humanSpineCurve } from "./humanSpineCurve";

/**
 * Lay out the bind skeleton on its joint places, every parent before its
 * children.
 *
 * The trunk's joints stand on the curve of the spine from the middle of the hips
 * to the neck's joint, at de Leva's boundaries.
 */
export function humanSkeletonLawOf(
  inputs: IHumanSkeletonLaw.IInputs,
): IAutoMovieHumanCalibrationBone[] {
  const { limbs, head } = inputs;
  const bones: IAutoMovieHumanCalibrationBone[] = [];
  function add(
    bone: string,
    parent: string | null,
    position: AutoMovieVector3Tuple,
    toward: AutoMovieVector3Tuple,
    tip: AutoMovieVector3Tuple | null = null,
  ): void {
    bones.push({ bone, parent, position, toward, tip });
  }

  const pelvis: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.mix(
    limbs.leg("left").hip,
    limbs.leg("right").hip,
    0.5,
  );
  const [lumbar, thoracic] = TRUNK_JOINTS.map(
    humanSpineCurve(pelvis, head.neck, inputs.spine),
  ) as
    [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  add("hips", null, pelvis, lumbar);
  add("spine", "hips", lumbar, thoracic);
  add("chest", "spine", thoracic, head.neck);

  add("neck", "chest", head.neck, head.atlas);
  add("atlas", "neck", head.atlas, head.skull);
  add("head", "atlas", head.skull, head.crown, head.crown);
  add("jaw", "head", head.jaw, head.chin, head.chin);
  for (const side of ["left", "right"] as const) {
    const { centre, front } = head.eyes[side];
    add(`${side}Eye`, "head", centre, front, front);
  }

  for (const side of ["left", "right"] as const) {
    const { bones: arm, hand }: IHumanLimbRest.IArm = limbs.arm(side);
    const [forward, height, lateral] = inputs.sternoclavicular;
    add(
      `${side}Shoulder`,
      "chest",
      [forward, height, side === "left" ? lateral : -lateral],
      arm.shoulder,
    );
    add(`${side}Scapula`, `${side}Shoulder`, arm.shoulder, arm.elbow);
    add(`${side}UpperArm`, `${side}Scapula`, arm.shoulder, arm.elbow);
    add(`${side}LowerArm`, `${side}UpperArm`, arm.elbow, arm.wrist);
    add(
      `${side}Hand`,
      `${side}LowerArm`,
      arm.wrist,
      hand.fingers.Middle.centres[0]!,
    );
    // The thumb's carpometacarpal and metacarpophalangeal joints are the ones
    // the hand's anatomy places, the IP at its proximal phalanx's share.
    chain(
      ["ThumbMetacarpal", "ThumbProximal", "ThumbDistal"].map(own),
      `${side}Hand`,
      hand.thumb,
    );
    for (const name of ["Index", "Middle", "Ring", "Little"] as const)
      chain(
        [`${name}Proximal`, `${name}Intermediate`, `${name}Distal`].map(own),
        `${side}Hand`,
        hand.fingers[name],
      );

    // Leg, foot and the five toes, the foot moved under the stance.
    const { hip, knee, ankle, foot, shift }: IHumanLimbRest.ILeg = limbs.leg(
      side,
    );
    function moved(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      return [p[0] + shift[0], p[1] + shift[1], p[2] + shift[2]];
    }
    const ball: AutoMovieVector3Tuple = moved(foot.ball);
    const transverse: AutoMovieVector3Tuple = moved(foot.transverse);
    add(`${side}UpperLeg`, "hips", hip, knee);
    add(`${side}LowerLeg`, `${side}UpperLeg`, knee, ankle);
    add(`${side}Foot`, `${side}LowerLeg`, ankle, ball);
    add(`${side}Subtalar`, `${side}Foot`, ankle, transverse);
    add(`${side}Midfoot`, `${side}Subtalar`, transverse, ball);
    foot.toes.forEach((toe: AutoMovieVector3Tuple[], i: number): void =>
      chain(
        (i === 0
          ? ["HalluxProximal", "HalluxDistal"]
          : ["Proximal", "Intermediate", "Distal"].map((part) => `Toe${i + 1}${part}`)
        ).map(own),
        `${side}Midfoot`,
        { centres: toe.map(moved) },
      ));

    function own(part: string): string {
      return `${side}${part}`;
    }
  }
  return bones;

  /** A digit's bones on its centres in order, the last one ending at the tip. */
  function chain(
    names: readonly string[],
    root: string,
    { centres }: Pick<IHumanHandBones.IDigit, "centres">,
  ): void {
    names.forEach((name: string, i: number): void => {
      const end: AutoMovieVector3Tuple = centres[i + 1]!;
      add(
        name,
        i === 0 ? root : names[i - 1]!,
        centres[i]!,
        end,
        i === names.length - 1 ? end : null,
      );
    });
  }
}

/**
 * The levels of the omphalion and the xiphion as shares of the way from the hips to
 * the neck. Source: de Leva 1996, J. Biomech. 29(9):1223-1230.
 */
const TRUNK_JOINTS: readonly number[] = [0.245, 0.617];
