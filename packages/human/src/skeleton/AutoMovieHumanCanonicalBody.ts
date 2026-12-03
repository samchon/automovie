import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanArmConstruction } from "../generation/AutoMovieHumanArmConstruction";
import { AutoMovieHumanBodyAnatomy } from "../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanSex } from "../typings/AutoMovieHumanSex";
import { AutoMovieHumanCanonicalBind } from "./AutoMovieHumanCanonicalBind";
import { AutoMovieHumanCanonicalProfile } from "./AutoMovieHumanCanonicalProfile";
import type { AutoMovieHumanJointStrength } from "./internal/AutoMovieHumanJointStrength";

/**
 * Prepare and pose the stock polygon body on the canonical VRM T-pose rig. The
 * rig is right-handed with +Y up, +Z forward, and +X toward the body's left.
 * The draw data uses Human's registered axes (+X forward, +Y up, +Z left). The
 * two frames are related by swapping X and Z.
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
   * Prepare the stock skeleton, joint map and contact profile once for a
   * performer. Preparation scales the Human bind to metres, reflects it and
   * straightens the arms, fingers and legs into the canonical T-pose. The feet
   * keep their bind orientation. The lowest foot joint or tip sphere touches Y
   * = 0, and each measured heel plane follows the final ankle translation.
   *
   * Each humanoid joint has identity rest rotation. Extra Human joints follow
   * their rig carriers, and the hallux root sets the toes pivot. The stock
   * profile reads the same joint centres, girth radii and heel planes as the
   * drawing. The ear ray starts at the measured upper ear station relative to
   * the head. Girth radii use the resolved circumferences divided by 2π, with
   * the stock jaw and eye radii supplied by their model conventions and each
   * finger's and the thumb's phalanx its own share of the hand's girth radius
   * (`DIGIT_SHARES`). The anthropometry carries the hand breadth across the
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
  export function prepare(
    params: IAutoMovieHumanParameters,
    options: IAutoMovieHumanCanonicalBody.IPrepareOptions,
  ): IAutoMovieHumanCanonicalBody.IBody {
    const anatomy: AutoMovieHumanCanonicalBind.IOutput =
      AutoMovieHumanCanonicalBind.of(params);
    const measures: IAutoMovieHumanBodyMeasures =
      AutoMovieHumanBodyAnatomy.resolve(params);
    const scale: number = measures.stature / anatomy.stature / 1000;
    function girth(millimetres: number): number {
      return millimetres / 1000 / (2 * Math.PI);
    }
    const headRadius: number = girth(params.head.circumference);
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
      if (part.startsWith("Hallux")) return girth(0.04 * measures.stature);
      const digit: number | undefined = DIGIT_SHARES[part];
      if (digit !== undefined)
        return digit * girth(measures.handCircumference);
      return girth(0.03 * measures.stature);
    }
    const rig: Omit<IAutoMovieHumanCanonicalBody.IBody, "anthropometry"> =
      canonical(
        anatomy.bones.map(
          (b): IBind => ({
            bone: b.bone,
            parent: b.parent,
            position: AutoMovieEngineVector3.scale(vector(b.position), scale),
            tip:
              b.tip === null
                ? null
                : AutoMovieEngineVector3.scale(vector(b.tip), scale),
            radius: radius(b.bone),
            ...(b.bone === "leftFoot" || b.bone === "rightFoot"
              ? {
                  heel: AutoMovieEngineVector3.scale(
                    vector(
                      anatomy.heels[b.bone === "leftFoot" ? "left" : "right"],
                    ),
                    scale,
                  ),
                }
              : {}),
          }),
        ),
        {
          ...options,
          person: {
            male:
              AutoMovieHumanBodyAnatomy.sexOf(params) ===
              AutoMovieHumanSex.Male,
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
    const predicted: number = AutoMovieHumanArmConstruction.expected(
      measures.stature,
      measures.handCircumference,
      1,
    ).breadth;
    const hands: NonNullable<IAutoMovieHumanParameters["extremities"]>["hands"] =
      params.extremities?.hands;
    return {
      ...rig,
      anthropometry: {
        handBreadth:
          ((hands?.left?.handBreadth ?? predicted) +
            (hands?.right?.handBreadth ?? predicted)) /
          2 /
          1000,
      },
    };
  }

  /**
   * Place the original Human joints under a canonical rig pose. Each joint's
   * rest offset follows the world rotation and translation of its carrier.
   * Placements use canonical world axes and metres.
   *
   * @param body The canonical body returned by prepare.
   * @param pose The pose of that body's skeleton in the canonical clinical
   *   axes.
   * @returns Current joint centres and carrier rotations in body.joints order.
   */
  export function place(
    body: IAutoMovieHumanCanonicalBody.IBody,
    pose: IAutoMoviePose,
  ): IAutoMovieHumanCanonicalBody.IPlacement[] {
    return placer(body)(pose);
  }

  /**
   * Read rest bones and current placements in Human's registered frame, in
   * metres. The rest data always describe the canonical T-pose expressed in
   * that frame. An omitted pose yields the rest centres with identity placement
   * rotations. With a pose, the output rotates and places each rig-carried
   * joint before converting its world transform to the display frame.
   *
   * Render the records under REFLECTION to put them in the canonical scene.
   * Three.js reverses face winding for that reflected world matrix.
   *
   * @param body The canonical body returned by prepare.
   * @param pose A pose of the body's canonical skeleton, or omit it for the
   *   T-pose.
   * @returns Rest bones with their radii, tips and any stock heel planes, plus
   *   the current placements and the pose's chest compression when it has
   *   one.
   */
  export function display(
    body: IAutoMovieHumanCanonicalBody.IBody,
    pose?: IAutoMoviePose,
  ): Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed" | "compression"> {
    const prepared: IAutoMovieHumanCanonicalBody.IDisplay =
      prepareDisplay(body);
    const posed: IAutoMovieHumanBonePlacement[] =
      pose === undefined
        ? prepared.bones.map(
            (b: IAutoMovieHumanBindBone): IAutoMovieHumanBonePlacement => ({
              bone: b.bone,
              position: [...b.position],
              rotation: [0, 0, 0, 1],
            }),
          )
        : prepared.posed(pose);
    return {
      bones: prepared.bones,
      posed,
      ...(pose?.compression === undefined
        ? {}
        : { compression: pose.compression }),
    };
  }

  /**
   * Prepare a body's display once for many poses, as a take samples every
   * frame. The rest bones and each joint's offset from its carrier are computed
   * here; each pose then only resolves the rig and places the joints.
   *
   * The placements equal display(body, pose).posed exactly. The returned ones
   * are shared by every call; the placements are fresh.
   *
   * @param body The canonical body returned by prepare.
   * @returns The rest bones and the posed placement of the body.
   */
  export function prepareDisplay(
    body: IAutoMovieHumanCanonicalBody.IBody,
  ): IAutoMovieHumanCanonicalBody.IDisplay {
    const bones: IAutoMovieHumanBindBone[] = body.joints.map(
      (j: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanBindBone => ({
        bone: j.bone,
        parent: j.parent,
        position: flip(j.position),
        tip: j.tip === null ? null : flip(j.tip),
        radius: j.radius,
        ...(j.heel === undefined ? {} : { heel: flip(j.heel) }),
      }),
    );
    const placed: (
      pose: IAutoMoviePose,
    ) => IAutoMovieHumanCanonicalBody.IPlacement[] = placer(body);
    return {
      bones,
      posed: (pose: IAutoMoviePose): IAutoMovieHumanBonePlacement[] =>
        placed(pose).map(
          (
            p: IAutoMovieHumanCanonicalBody.IPlacement,
          ): IAutoMovieHumanBonePlacement => {
            const q: IAutoMovieQuaternion = reflectRotation(p.rotation);
            return {
              bone: p.bone,
              position: flip([p.position.x, p.position.y, p.position.z]),
              rotation: [q.x, q.y, q.z, q.w],
            };
          },
        ),
    };
  }

  /**
   * Column-major 4 × 4 reflection that maps (x, y, z) to (z, y, x). Apply it to
   * the parent of a display result to move the Human-frame drawing into the
   * canonical scene.
   */
  export const REFLECTION: readonly number[] = [
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1,
  ];
}

