import { AutoMovieEngineKinematics, AutoMovieEngineHumanoidJointAxes, AutoMovieEngineHumanoidRestFrame, AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanCanonicalSolids,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeleton,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanSex } from "../typings/AutoMovieHumanSex";
import { AutoMovieHumanCanonicalBind } from "./AutoMovieHumanCanonicalBind";
import { AutoMovieHumanCanonicalProfile as Profile } from "./AutoMovieHumanCanonicalProfile";
import type { AutoMovieHumanJointStrength } from "./internal/AutoMovieHumanJointStrength";

/**
 * A Human's polygon man on the engine's canonical humanoid rig, so a motion
 * written as canonical clinical poses drives the polygon man exactly as it
 * drives any other VRM humanoid.
 *
 * The canonical rig is the one `AutoMovieEngineHumanoidJointAxes` and `AutoMovieEngineHumanoidRestFrame`
 * read: the VRM 1.0 T-pose, right-handed, +Y up, the body facing +Z with its
 * left toward +X, identity rest rotations. Human registers +X forward, +Y up
 * and +Z toward its left-named limbs, a left-handed frame, so every point is
 * reflected by `(x, y, z) -> (z, y, x)` and a left-named limb then lies on the
 * anatomical left.
 *
 * The polygon man is built from joints and girth radii only, so the body is
 * prepared at the skeleton level, without Human's skin, lofts, head
 * surfaces or any solve of the detailed figure's curves. The canonical rig has no scapulohumeral rhythm, pelvic share or
 * resting abduction, which Human's own evaluator adds; a canonical pose moves
 * the polygon man by the rig's angles alone.
 */
export namespace AutoMovieHumanCanonicalBody {

  /**
   * Each finger's and the thumb's phalanx radius as a share of the hand's
   * girth radius (hand circumference over the metacarpal heads / 2 pi), by
   * bone. Read on the f1 reference's skin: each phalanx's girth on the plane
   * square to its bone at its middle (the proximal phalanx at 0.65 of its
   * length, past the webs), over f1's hand circumference of 184 mm (29.29 mm
   * radius). Ratios to the index finger at the same joint are 1.01 to 1.03
   * (middle), 0.94 to 0.96 (ring) and 0.84 to 0.87 (little), as the Greiner
   * 1991 database's joint breadths run (about 1.00, 0.93 and 0.82 to 0.85).
   * The thumb's metacarpal takes its proximal phalanx's share: its own
   * section runs through the thenar. One person's values, provisional
   * (#3205). Every finger at the stature girth (0.03 of stature, 8.38 mm on
   * f1) made the little finger as thick as the thumb, and a die held by the
   * ring and little fingers met the little finger's proximal phalanx before
   * its pad.
   */
  export const DIGIT_SHARES: Readonly<Record<string, number>> = {
    ThumbMetacarpal: 0.301,
    ThumbProximal: 0.301,
    ThumbDistal: 0.254,
    IndexProximal: 0.305,
    IndexIntermediate: 0.26,
    IndexDistal: 0.201,
    MiddleProximal: 0.308,
    MiddleIntermediate: 0.265,
    MiddleDistal: 0.207,
    RingProximal: 0.292,
    RingIntermediate: 0.251,
    RingDistal: 0.188,
    LittleProximal: 0.256,
    LittleIntermediate: 0.225,
    LittleDistal: 0.175,
  };

