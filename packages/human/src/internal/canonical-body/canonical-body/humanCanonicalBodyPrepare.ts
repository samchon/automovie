import {
  AutoMovieGeometryHumanoidRomOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanCanonicalSolids,
  IAutoMovieHumanParameters,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { humanBodyAnatomyPrepare } from "../../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../../body-anatomy/body-sources/humanBodySourcesCreate";
import type { IHumanJointStrengthPerson } from "../../joint/read-human-joint-strength/IHumanJointStrengthPerson";
import { humanCanonicalBindFromSources } from "../canonical-bind/humanCanonicalBindFromSources";
import { humanDigitAxes } from "../../model/humanDigitAxes";
import { humanCanonicalProfileBuild } from "../canonical-profile/humanCanonicalProfileBuild";
import { humanCanonicalBodyDimensions } from "./humanCanonicalBodyDimensions";
import { humanCanonicalBodyStations } from "./humanCanonicalBodyStations";

/**
 * Prepare the stock skeleton, joint map and contact profile once for a
 * performer. Preparation scales the Human bind to metres, reflects it and
 * straightens the arms, fingers and legs into the canonical T-pose. The feet
 * keep their bind orientation. The bind's floor, on which the measured heel
 * planes lie, moves to Y = 0 with the lower foot, and each heel plane follows
 * the final ankle translation. Each toe's joints take its pad's half depth.
 *
 * Each humanoid joint has identity rest rotation and states its range and axes,
 * each finger and thumb those of its own bones. Extra Human joints follow their rig carriers, and the
 * hallux root sets the toes pivot. The stock profile reads the same joint
 * centres, girth radii and heel planes as the drawing. The ear ray starts at the measured upper ear station relative to
 * the head. Girth radii use the resolved circumferences divided by 2π, with
 * the jaw and eyes using model conventions. Each hand scales its digit
 * tapes independently. The anthropometry carries the hand breadth across the
 * knuckles, the mean of both hands' given breadths, a hand without one taking
 * the breadth its body predicts from stature and hand circumference
 * (`AutoMovieHumanArmConstruction.expected`).
 *
 * @param params Human measurements and shape parameters used by the stock
 *   bind and girth laws.
 * @param options Required positive body mass in kilograms and the
 *   skeleton/profile id.
 * @returns A canonical T-pose body in metres, reusable for placement, drawing
 *   and contact, with the identity measures the rig cannot give.
 */
export function humanCanonicalBodyPrepare(
  params: IAutoMovieHumanParameters,
  options: IAutoMovieHumanCanonicalBody.IPrepareOptions,
): IAutoMovieHumanCanonicalBody.IBody {
  const definition = humanBodyAnatomyPrepare(params);
  const sources = humanBodySourcesCreate(definition);
  const anatomy: AutoMovieHumanCanonicalBind.IOutput =
    humanCanonicalBindFromSources(sources);
  const { measures } = definition;
  const scale: number = measures.stature / anatomy.stature / 1000;
  const hands = sources.limbs.arms;
  const rig: Omit<IAutoMovieHumanCanonicalBody.IBody, "anthropometry"> =
    canonical(
      humanCanonicalBodyDimensions(definition, sources, anatomy, scale),
      {
        ...options,
        person: {
          male: measures.sex === AutoMovieHumanSex.Male,
          height: measures.stature / 1000,
          mass: options.mass,
        },
      },
    );
  const [forward, up] = anatomy.earRayOffset;
  rig.profile.earRayOrigin = { x: 0, y: up * scale, z: forward * scale };
  // Each hand's breadth across its knuckles as the person's identity sets
  // it: the given hand measure, or the breadth the body predicts from its
  // stature and hand tape (world millimetres), as the arm construction reads
  // a hand without measures.
  return {
    ...rig,
    anthropometry: {
      handBreadth:
        (hands.left.breadth + hands.right.breadth) / 2 / hands.scale / 1000,
    },
  };
}

/**
 * One bind joint in Human's frame, metres.
 */
type IBind = ReturnType<typeof humanCanonicalBodyDimensions>[number];

/**
 * Reflect bind joints into the canonical frame, straighten them into the T-pose, floor them and build the rig and profile.
 */
function canonical(
  bind: readonly IBind[],
  options: ICanonicalOptions,
): Omit<IAutoMovieHumanCanonicalBody.IBody, "anthropometry"> {
  const { position, tip } = humanCanonicalBodyStations(bind);

  // Canonical preparation restores each foot's original orientation. Its
  // longitudinal plane therefore follows just the ankle's final translation.
  const heels: Map<string, IAutoMovieVector3> = new Map();
  const middles: Map<string, IAutoMovieVector3> = new Map();
  const balls: Map<string, IAutoMovieVector3> = new Map();
  for (const bone of bind)
    for (const [found, into] of [
      [bone.heel, heels],
      [bone.heelMiddle, middles],
      [bone.ballMiddle, balls],
    ] as const)
      if (found !== undefined)
        into.set(
          bone.bone,
          AutoMovieGeometryVector3.add(
            position.get(bone.bone)!,
            reflect(AutoMovieGeometryVector3.subtract(found, bone.position)),
          ),
        );

  const carrier: Map<string, AutoMovieHumanoidBone> = new Map();
  for (const bone of bind) {
    const toe: string | null = toeSide(bone.bone);
    carrier.set(
      bone.bone,
      toe !== null
        ? (`${toe}Toes` as AutoMovieHumanoidBone)
        : HUMANOID.has(bone.bone)
          ? (bone.bone as AutoMovieHumanoidBone)
          : carrier.get(bone.parent!)!,
    );
  }
  const bones: IAutoMovieBone[] = [];
  const placed: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
  function add(
    bone: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    at: IAutoMovieVector3,
  ): void {
    placed.set(bone, at);
    bones.push({
      bone,
      parent,
      rest: {
        translation: AutoMovieGeometryVector3.subtract(
          at,
          parent === null
            ? AutoMovieGeometryVector3.create(0, 0, 0)
            : placed.get(parent)!,
        ),
        rotation: AutoMovieGeometryQuaternion.identity(),
        scale: AutoMovieGeometryVector3.create(1, 1, 1),
      },
      constraint: null,
    });
  }
  for (const bone of bind) {
    const toe: string | null = toeSide(bone.bone);
    if (toe !== null && bone.bone === `${toe}HalluxProximal`)
      add(
        `${toe}Toes` as AutoMovieHumanoidBone,
        `${toe}Foot` as AutoMovieHumanoidBone,
        position.get(bone.bone)!,
      );
    if (HUMANOID.has(bone.bone))
      add(
        bone.bone as AutoMovieHumanoidBone,
        bone.parent === null ? null : carrier.get(bone.parent)!,
        position.get(bone.bone)!,
      );
  }
  const digits = humanDigitAxes(bones);
  return {
    skeleton: AutoMovieGeometryHumanoidRomOperations.stateHumanoid({
      id: options.id,
      bones: bones.map((bone: IAutoMovieBone): IAutoMovieBone => {
        const axes = digits.get(bone.bone);
        return axes ? { ...bone, axes } : bone;
      }),
    }),
    profile: humanCanonicalProfileBuild(
      new Map(
        bind.map(
          (bone: IBind): [string, IAutoMovieHumanCanonicalSolids.IJoint] => {
            const heel: IAutoMovieVector3 | undefined = heels.get(bone.bone);
            return [
              bone.bone,
              {
                parent: bone.parent,
                carrier: carrier.get(bone.bone)!,
                position: position.get(bone.bone)!,
                tip: tip.get(bone.bone)!,
                radius: bone.radius,
                ...(bone.wristRadius === undefined ? {} : { wristRadius: bone.wristRadius }),
                ...(bone.section === undefined ? {} : { section: bone.section }),
                ...(heel === undefined ? {} : { heel }),
                ...(middles.has(bone.bone) ? { heelMiddle: middles.get(bone.bone)! } : {}),
                ...(bone.heelBreadth === undefined ? {} : { heelBreadth: bone.heelBreadth }),
                ...(balls.has(bone.bone) ? { ballMiddle: balls.get(bone.bone)! } : {}),
                ...(bone.ballBreadth === undefined ? {} : { ballBreadth: bone.ballBreadth }),
              },
            ];
          },
        ),
      ),
      options.mass,
      options.id,
      options.person,
    ),
    joints: bind.map((bone: IBind): IAutoMovieHumanCanonicalBody.IJoint => {
      const p: IAutoMovieVector3 = position.get(bone.bone)!;
      const end: IAutoMovieVector3 | null = tip.get(bone.bone)!;
      const heel: IAutoMovieVector3 | undefined = heels.get(bone.bone);
      return {
        bone: bone.bone,
        parent: bone.parent,
        carrier: carrier.get(bone.bone)!,
        position: [p.x, p.y, p.z],
        tip: end === null ? null : [end.x, end.y, end.z],
        radius: bone.radius,
        ...(bone.wristRadius === undefined ? {} : { wristRadius: bone.wristRadius }),
        ...(bone.section === undefined ? {} : { section: bone.section }),
        ...(heel === undefined ? {} : { heel: [heel.x, heel.y, heel.z] }),
        ...(middles.has(bone.bone)
          ? { heelMiddle: [middles.get(bone.bone)!.x, middles.get(bone.bone)!.y, middles.get(bone.bone)!.z] }
          : {}),
        ...(bone.heelBreadth === undefined ? {} : { heelBreadth: bone.heelBreadth }),
        ...(balls.has(bone.bone)
          ? { ballMiddle: [balls.get(bone.bone)!.x, balls.get(bone.bone)!.y, balls.get(bone.bone)!.z] }
          : {}),
        ...(bone.ballBreadth === undefined ? {} : { ballBreadth: bone.ballBreadth }),
      };
    }),
  };
}

/**
 * The reflection `(x, y, z) -> (z, y, x)` from Human's frame to the canonical one.
 */
function reflect(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.z, y: v.y, z: v.x };
}

/**
 * Every humanoid bone id, telling Human's own joints apart.
 */
const HUMANOID: ReadonlySet<string> = new Set<string>([
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftEye",
  "rightEye",
  "jaw",
  ...(["left", "right"] as const).flatMap((s: string): string[] =>
    [
      "Shoulder",
      "UpperArm",
      "LowerArm",
      "Hand",
      "UpperLeg",
      "LowerLeg",
      "Foot",
      "Toes",
      "ThumbMetacarpal",
      "ThumbProximal",
      "ThumbDistal",
      ...["Index", "Middle", "Ring", "Little"].flatMap((d: string): string[] =>
        ["Proximal", "Intermediate", "Distal"].map(
          (k: string): string => `${d}${k}`,
        ),
      ),
    ].map((b: string): string => `${s}${b}`),
  ),
]);

/**
 * The side of a toe joint, or null for any other joint.
 */
function toeSide(bone: string): string | null {
  const m: RegExpExecArray | null = /^(left|right)(Hallux|Toe\d)/.exec(bone);
  return m === null ? null : m[1]!;
}

interface ICanonicalOptions {
  mass: number;
  id: string;
  person: IHumanJointStrengthPerson;
}
