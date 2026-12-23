import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieJointPose as Joint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { prepareFloorLowest } from "./prepareFloorLowest";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Lower a posed body onto the floor below the origin of its place.
 *
 * An arm that hangs through the floor swings at the shoulder by the least angle that
 * clears it. An arm that cannot clear it lies under the body and lifts it.
 *
 * @param props.kneels Whether the body rests on its shanks instead of its lowest surface.
 * @param props.borne The arms whose palms bear at places of their own.
 * @returns `undefined` for a body without measured solids.
 */
export function settleFloorRest(props: {
  rig: IRig;
  rotation: IAutoMovieQuaternion;
  joints: readonly Joint[];
  floor: number;
  kneels: boolean;
  borne: readonly AutoMovieHumanSide[];
}): { root: Frame; joints: readonly Joint[] } | undefined {
  const { rig, rotation, floor, kneels, borne } = props;
  function sideOf(bone: Bone): AutoMovieHumanSide | undefined {
    for (let id: Bone | null = bone; id; id = rig.parents.get(id) ?? null)
      if (id === "leftUpperArm" || id === "rightUpperArm") return id === "leftUpperArm" ? "left" : "right";
    return undefined;
  }
  function pose(joints: readonly Joint[]): IAutoMovieResolvedBones {
    return rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...joints] });
  }
  function place(height: number): Frame {
    return { position: { x: 0, y: height, z: 0 }, rotation };
  }
  const body = prepareFloorLowest(rig, (bone: Bone): boolean => kneels ? bone.endsWith("LowerLeg") : sideOf(bone) === undefined);
  if (!body) return undefined;
  let joints: readonly Joint[] = props.joints;
  let height: number = floor - body(place(0), pose(joints));
  if (kneels) return { root: place(height), joints };

  for (const side of SIDES) {
    const upper = `${side}UpperArm` as const;
    const arm = borne.includes(side) ? undefined : prepareFloorLowest(rig, (bone: Bone): boolean => sideOf(bone) === side);
    const held: Joint | undefined = joints.find(({ bone }): boolean => bone === upper);
    const row = rig.skeleton!.bones.find(({ bone }): boolean => bone === upper);
    const range = row && Rom.readJointRomConstraint(upper, row.constraint)?.flexion;
    if (!arm) continue;
    function swing(flexion: number): readonly Joint[] {
      return [...joints.filter(({ bone }): boolean => bone !== upper),
        { bone: upper, abduction: held?.abduction ?? null, twist: held?.twist ?? null, flexion }];
    }
    function clears(list: readonly Joint[]): boolean {
      return arm!(place(height), pose(list)) >= floor - Film.FILM_REFINEMENT;
    }
    if (clears(joints)) continue;
    // The arm goes level before the body first, and behind it where that ends in the floor.
    const free: number | undefined = range ? [Math.min(90, range.max), range.min].find((end): boolean => clears(swing(end))) : undefined;
    if (free === undefined) {
      height = Math.max(height, floor - arm(place(0), pose(joints)));
      continue;
    }
    let near: number = held?.flexion ?? 0, far: number = free;
    while (Math.abs(far - near) > Film.FILM_REFINEMENT_ANGLE) {
      const middle: number = (near + far) / 2;
      if (clears(swing(middle))) far = middle;
      else near = middle;
    }
    joints = swing(far);
  }
  return { root: place(height), joints };
}
