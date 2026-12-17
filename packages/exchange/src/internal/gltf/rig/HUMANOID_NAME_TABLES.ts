import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMANOID_BONES } from "./HUMANOID_BONES";
import type { IHumanoidNameTable } from "./IHumanoidNameTable";
import { canonicalBoneName } from "./canonicalBoneName";
import { humanoidBoneOfName } from "./humanoidBoneOfName";

/** A left bone's name without its side. Distributes over a union of bones. */
type SideOf<Bone> = Bone extends `left${infer Rest}` ? Rest : never;

/** A bone name without its side. */
type Sided = SideOf<AutoMovieHumanoidBone>;

/** Joint names by bone. `*` stands for the side in a sided name. */
interface IRows {
  center: readonly (readonly [string, AutoMovieHumanoidBone])[];
  sided: readonly (readonly [string, Sided])[];
}

const DIGITS: readonly (readonly [Sided, Sided, Sided])[] = [
  ["ThumbMetacarpal", "ThumbProximal", "ThumbDistal"],
  ["IndexProximal", "IndexIntermediate", "IndexDistal"],
  ["MiddleProximal", "MiddleIntermediate", "MiddleDistal"],
  ["RingProximal", "RingIntermediate", "RingDistal"],
  ["LittleProximal", "LittleIntermediate", "LittleDistal"],
];

/** Fifteen names of a hand, by digit from the thumb and by joint from the palm. */
function digits(
  name: (digit: number, joint: number) => string,
): IRows["sided"] {
  return DIGITS.flatMap(
    (joints: readonly Sided[], digit: number): IRows["sided"] =>
      joints.map((bone: Sided, joint: number): readonly [string, Sided] => [
        name(digit, joint),
        bone,
      ]),
  );
}

function table(
  name: string,
  rows: IRows,
  left: string = "L",
  right: string = "R",
): IHumanoidNameTable {
  const bones: Map<string, AutoMovieHumanoidBone> = new Map(
    rows.center.map(
      ([joint, bone]: readonly [string, AutoMovieHumanoidBone]): [
        string,
        AutoMovieHumanoidBone,
      ] => [canonicalBoneName(joint), bone],
    ),
  );
  for (const [joint, bone] of rows.sided) {
    bones.set(canonicalBoneName(joint.replace("*", left)), `left${bone}`);
    bones.set(canonicalBoneName(joint.replace("*", right)), `right${bone}`);
  }
  return {
    name,
    boneOf: (
      _name: string,
      canonical: string,
    ): AutoMovieHumanoidBone | undefined => bones.get(canonical),
  };
}

function prefixed(prefix: string, rows: IRows): IRows {
  return {
    center: rows.center.map(
      ([joint, bone]: readonly [string, AutoMovieHumanoidBone]): readonly [
        string,
        AutoMovieHumanoidBone,
      ] => [prefix + joint, bone],
    ),
    sided: rows.sided.map(
      ([joint, bone]: readonly [string, Sided]): readonly [string, Sided] => [
        prefix + joint,
        bone,
      ],
    ),
  };
}

const FIVE: readonly string[] = ["Thumb", "Index", "Middle", "Ring", "Pinky"];

const MIXAMO: IRows = {
  center: [
    ["Head", "head"],
    ["Neck", "neck"],
    ["Spine2", "upperChest"],
    ["Spine1", "chest"],
    ["Spine", "spine"],
    ["Hips", "hips"],
  ],
  sided: [
    ["*Shoulder", "Shoulder"],
    ["*Arm", "UpperArm"],
    ["*ForeArm", "LowerArm"],
    ["*Hand", "Hand"],
    ["*UpLeg", "UpperLeg"],
    ["*Leg", "LowerLeg"],
    ["*Foot", "Foot"],
    ["*ToeBase", "Toes"],
    ...digits(
      (digit: number, joint: number): string =>
        `*Hand${FIVE[digit]!}${joint + 1}`,
    ),
  ],
};

