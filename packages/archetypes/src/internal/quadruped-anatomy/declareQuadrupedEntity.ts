import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEntity,
  IAutoMovieModelRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SCAPULA_BONES } from "./QUADRUPED_SCAPULA_BONES";
import { soleQuadrupedLimb } from "./soleQuadrupedLimb";

/**
 * What a four-legged animal touches the world with:
 *
 * - Each limb's sole, under the limb's id: the lowest point of the digit's flat
 *   end, placed by the limb from its shoulder blade or femur down. The cannon
 *   folds forward at the carpus and backward at the tarsus.
 * - `haunches`: the first point of the hindquarters to reach the floor when the
 *   animal turns back about its planted forelegs' roots. Packard and Alvarez's
 *   Canid Ethogram defines a sit by that contact.
 * - `muzzle`: the end of the nose.
 *
 * Its rig states where it rests its weight when it lies or kneels, each a point
 * with `+Y` out of the body:
 *
 * - `sternum`: under the front of the trunk, between the shoulders.
 * - `leftFlank`, `rightFlank`: the side of the trunk half way along it.
 * - `leftCarpus`, `rightCarpus`: the front of the fore limb's knee.
 * - `leftStifle`, `rightStifle`: the front of the hind limb's knee.
 * - `leftHock`, `rightHock`: the back of the hock.
 */
export function declareQuadrupedEntity(
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  foot: "hoof" | "paw",
  headRadius: IAutoMovieModelDeclaration.IBind<number, string>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelEntity, string> {
  return {
    profile: "quadruped",
    root: "trunk",
    effectors: [
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.map(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb) => {
          const bones = AutoMovieArchetypeQuadrupedBody.BONES[limb];
          const fore: boolean = limb === "leftFore" || limb === "rightFore";
          const side: "fore" | "hind" = fore ? "fore" : "hind";
          const chain = body.chains?.[side];
          const slope: number =
            chain === undefined
              ? body.stance[side]![3]
              : chain.offsets[3].ahead;
          return {
            id: limb,
            kind: foot,
            side: limb.startsWith("left") ? "left" : "right",
            at: {
              ...soleQuadrupedLimb(bones[3], slope),
              axes: "model",
              facing: {
                out: { x: 0, y: -1, z: 0 },
                along: { x: -1, y: 0, z: 0 },
              },
            },
            chain:
              limb === "leftFore" || limb === "rightFore"
                ? [QUADRUPED_SCAPULA_BONES[limb], ...bones]
                : bones,
            swingFold: { link: bones[2], direction: fore ? 1 : -1 },
          } as const;
        },
      ),
      {
        id: "haunches",
        kind: "pelvis",
        optional: true,
        at: {
          part: "hindquarters",
          touch: {
            about: {
              part: QUADRUPED_SCAPULA_BONES.leftFore,
              align: { y: "min" },
              axes: "model",
              turn: { y: 180 },
            },
            most: 90,
          },
        },
        chain: [],
      },
      {
        id: "muzzle",
        kind: "mouth",
        at: {
          part: "head",
          align: { y: "max" },
          reach: { y: headRadius },
        },
        chain: ["neck", "head"],
      },
    ],
    rig: {
      sites: [
        rest("sternum", "trunk", "max", { x: 0, y: -1, z: 0 }),
        ...SIDES.flatMap(([side, x]) => [
          rest(`${side}Flank`, "trunk", "center", { x, y: 0, z: 0 }),
          rest(`${side}Carpus`, `${side}ForeCannon`, "min", { x: 0, y: 0, z: 1 }),
          rest(`${side}Stifle`, `${side}HindTibia`, "min", { x: 0, y: 0, z: 1 }),
          rest(`${side}Hock`, `${side}HindCannon`, "min", { x: 0, y: 0, z: -1 }),
        ]),
      ],
    },
  };
}

/** The two sides, left at `+X`. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** The point of a bone's surface that lies this way from a place on its axis. */
function rest(
  id: string,
  part: AutoMovieArchetypeQuadrupedBody.Bone,
  along: "min" | "center" | "max",
  toward: IAutoMovieVector3,
): IAutoMovieModelRig.ISite {
  return {
    id,
    at: {
      part,
      cast: { from: { part, align: { y: along } }, toward, stop: "exit" },
    },
    surface: { type: "point" },
  };
}