  /**
   * Prepare a Human's polygon man on the canonical rig from its parameters,
   * at the skeleton level: no skin, loft or head surface is built.
   *
   * The bind joints come from `AutoMovieHumanCanonicalBind`, which places
   * them by closed-form placement laws alone: no curve of the detailed figure
   * is built, fitted or measured, so the trunk joints stand on the line from
   * the mid-hip to the neck base instead of the detailed figure's converged
   * column axis. A body costs tens of milliseconds, nearly all of it the hull
   * search of its colliders. Each joint's girth
   * radius is perimeter / 2π of the person's own resolved circumference
   * (`AutoMovieHumanBodyAnatomy.resolve`): hip, waist, chest, neck and head
   * for the trunk and head, the arm at the axilla, the forearm, the hand, the
   * thigh, the calf, the ankle and the ball of the foot (0.8 of it at the
   * midfoot, as Human's rig has it); the jaw is 0.12 of the head radius as
   * Human's rig has it, the eye a 12 mm globe (Bekerman et al. 2014), each
   * finger's and the thumb's phalanx its own share of the hand's girth radius
   * (`DIGIT_SHARES`), and a toe the stature girth Human uses for an unlofted
   * digit (lesser toe 0.03, hallux 0.04 of stature).
   *
   * The joints then move onto the canonical rig: reflected from Human's
   * registered frame, each arm straightened along ±X by shortest arcs about
   * the shoulder, the elbow and the wrist and pronated until the palm faces
   * -Y, each finger straightened in the palm's plane along its own knuckle
   * line and the thumb's two hinges along its metacarpal (the bind holds a
   * relaxed hand, and a finger angle of zero is the extended finger, as in
   * the VRM T-pose and the Neutral-0 position), each thigh and shank straightened along -Y with the foot keeping its
   * bind orientation, and the whole body raised or lowered so its lowest foot
   * joint sphere touches the floor. Every humanoid-named joint becomes a rig
   * bone with an identity rest rotation, the toes bone at the hallux's
   * metatarsophalangeal joint, and every other joint rides its nearest
   * humanoid ancestor. The contact profile is built from the same joints and
   * radii (`AutoMovieHumanCanonicalProfile`), its colliders the convex hulls
   * of the drawn ring points, so contacts meet what is drawn.
   *
   * @param params The Human's parameters.
   * @param options Body mass in kilograms and the skeleton id.
   * @returns The canonical body.
   */
  export function prepare(
    params: IAutoMovieHumanParameters,
    options: IAutoMovieHumanCanonicalBody.IPrepareOptions,
  ): IAutoMovieHumanCanonicalBody.IBody {
    const anatomy: AutoMovieHumanCanonicalBind.IOutput =
      AutoMovieHumanCanonicalBind.of(params);
    const measures: IAutoMovieHumanBodyMeasures =
      AutoMovieHumanBodyAnatomy.resolve(params);
    const scale: number = measures.stature / anatomy.stature / 1000;
    const girth = (millimetres: number): number =>
      millimetres / 1000 / (2 * Math.PI);
    const headRadius: number = girth(params.head.circumference);
    const radius = (bone: string): number => {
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
      if (part.startsWith("Hallux")) return girth(0.04 * measures.stature);
      const digit: number | undefined = DIGIT_SHARES[part];
      if (digit !== undefined)
        return digit * girth(measures.handCircumference);
      return girth(0.03 * measures.stature);
    };
    return canonical(
      anatomy.bones.map((b) => ({
        bone: b.bone,
        parent: b.parent,
        position: AutoMovieEngineVector3.scale(vector(b.position), scale),
        tip: b.tip === null ? null : AutoMovieEngineVector3.scale(vector(b.tip), scale),
        radius: radius(b.bone),
      })),
      {
        ...options,
        person: {
          male: AutoMovieHumanBodyAnatomy.sexOf(params) === AutoMovieHumanSex.Male,
          height: measures.stature / 1000,
          mass: options.mass,
        },
      },
    );
  }

