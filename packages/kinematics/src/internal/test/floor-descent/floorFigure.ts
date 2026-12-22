import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBarRig } from "../../performance/prepareBarRig";
import type { IRig } from "../../performance/retainedRigs";

/**
 * Build a figure of capsules and spheres that stands with its soles at height zero.
 *
 * @param size Its size over a figure with hips at 0.9 m.
 * @param legs The length of its legs over that of the scaled figure.
 */
export function floorFigure(size: number = 1, legs: number = 1): IRig {
  const bones: IAutoMovieBone[] = [];
  function bone(name: Bone, parent: Bone | null, x: number, y: number, z: number = 0, constraint: IAutoMovieBone["constraint"] = null): void {
    bones.push({ bone: name, parent, constraint,
      rest: { ...Transform.identity(), translation: { x: x * size, y: y * size, z: z * size } } });
  }
  bone("hips", null, 0, 0.8 * legs + 0.1);
  bone("spine", "hips", 0, 0.2);
  bone("chest", "spine", 0, 0.2);
  bone("head", "chest", 0, 0.3);
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    bone(`${side}UpperArm`, "chest", 0.2 * sign, 0.1);
    bone(`${side}LowerArm`, `${side}UpperArm`, 0, -0.3);
    bone(`${side}Hand`, `${side}LowerArm`, 0, -0.27);
    bone(`${side}UpperLeg`, "hips", 0.1 * sign, 0);
    bone(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.4 * legs);
    bone(`${side}Foot`, `${side}LowerLeg`, 0, -0.4 * legs);
    bone(`${side}Toes`, `${side}Foot`, 0, -0.08, 0.13,
      { flexion: { min: -60, max: 50 }, abduction: { min: 0, max: 0 }, twist: { min: 0, max: 0 } });
  }
  function place(x: number, y: number, z: number, rotation: IAutoMovieRigidTransform["rotation"] = Q.identity()): IAutoMovieRigidTransform {
    return { position: { x: x * size, y: y * size, z: z * size } satisfies IAutoMovieVector3, rotation };
  }
  /** A capsule that hangs down from a bone's origin. */
  function link(name: Bone, length: number, radius: number): { bone: Bone; shapes: [object] } {
    return { bone: name, shapes: [{ id: name, kind: "capsule", material: "", radius: radius * size,
      halfLength: length * size / 2, transform: place(0, -length / 2, 0) }] };
  }
  function ball(name: Bone, y: number, radius: number): { bone: Bone; shapes: [object] } {
    return { bone: name, shapes: [{ id: name, kind: "sphere", material: "", radius: radius * size, transform: place(0, y, 0) }] };
  }
  const down: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 1, w: 0 };
  const sides = ["left", "right"] as const;
  type Geometry = NonNullable<Parameters<typeof prepareBarRig>[0]["geometry"]>;
  return { ...prepareBarRig({
    actor: "figure",
    skeleton: { id: "figure", bones },
    sites: [
      { name: "seat", bone: "hips", frame: place(0, -0.12, 0, down) },
      { name: "back", bone: "chest", frame: place(0, 0, -0.11, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90)) },
      { name: "sternum", bone: "chest", frame: place(0, 0, 0.11, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)) },
      ...sides.flatMap((side) => {
        const suffix: string = side === "left" ? "Left" : "Right";
        return [
          { name: "palm" + suffix, bone: `${side}Hand` as Bone, frame: place(0, -0.08, 0, down) },
          { name: "knee" + suffix, bone: `${side}LowerLeg` as Bone, frame: place(0, 0, 0.05, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)) },
          { name: "sole" + suffix, bone: `${side}Foot` as Bone, frame: place(0, -0.1, 0, down) },
          { name: "heel" + suffix, bone: `${side}Foot` as Bone, frame: place(0, -0.1, -0.05, down) },
          { name: "ball" + suffix, bone: `${side}Foot` as Bone, frame: place(0, -0.1, 0.13, down) },
          { name: "toe" + suffix, bone: `${side}Toes` as Bone, frame: place(0, -0.02, 0.05, down) },
        ];
      }),
    ],
    geometry: { joints: [], segments: [
      ball("hips", 0, 0.12), ball("spine", 0, 0.11), ball("chest", 0, 0.12), ball("head", 0.1, 0.1),
      ...sides.flatMap((side) => [
        link(`${side}UpperArm`, 0.3, 0.04), link(`${side}LowerArm`, 0.27, 0.035),
        link(`${side}UpperLeg`, 0.4 * legs, 0.07), link(`${side}LowerLeg`, 0.4 * legs, 0.05),
      ]),
    ] } as unknown as Geometry,
  }), stature: 1.8 * size };
}