const ROCKETBOX: IRows = {
  center: [
    ["Head", "head"],
    ["MJaw", "jaw"],
    ["Spine2", "chest"],
    ["Spine1", "spine"],
    ["Pelvis", "hips"],
  ],
  sided: [
    ["*Eye", "Eye"],
    ["* Clavicle", "Shoulder"],
    ["* UpperArm", "UpperArm"],
    ["* Forearm", "LowerArm"],
    ["* Hand", "Hand"],
    ["* Thigh", "UpperLeg"],
    ["* Calf", "LowerLeg"],
    ["* Foot", "Foot"],
    ["* Toe0", "Toes"],
    ...digits(
      (digit: number, joint: number): string =>
        `* Finger${digit}${joint === 0 ? "" : joint}`,
    ),
  ],
};

/** The torso and limbs that both versions of the VRM add-on name alike. */
const VRM_ADDON: IRows = {
  center: [
    ["head", "head"],
    ["neck", "neck"],
    ["upper_chest", "upperChest"],
    ["chest", "chest"],
    ["spine", "spine"],
    ["hips", "hips"],
  ],
  sided: [
    ["eye.*", "Eye"],
    ["shoulder.*", "Shoulder"],
    ["upper_arm.*", "UpperArm"],
    ["lower_arm.*", "LowerArm"],
    ["hand.*", "Hand"],
    ["upper_leg.*", "UpperLeg"],
    ["lower_leg.*", "LowerLeg"],
    ["foot.*", "Foot"],
    ["toes.*", "Toes"],
  ],
};

function vrmAddonDigits(thumb: readonly string[]): IRows["sided"] {
  return digits((digit: number, joint: number): string =>
    digit === 0
      ? `thumb_${thumb[joint]!}.*`
      : `${["", "index", "middle", "ring", "little"][digit]!}_${["proximal", "intermediate", "distal"][joint]!}.*`,
  );
}

const VROID: IRows = {
  center: [
    ["Hips", "hips"],
    ["Spine", "spine"],
    ["Chest", "chest"],
    ["UpperChest", "upperChest"],
    ["Neck", "neck"],
    ["Head", "head"],
  ],
  sided: [
    ["UpperLeg", "UpperLeg"],
    ["LowerLeg", "LowerLeg"],
    ["Foot", "Foot"],
    ["ToeBase", "Toes"],
    ["Shoulder", "Shoulder"],
    ["UpperArm", "UpperArm"],
    ["LowerArm", "LowerArm"],
    ["Hand", "Hand"],
    ...digits(
      (digit: number, joint: number): string =>
        `${["Thumb", "Index", "Middle", "Ring", "Little"][digit]!}${joint + 1}`,
    ),
  ],
};

/** Bip001 names by ending, the last match winning. */
const BIPED: readonly (readonly [string, AutoMovieHumanoidBone | Sided])[] = [
  ["Pelvis", "hips"],
  ["Spine", "spine"],
  ["Spine2", "chest"],
  ["Neck", "neck"],
  ["Head", "head"],
  ["Clavicle", "Shoulder"],
  ["UpperArm", "UpperArm"],
  ["Forearm", "LowerArm"],
  ["Hand", "Hand"],
  ["Thigh", "UpperLeg"],
  ["Calf", "LowerLeg"],
  ["Foot", "Foot"],
  ["Toe0", "Toes"],
  ...digits(
    (digit: number, joint: number): string =>
      `Finger${digit}${joint === 0 ? "" : joint}`,
  ),
];

function bipedBone(name: string): AutoMovieHumanoidBone | undefined {
  if (!name.startsWith("Bip001")) return undefined;
  let found: AutoMovieHumanoidBone | undefined;
  for (const [ending, bone] of BIPED) {
    if (!name.endsWith(ending)) continue;
    if (Object.hasOwn(HUMANOID_BONES, bone))
      found = bone as AutoMovieHumanoidBone;
    else if (name.includes("L")) found = `left${bone as Sided}`;
    else if (name.includes("R")) found = `right${bone as Sided}`;
  }
  return found;
}