  /**
   * Place every Human joint under a canonical pose: forward kinematics of the
   * rig with `AutoMovieEngineHumanoidJointAxes` and `AutoMovieEngineHumanoidRestFrame`, each joint
   * carried rigidly by its carrier bone.
   *
   * @param body The canonical body.
   * @param pose A canonical pose of its skeleton.
   * @returns Placements in the order of `body.joints`.
   */
  export function place(body: IAutoMovieHumanCanonicalBody.IBody, pose: IAutoMoviePose): IAutoMovieHumanCanonicalBody.IPlacement[] {
    const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      new Map(
        AutoMovieEngineKinematics.resolvePose(
          pose,
          body.skeleton,
          AutoMovieEngineHumanoidJointAxes,
          AutoMovieEngineHumanoidRestFrame,
        ).map(
          (
            r: IAutoMovieResolvedBone,
          ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [r.bone, r],
        ),
      );
    const rest: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
    for (const bone of body.skeleton.bones)
      rest.set(
        bone.bone,
        AutoMovieEngineVector3.add(
          bone.parent === null
            ? AutoMovieEngineVector3.create(0, 0, 0)
            : rest.get(bone.parent)!,
          bone.rest.translation,
        ),
      );
    return body.joints.map((joint: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanCanonicalBody.IPlacement => {
      const r: IAutoMovieResolvedBone = resolved.get(joint.carrier)!;
      return {
        bone: joint.bone,
        position: AutoMovieEngineVector3.add(
          r.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            r.worldRotation,
            AutoMovieEngineVector3.subtract(vector(joint.position), rest.get(joint.carrier)!),
          ),
        ),
        rotation: r.worldRotation,
      };
    });
  }

  /**
   * The polygon drawing's input for a canonical body and pose, in Human's
   * registered frame: rest bones and placements reflected back by
   * `(x, y, z) -> (z, y, x)`. The drawing's parent must carry that same
   * reflection (`REFLECTION`, a column-major 4x4) so the figure shows in the
   * canonical world; a reflected world matrix keeps faces outward because
   * three.js reverses winding for it.
   *
   * @param body The canonical body.
   * @param pose A canonical pose; omitted, the T-pose rest.
   * @returns Rest bones and placements in Human's frame.
   */
  export function display(
    body: IAutoMovieHumanCanonicalBody.IBody,
    pose?: IAutoMoviePose,
  ): Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> {
    const flip = (p: readonly number[]): [number, number, number] => [
      p[2]!,
      p[1]!,
      p[0]!,
    ];
    const bones: IAutoMovieHumanBindBone[] = body.joints.map(
      (j: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanBindBone => ({
        bone: j.bone,
        parent: j.parent,
        position: flip(j.position),
        tip: j.tip === null ? null : flip(j.tip),
        radius: j.radius,
      }),
    );
    const posed: IAutoMovieHumanBonePlacement[] =
      pose === undefined
        ? bones.map(
            (
              b: IAutoMovieHumanBindBone,
            ): IAutoMovieHumanBonePlacement => ({
              bone: b.bone,
              position: [...b.position],
              rotation: [0, 0, 0, 1],
            }),
          )
        : place(body, pose).map(
            (p: IAutoMovieHumanCanonicalBody.IPlacement): IAutoMovieHumanBonePlacement => {
              const q: IAutoMovieQuaternion = reflectRotation(p.rotation);
              return {
                bone: p.bone,
                position: flip([p.position.x, p.position.y, p.position.z]),
                rotation: [q.x, q.y, q.z, q.w],
              };
            },
          );
    return { bones, posed };
  }

  /** The reflection between Human's frame and the canonical one, column-major 4x4. */
  export const REFLECTION: readonly number[] = [
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1,
  ];
}

/*
 * One bind joint in Human's frame, metres.
 */
interface IBind {
  bone: string;
  parent: string | null;
  position: IAutoMovieVector3;
  tip: IAutoMovieVector3 | null;
  radius: number;
}

/*
 * Reflect bind joints into the canonical frame, straighten them into the T-pose, floor them and build the rig and profile.
 */
function canonical(
  bind: readonly IBind[],
  options: { mass: number; id: string; person: AutoMovieHumanJointStrength.IPerson },
): IAutoMovieHumanCanonicalBody.IBody {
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
    turnOf.set(bone.bone, AutoMovieEngineQuaternion.identity());
  }
  const descendants = (root: string): string[] => [
    root,
    ...(children.get(root) ?? []).flatMap(descendants),
  ];
  const turn = (
    bones: readonly string[],
    rotation: IAutoMovieQuaternion,
    pivot: IAutoMovieVector3,
  ): void => {
    const move = (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(rotation, AutoMovieEngineVector3.subtract(p, pivot)),
      );
    for (const bone of bones) {
      position.set(bone, move(position.get(bone)!));
      const end: IAutoMovieVector3 | null = tip.get(bone)!;
      tip.set(bone, end === null ? null : move(end));
      turnOf.set(bone, AutoMovieEngineQuaternion.multiply(rotation, turnOf.get(bone)!));
    }
  };
  const align = (
    side: string,
    from: string,
    to: string,
    direction: IAutoMovieVector3,
  ): void => {
    const pivot: IAutoMovieVector3 = position.get(`${side}${from}`)!;
    turn(
      descendants(`${side}${from}`),
      AutoMovieEngineMath.rotationBetween(
        AutoMovieEngineVector3.subtract(position.get(`${side}${to}`)!, pivot),
        direction,
      ),
      pivot,
    );
  };
  const straighten = (
    chain: readonly string[],
    direction: IAutoMovieVector3,
  ): void => {
    chain.forEach((bone: string, i: number): void => {
      const pivot: IAutoMovieVector3 = position.get(bone)!;
      const end: IAutoMovieVector3 | null =
        i + 1 < chain.length ? position.get(chain[i + 1]!)! : tip.get(bone)!;
      if (end === null) return;
      turn(
        descendants(bone),
        AutoMovieEngineMath.rotationBetween(AutoMovieEngineVector3.subtract(end, pivot), direction),
        pivot,
      );
    });
  };
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, -1, 0);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.create(sign, 0, 0);
    align(side, "UpperArm", "LowerArm", lateral);
    align(side, "LowerArm", "Hand", lateral);
    align(side, "Hand", "MiddleProximal", lateral);

