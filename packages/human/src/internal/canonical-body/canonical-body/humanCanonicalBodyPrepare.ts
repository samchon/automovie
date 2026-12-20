import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanCanonicalSolids,
  IAutoMovieHumanParameters,
  IAutoMovieQuaternion,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { humanBodyAnatomyPrepare } from "../../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawSourcesFromDefinition } from "../../body-anatomy/body-law/humanBodyLawSourcesFromDefinition";
import type { IHumanJointStrengthPerson } from "../../joint/read-human-joint-strength/IHumanJointStrengthPerson";
import { humanCanonicalBindFromSources } from "../canonical-bind/humanCanonicalBindFromSources";
import { humanCanonicalProfileBuild } from "../canonical-profile/humanCanonicalProfileBuild";
import { humanCanonicalBodyDigitRadii } from "./humanCanonicalBodyDigitRadii";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

/**
 * Prepare the stock skeleton, joint map and contact profile once for a
 * performer. Preparation scales the Human bind to metres, reflects it and
 * straightens the arms, fingers and legs into the canonical T-pose. The feet
 * keep their bind orientation. The bind's floor, on which the measured heel
 * planes lie, moves to Y = 0 with the lower foot, and each heel plane follows
 * the final ankle translation. Each toe's joints take its pad's half depth.
 *
 * Each humanoid joint has identity rest rotation. Extra Human joints follow
 * their rig carriers, and the hallux root sets the toes pivot. The stock
 * profile reads the same joint centres, girth radii and heel planes as the
 * drawing. The ear ray starts at the measured upper ear station relative to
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
  const sources = humanBodyLawSourcesFromDefinition(definition);
  const anatomy: AutoMovieHumanCanonicalBind.IOutput =
    humanCanonicalBindFromSources(sources);
  const { measures } = definition;
  const scale: number = measures.stature / anatomy.stature / 1000;
  function girth(millimetres: number): number {
    return millimetres / 1000 / (2 * Math.PI);
  }
  const headRadius: number = girth(params.head.circumference);
  const wristRadius = girth(measures.wristCircumference);
  const hands = sources.limbs.arms;
  const left = humanCanonicalBodyDigitRadii(
    measures.sex,
    hands.left.length / hands.scale,
  );
  const right = hands.left.length === hands.right.length
    ? left
    : humanCanonicalBodyDigitRadii(
        measures.sex,
        hands.right.length / hands.scale,
      );
  // A single observed caliper also constrains the inferred companion
  // dimension. Only a site without observations uses the stock ring.
  const sections: Record<string, IAutoMovieResolveHumanoidRingModules.ISection> = {};
  if (definition.sections.chest)
    sections.chest = {
      breadth: measures.chestBreadth / 1000,
      depth: measures.chestDepth / 1000,
    };
  if (definition.sections.waist)
    sections.spine = {
      breadth: measures.waistBreadth / 1000,
      depth: measures.waistDepth / 1000,
      height: measures.waistHeight / 1000,
    };
  if (definition.sections.hip)
    sections.hips = {
      breadth: measures.hipBreadth / 1000,
      depth: measures.buttockDepth / 1000,
    };
  function radius(bone: string): number {
    const part: string = bone.replace(/^(left|right)/u, "");
    if (bone === "hips") return girth(measures.hipCircumference);
    if (bone === "spine") return girth(measures.waistCircumference);
    if (bone === "chest") return girth(measures.chestCircumference);
    if (bone === "neck" || bone === "atlas")
      return girth(measures.neckCircumference);
    if (bone === "head") return headRadius;
    if (bone === "jaw") return 0.12 * headRadius;
    if (part === "Eye") return 0.012;
    if (part === "Shoulder" || part === "Scapula" || part === "UpperArm")
      return girth(measures.axillaryArmCircumference);
    if (part === "LowerArm") return girth(measures.forearmCircumference);
    if (part === "Hand") return girth(measures.handCircumference);
    if (part === "UpperLeg") return girth(measures.thighCircumference);
    if (part === "LowerLeg") return girth(measures.calfCircumference);
    if (part === "Foot" || part === "Subtalar")
      return girth(measures.ankleCircumference);
    if (part === "Midfoot")
      return 0.8 * girth(measures.ballOfFootCircumference);
    const toe: RegExpExecArray | null = /^(left|right)(?:Hallux|Toe(\d))/u.exec(bone);
    if (toe !== null)
      return anatomy.toeRadii[toe[1] as "left" | "right"][toe[2] === undefined ? 0 : Number(toe[2]) - 1]! * scale;
    const digit = (bone.startsWith("left") ? left : right)[part];
    if (digit !== undefined) return digit;
    return girth(0.03 * measures.stature);
  }
  const rig: Omit<IAutoMovieHumanCanonicalBody.IBody, "anthropometry"> =
    canonical(
      anatomy.bones.map(
        (b): IBind => ({
          bone: b.bone,
          parent: b.parent,
          position: AutoMovieGeometryVector3.scale(humanCanonicalBodyVector(b.position), scale),
          tip:
            b.tip === null
              ? null
              : AutoMovieGeometryVector3.scale(humanCanonicalBodyVector(b.tip), scale),
          radius: radius(b.bone),
          ...(b.bone.endsWith("Hand") ? { wristRadius } : {}),
          ...(Object.hasOwn(sections, b.bone) ? { section: sections[b.bone]! } : {}),
          ...(b.bone === "leftFoot" || b.bone === "rightFoot"
            ? {
                heel: AutoMovieGeometryVector3.scale(
                  humanCanonicalBodyVector(
                    anatomy.heels[b.bone === "leftFoot" ? "left" : "right"],
                  ),
                  scale,
                ),
                heelMiddle: AutoMovieGeometryVector3.scale(
                  humanCanonicalBodyVector(
                    anatomy.heelMiddles[b.bone === "leftFoot" ? "left" : "right"],
                  ),
                  scale,
                ),
                heelBreadth: measures.heelBreadth / 1000,
                ballMiddle: AutoMovieGeometryVector3.scale(
                  humanCanonicalBodyVector(
                    anatomy.ballMiddles[b.bone === "leftFoot" ? "left" : "right"],
                  ),
                  scale,
                ),
                ballBreadth: anatomy.ballBreadths[b.bone === "leftFoot" ? "left" : "right"] * scale,
              }
            : {}),
        }),
      ),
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
interface IBind {
  wristRadius?: number;
  section?: IAutoMovieResolveHumanoidRingModules.ISection;
  bone: string;
  parent: string | null;
  position: IAutoMovieVector3;
  tip: IAutoMovieVector3 | null;
  radius: number;
  heel?: IAutoMovieVector3;
  heelMiddle?: IAutoMovieVector3;
  heelBreadth?: number;
  ballMiddle?: IAutoMovieVector3;
  ballBreadth?: number;
}

/**
 * Reflect bind joints into the canonical frame, straighten them into the T-pose, floor them and build the rig and profile.
 */