/**
 * Joint names of common rig conventions.
 *
 * The rows of every named convention are ported from the mapping files of
 * saturday06's VRM-Addon-for-Blender at a10784be18,
 * `src/io_scene_vrm/common/human_bone_mapper`, except its MikuMikuDance table,
 * which reads a Blender property no glTF or BVH file carries, and its MPFB game
 * engine table, which repeats Unreal's. MIT License, Copyright (c) 2018 iCyP,
 * Copyright (c) 2022 saturday06. `VRM` holds the bone names of the VRM
 * specification itself.
 *
 * The first entry is AutoMovie's own table, which also reads names that mix
 * conventions. It keeps a rig that no convention describes better.
 */
export const HUMANOID_NAME_TABLES: readonly IHumanoidNameTable[] = [
  { name: "AutoMovie", boneOf: humanoidBoneOfName },
  ...[
    { name: "Bip001", boneOf: bipedBone, complete: true } as const,
    table("Mixamo", prefixed("mixamorig:", MIXAMO), "Left", "Right"),
    table(
      "Ready Player Me",
      { center: MIXAMO.center, sided: [["*Eye", "Eye"], ...MIXAMO.sided] },
      "Left",
      "Right",
    ),
    table("Microsoft Rocketbox (Bip01)", prefixed("Bip01 ", ROCKETBOX)),
    table("Microsoft Rocketbox (Bip02)", prefixed("Bip02 ", ROCKETBOX)),
    table("MPFB2 (Default)", {
      center: [
        ["jaw", "jaw"],
        ["head", "head"],
        ["neck01", "neck"],
        ["spine02", "upperChest"],
        ["spine03", "chest"],
        ["spine04", "spine"],
        ["root", "hips"],
      ],
      sided: [
        ["eye.*", "Eye"],
        ["shoulder01.*", "Shoulder"],
        ["upperarm01.*", "UpperArm"],
        ["lowerarm01.*", "LowerArm"],
        ["wrist.*", "Hand"],
        ["upperleg01.*", "UpperLeg"],
        ["lowerleg01.*", "LowerLeg"],
        ["foot.*", "Foot"],
        ...digits(
          (digit: number, joint: number): string =>
            `finger${digit + 1}-${joint + 1}.*`,
        ),
      ],
    }),
    table("Unreal", {
      center: [
        ["pelvis", "hips"],
        ["spine_01", "spine"],
        ["spine_02", "chest"],
        ["spine_03", "upperChest"],
        ["neck_01", "neck"],
        ["head", "head"],
      ],
      sided: [
        ["clavicle_*", "Shoulder"],
        ["upperarm_*", "UpperArm"],
        ["lowerarm_*", "LowerArm"],
        ["hand_*", "Hand"],
        ["thigh_*", "UpperLeg"],
        ["calf_*", "LowerLeg"],
        ["foot_*", "Foot"],
        ["ball_*", "Toes"],
        ...digits(
          (digit: number, joint: number): string =>
            `${FIVE[digit]!.toLowerCase()}_0${joint + 1}_*`,
        ),
      ],
    }),
    table("Character Creator / AccuRIG", prefixed("CC_Base_", {
      center: [
        ["Head", "head"],
        ["Waist", "spine"],
        ["Hip", "hips"],
        ["NeckTwist01", "neck"],
        ["Spine02", "upperChest"],
        ["Spine01", "chest"],
      ],
      sided: [
        ["*_Eye", "Eye"],
        ["*_Clavicle", "Shoulder"],
        ["*_Upperarm", "UpperArm"],
        ["*_Forearm", "LowerArm"],
        ["*_Hand", "Hand"],
        ["*_Thigh", "UpperLeg"],
        ["*_Calf", "LowerLeg"],
        ["*_Foot", "Foot"],
        ["*_ToeBase", "Toes"],
        ...digits(
          (digit: number, joint: number): string =>
            `*_${["Thumb", "Index", "Mid", "Ring", "Pinky"][digit]!}${joint + 1}`,
        ),
        ...digits(
          (digit: number, joint: number): string => `*_Finger${digit}${joint}`,
        ),
      ],
    })),
    table("Cats Blender Plugin Fixed Model", {
      center: [
        ["Hips", "hips"],
        ["Spine", "spine"],
        ["Chest", "chest"],
        ["Neck", "neck"],
        ["Head", "head"],
      ],
      sided: [
        ["Eye_*", "Eye"],
        ["* shoulder", "Shoulder"],
        ["* arm", "UpperArm"],
        ["* elbow", "LowerArm"],
        ["* wrist", "Hand"],
        ["* leg", "UpperLeg"],
        ["* knee", "LowerLeg"],
        ["* ankle", "Foot"],
        ["* toe", "Toes"],
        ...digits((digit: number, joint: number): string =>
          digit === 0
            ? `Thumb${joint}_*`
            : `${["", "Index", "Middle", "Ring", "Little"][digit]!}Finger${joint + 1}_*`,
        ),
      ],
    }),
    table("Rigify Meta-Rig", {
      center: [
        ["spine.006", "head"],
        ["jaw", "jaw"],
        ["spine.004", "neck"],
        ["spine.003", "upperChest"],
        ["spine.002", "chest"],
        ["spine.001", "spine"],
        ["spine", "hips"],
      ],
      sided: [
        ["eye.*", "Eye"],
        ["shoulder.*", "Shoulder"],
        ["upper_arm.*", "UpperArm"],
        ["forearm.*", "LowerArm"],
        ["hand.*", "Hand"],
        ["thigh.*", "UpperLeg"],
        ["shin.*", "LowerLeg"],
        ["foot.*", "Foot"],
        ["toe.*", "Toes"],
        ...digits(
          (digit: number, joint: number): string =>
            `${digit === 0 ? "thumb" : `f_${FIVE[digit]!.toLowerCase()}`}.0${joint + 1}.*`,
        ),
      ],
    }),
    table("VRoid", {
      center: prefixed("J_Bip_C_", { center: VROID.center, sided: [] }).center,
      sided: [
        ["J_Adj_*_FaceEye", "Eye"],
        ...prefixed("J_Bip_*_", { center: [], sided: VROID.sided }).sided,
      ],
    }),
    table("VRoid (Symmetrised)", {
      center: VROID.center,
      sided: [["FaceEye", "Eye"] as const, ...VROID.sided].map(
        ([joint, bone]: readonly [string, Sided]): readonly [string, Sided] => [
          `${joint}_*`,
          bone,
        ],
      ),
    }),
    table("VRM Add-on (VRM1)", {
      center: VRM_ADDON.center,
      sided: [
        ...VRM_ADDON.sided,
        ...vrmAddonDigits(["metacarpal", "proximal", "distal"]),
      ],
    }),
    table("VRM Add-on (VRM0)", {
      center: VRM_ADDON.center,
      sided: [
        ...VRM_ADDON.sided,
        ["thumb_metacarpal.*", "ThumbMetacarpal"],
        ...vrmAddonDigits(["proximal", "intermediate", "distal"]),
      ],
    }),
    table("VRM", {
      center: (Object.keys(HUMANOID_BONES) as AutoMovieHumanoidBone[]).map(
        (
          bone: AutoMovieHumanoidBone,
        ): readonly [string, AutoMovieHumanoidBone] => [bone, bone],
      ),
      sided: [],
    }),
  ].sort((a: IHumanoidNameTable, b: IHumanoidNameTable): number =>
    a.name < b.name ? 1 : -1,
  ),
];