    // Pronate about the now-lateral forearm until the volar normal,
    // sign * (along x (index - little)), faces -Y.
    const hand: IAutoMovieVector3 = position.get(`${side}Hand`)!;
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(position.get(`${side}MiddleProximal`)!, hand),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      position.get(`${side}IndexProximal`)!,
      position.get(`${side}LittleProximal`)!,
    );
    const volar: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.cross(along, across), sign),
    );
    const angle: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(AutoMovieEngineVector3.cross(volar, down), lateral),
        AutoMovieEngineVector3.dot(volar, down),
      ) *
        180) /
      Math.PI;
    turn(
      descendants(`${side}LowerArm`),
      AutoMovieEngineQuaternion.fromAxisAngle(lateral, angle),
      position.get(`${side}LowerArm`)!,
    );

    // Straight digits: the bind holds a relaxed hand, and a clinical zero is
    // the extended one (Neutral-0), so each finger lies in the palm's plane
    // along its own knuckle line and the thumb's two hinges continue its
    // metacarpal.
    for (const finger of ["Index", "Middle", "Ring", "Little"] as const) {
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        position.get(`${side}${finger}Intermediate`)!,
        position.get(`${side}${finger}Proximal`)!,
      );
      straighten(
        [
          `${side}${finger}Proximal`,
          `${side}${finger}Intermediate`,
          `${side}${finger}Distal`,
        ],
        AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.create(line.x, 0, line.z)),
      );
    }
    straighten(
      [`${side}ThumbProximal`, `${side}ThumbDistal`],
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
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
      AutoMovieEngineQuaternion.inverse(turnOf.get(`${side}Foot`)!),
      position.get(`${side}Foot`)!,
    );
  }

  // Floor: the lowest foot joint sphere touches Y = 0.
  let floor: number = Infinity;
  for (const bone of bind)
    if (/(Foot|Subtalar|Midfoot|Hallux|Toe\d)/.test(bone.bone))
      for (const p of [position.get(bone.bone)!, tip.get(bone.bone)!])
        if (p !== null) floor = Math.min(floor, p.y - bone.radius);
  const lift = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: p.x,
    y: p.y - floor,
    z: p.z,
  });
  for (const bone of bind) {
    position.set(bone.bone, lift(position.get(bone.bone)!));
    const end: IAutoMovieVector3 | null = tip.get(bone.bone)!;
    tip.set(bone.bone, end === null ? null : lift(end));
  }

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
  const add = (
    bone: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    at: IAutoMovieVector3,
  ): void => {
    placed.set(bone, at);
    bones.push({
      bone,
      parent,
      rest: {
        translation: AutoMovieEngineVector3.subtract(
          at,
          parent === null ? AutoMovieEngineVector3.create(0, 0, 0) : placed.get(parent)!,
        ),
        rotation: AutoMovieEngineQuaternion.identity(),
        scale: AutoMovieEngineVector3.create(1, 1, 1),
      },
      constraint: null,
    });
  };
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
    profile: Profile.build(
      new Map(
        bind.map((bone: IBind): [string, IAutoMovieHumanCanonicalSolids.IJoint] => [
          bone.bone,
          {
            parent: bone.parent,
            carrier: carrier.get(bone.bone)!,
            position: position.get(bone.bone)!,
            tip: tip.get(bone.bone)!,
            radius: bone.radius,
          },
        ]),
      ),
      options.mass,
      options.id,
      options.person,
    ),
    joints: bind.map((bone: IBind): IAutoMovieHumanCanonicalBody.IJoint => {
      const p: IAutoMovieVector3 = position.get(bone.bone)!;
      const end: IAutoMovieVector3 | null = tip.get(bone.bone)!;
      return {
        bone: bone.bone,
        parent: bone.parent,
        carrier: carrier.get(bone.bone)!,
        position: [p.x, p.y, p.z],
        tip: end === null ? null : [end.x, end.y, end.z],
        radius: bone.radius,
      };
    }),
  };
}

/*
 * The reflection `(x, y, z) -> (z, y, x)` from Human's frame to the canonical one.
 */
function reflect(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.z, y: v.y, z: v.x };
}

/*
 * A rotation conjugated by the reflection: its axis reflects and its sense reverses.
 */
function reflectRotation(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
}

/*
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

/*
 * The side of a toe joint, or null for any other joint.
 */
function toeSide(bone: string): string | null {
  const m: RegExpExecArray | null = /^(left|right)(Hallux|Toe\d)/.exec(bone);
  return m === null ? null : m[1]!;
}

/*
 * A tuple as a vector.
 */
function vector(p: readonly number[]): IAutoMovieVector3 {
  return { x: p[0]!, y: p[1]!, z: p[2]! };
}