function canonical(
  bind: readonly IBind[],
  options: ICanonicalOptions,
): Omit<IAutoMovieHumanCanonicalBody.IBody, "anthropometry"> {
  const children: Map<string, string[]> = new Map();
  for (const bone of bind)
    if (bone.parent !== null)
      children.set(bone.parent, [
        ...(children.get(bone.parent) ?? []),
        bone.bone,
      ]);
  const position: Map<string, IAutoMovieVector3> = new Map();
  const tip: Map<string, IAutoMovieVector3 | null> = new Map();
  const turnOf: Map<string, IAutoMovieQuaternion> = new Map();
  for (const bone of bind) {
    position.set(bone.bone, reflect(bone.position));
    tip.set(bone.bone, bone.tip === null ? null : reflect(bone.tip));
    turnOf.set(bone.bone, AutoMovieGeometryQuaternion.identity());
  }
  function descendants(root: string): string[] {
    return [root, ...(children.get(root) ?? []).flatMap(descendants)];
  }
  function turn(
    bones: readonly string[],
    rotation: IAutoMovieQuaternion,
    pivot: IAutoMovieVector3,
  ): void {
    function move(p: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieGeometryVector3.add(
        pivot,
        AutoMovieGeometryQuaternion.rotateVector(
          rotation,
          AutoMovieGeometryVector3.subtract(p, pivot),
        ),
      );
    }
    for (const bone of bones) {
      position.set(bone, move(position.get(bone)!));
      const end: IAutoMovieVector3 | null = tip.get(bone)!;
      tip.set(bone, end === null ? null : move(end));
      turnOf.set(
        bone,
        AutoMovieGeometryQuaternion.multiply(rotation, turnOf.get(bone)!),
      );
    }
  }
  function align(
    side: string,
    from: string,
    to: string,
    direction: IAutoMovieVector3,
  ): void {
    const pivot: IAutoMovieVector3 = position.get(`${side}${from}`)!;
    turn(
      descendants(`${side}${from}`),
      AutoMovieGeometryMath.rotationBetween(
        AutoMovieGeometryVector3.subtract(position.get(`${side}${to}`)!, pivot),
        direction,
      ),
      pivot,
    );
  }
  function straighten(
    chain: readonly string[],
    direction: IAutoMovieVector3,
  ): void {
    chain.forEach((bone: string, i: number): void => {
      const pivot: IAutoMovieVector3 = position.get(bone)!;
      const end: IAutoMovieVector3 | null =
        i + 1 < chain.length ? position.get(chain[i + 1]!)! : tip.get(bone)!;
      if (end === null) return;
      turn(
        descendants(bone),
        AutoMovieGeometryMath.rotationBetween(
          AutoMovieGeometryVector3.subtract(end, pivot),
          direction,
        ),
        pivot,
      );
    });
  }
  const down: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, -1, 0);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const lateral: IAutoMovieVector3 = AutoMovieGeometryVector3.create(sign, 0, 0);
    align(side, "UpperArm", "LowerArm", lateral);
    align(side, "LowerArm", "Hand", lateral);
    align(side, "Hand", "MiddleProximal", lateral);

    // Pronate about the now-lateral forearm until the volar normal,
    // sign * (along x (index - little)), faces -Y.
    const hand: IAutoMovieVector3 = position.get(`${side}Hand`)!;
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(
        position.get(`${side}MiddleProximal`)!,
        hand,
      ),
    );
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      position.get(`${side}IndexProximal`)!,
      position.get(`${side}LittleProximal`)!,
    );
    const volar: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.cross(along, across),
        sign,
      ),
    );
    const angle: number =
      (Math.atan2(
        AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.cross(volar, down),
          lateral,
        ),
        AutoMovieGeometryVector3.dot(volar, down),
      ) *
        180) /
      Math.PI;
    turn(
      descendants(`${side}LowerArm`),
      AutoMovieGeometryQuaternion.prepareAxisAngle(lateral)(angle),
      position.get(`${side}LowerArm`)!,
    );

    // Straight digits: the bind holds a relaxed hand, and a clinical zero is
    // the extended one (Neutral-0), so each finger lies in the palm's plane
    // along its own knuckle line and the thumb's two hinges continue its
    // metacarpal.
    for (const finger of ["Index", "Middle", "Ring", "Little"] as const) {
      const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        position.get(`${side}${finger}Intermediate`)!,
        position.get(`${side}${finger}Proximal`)!,
      );
      straighten(
        [
          `${side}${finger}Proximal`,
          `${side}${finger}Intermediate`,
          `${side}${finger}Distal`,
        ],
        AutoMovieGeometryVector3.normalize(
          AutoMovieGeometryVector3.create(line.x, 0, line.z),
        ),
      );
    }
    straighten(
      [`${side}ThumbProximal`, `${side}ThumbDistal`],
      AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.subtract(
          position.get(`${side}ThumbProximal`)!,
          position.get(`${side}ThumbMetacarpal`)!,
        ),
      ),
    );

    // Straight legs; each foot turns back to its bind orientation.
    align(side, "UpperLeg", "LowerLeg", down);
    align(side, "LowerLeg", "Foot", down);
    turn(
      descendants(`${side}Foot`),
      AutoMovieGeometryQuaternion.inverse(turnOf.get(`${side}Foot`)!),
      position.get(`${side}Foot`)!,
    );
  }

  // Floor: the bind's own floor, on which each heel point lies, moves to
  // Y = 0 with the lower foot.
  let floor: number = Infinity;
  for (const bone of bind)
    if (bone.heel !== undefined)
      floor = Math.min(
        floor,
        position.get(bone.bone)!.y + bone.heel.y - bone.position.y,
      );
  if (!Number.isFinite(floor))
    throw new Error("A canonical body needs both feet's heel points");
  function lift(p: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: p.x,
      y: p.y - floor,
      z: p.z,
    };
  }
  for (const bone of bind) {
    position.set(bone.bone, lift(position.get(bone.bone)!));
    const end: IAutoMovieVector3 | null = tip.get(bone.bone)!;
    tip.set(bone.bone, end === null ? null : lift(end));
  }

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
  return {
    skeleton: { id: options.id, bones },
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