/*
 * Place a body's joints under poses. The rig's rest origins and each joint's
 * offset from its carrier's are the same for every pose, so they are computed
 * once; a pose resolves the rig and carries each offset with its bone.
 */
function placer(
  body: IAutoMovieHumanCanonicalBody.IBody,
): (pose: IAutoMoviePose) => IAutoMovieHumanCanonicalBody.IPlacement[] {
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
  const offsets: IAutoMovieVector3[] = body.joints.map(
    (joint: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        vector(joint.position),
        rest.get(joint.carrier)!,
      ),
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(body.skeleton);
  const joints = body.joints.map(
    (joint: IAutoMovieHumanCanonicalBody.IJoint, index: number) => ({
      bone: joint.bone,
      carrier: topology.reachableBones.indexOf(joint.carrier),
      offset: offsets[index]!,
    }),
  );
  const resolvePose = AutoMovieEngineKinematics.prepareResolvePose(
    body.skeleton,
    AutoMovieEngineHumanoidJointAxes,
    AutoMovieEngineHumanoidRestFrame,
    topology,
  );
  return (pose: IAutoMoviePose): IAutoMovieHumanCanonicalBody.IPlacement[] => {
    const resolved: IAutoMovieResolvedBone[] = resolvePose(pose);
    return joints.map(
      ({ bone, carrier, offset }): IAutoMovieHumanCanonicalBody.IPlacement => {
        const r: IAutoMovieResolvedBone = resolved[carrier]!;
        return {
          bone,
          position: AutoMovieEngineVector3.add(
            r.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(r.worldRotation, offset),
          ),
          rotation: r.worldRotation,
        };
      },
    );
  };
}

/* Swap a point between Human's frame and the canonical one. */
function flip(p: readonly number[]): [number, number, number] {
  return [p[2]!, p[1]!, p[0]!];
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
  heel?: IAutoMovieVector3;
}

/*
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
    turnOf.set(bone.bone, AutoMovieEngineQuaternion.identity());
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
      return AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          rotation,
          AutoMovieEngineVector3.subtract(p, pivot),
        ),
      );
    }
    for (const bone of bones) {
      position.set(bone, move(position.get(bone)!));
      const end: IAutoMovieVector3 | null = tip.get(bone)!;
      tip.set(bone, end === null ? null : move(end));
      turnOf.set(
        bone,
        AutoMovieEngineQuaternion.multiply(rotation, turnOf.get(bone)!),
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
      AutoMovieEngineMath.rotationBetween(
        AutoMovieEngineVector3.subtract(position.get(`${side}${to}`)!, pivot),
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
        AutoMovieEngineMath.rotationBetween(
          AutoMovieEngineVector3.subtract(end, pivot),
          direction,
        ),
        pivot,
      );
    });
  }
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, -1, 0);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign,
      0,
      0,
    );
    align(side, "UpperArm", "LowerArm", lateral);
    align(side, "LowerArm", "Hand", lateral);
    align(side, "Hand", "MiddleProximal", lateral);

    // Pronate about the now-lateral forearm until the volar normal,
    // sign * (along x (index - little)), faces -Y.
    const hand: IAutoMovieVector3 = position.get(`${side}Hand`)!;
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        position.get(`${side}MiddleProximal`)!,
        hand,
      ),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      position.get(`${side}IndexProximal`)!,
      position.get(`${side}LittleProximal`)!,
    );
    const volar: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.cross(along, across),
        sign,
      ),
    );
    const angle: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(volar, down),
          lateral,
        ),
        AutoMovieEngineVector3.dot(volar, down),
      ) *
        180) /
      Math.PI;
    turn(
      descendants(`${side}LowerArm`),
      AutoMovieEngineQuaternion.prepareAxisAngle(lateral)(angle),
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
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.create(line.x, 0, line.z),
        ),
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
  for (const bone of bind)
    if (bone.heel !== undefined)
      heels.set(
        bone.bone,
        AutoMovieEngineVector3.add(
          position.get(bone.bone)!,
          reflect(AutoMovieEngineVector3.subtract(bone.heel, bone.position)),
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
        translation: AutoMovieEngineVector3.subtract(
          at,
          parent === null
            ? AutoMovieEngineVector3.create(0, 0, 0)
            : placed.get(parent)!,
        ),
        rotation: AutoMovieEngineQuaternion.identity(),
        scale: AutoMovieEngineVector3.create(1, 1, 1),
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
    profile: AutoMovieHumanCanonicalProfile.build(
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
                ...(heel === undefined ? {} : { heel }),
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
        ...(heel === undefined ? {} : { heel: [heel.x, heel.y, heel.z] }),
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

interface ICanonicalOptions {
  mass: number;
  id: string;
  person: AutoMovieHumanJointStrength.IPerson;
}
