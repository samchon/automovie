import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBarRig } from "../../performance/prepareBarRig";
import type { IRig } from "../../performance/retainedRigs";

type Source = Parameters<typeof prepareBarRig>[0];

/**
 * Build a figure of capsules and spheres that stands with its soles at height zero.
 *
 * @param size Its size over a figure with hips at 0.9 m.
 * @param legs The length of its legs over that of the scaled figure.
 * @param weighed Whether each solid has a mass. Balance is not measured without them.
 */
export function floorFigure(size: number = 1, legs: number = 1, weighed: boolean = false): IRig {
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
  /** A solid whose mass is its volume in litres, centred at a height in its bone. */
  function solid(name: Bone, y: number, volume: number, shape: object): object {
    return { bone: name, mass: volume * 1000 * size ** 3, centerOfMass: place(0, y, 0).position,
      inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: Q.identity(), shapes: [{ id: name, material: "", transform: place(0, y, 0), ...shape }] };
  }
  /** A capsule that hangs down from a bone's origin. */
  function link(name: Bone, length: number, radius: number): object {
    return solid(name, -length / 2, Math.PI * radius ** 2 * length, { kind: "capsule", radius: radius * size, halfLength: length * size / 2 });
  }
  function ball(name: Bone, y: number, radius: number): object {
    return solid(name, y, 4 / 3 * Math.PI * radius ** 3, { kind: "sphere", radius: radius * size });
  }
  const down: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 1, w: 0 };
  const sides = ["left", "right"] as const;
  const geometry = { joints: [], segments: [
    ball("hips", 0, 0.12), ball("spine", 0, 0.11), ball("chest", 0, 0.12), ball("head", 0.1, 0.1),
    ...sides.flatMap((side): object[] => [
      link(`${side}UpperArm`, 0.3, 0.04), link(`${side}LowerArm`, 0.27, 0.035),
      link(`${side}UpperLeg`, 0.4 * legs, 0.07), link(`${side}LowerLeg`, 0.4 * legs, 0.05),
    ]),
  ] };
  const ahead: IAutoMovieRigidTransform["rotation"] = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  return { ...prepareBarRig({
    actor: "figure",
    skeleton: { id: "figure", bones },
    sites: [
      { name: "hips", bone: "hips", frame: place(0, 0, 0) },
      { name: "seat", bone: "hips", frame: place(0, -0.12, 0, down) },
      ...sides.flatMap((side) => {
        const suffix: string = side === "left" ? "Left" : "Right";
        return [
          { name: "palm" + suffix, bone: `${side}Hand` as Bone, frame: place(0, -0.08, 0, down) },
          { name: "knee" + suffix, bone: `${side}LowerLeg` as Bone, frame: place(0, 0, 0.05, ahead) },
          { name: "sole" + suffix, bone: `${side}Foot` as Bone, frame: place(0, -0.1, 0, down) },
          { name: "heel" + suffix, bone: `${side}Foot` as Bone, frame: place(0, -0.1, -0.05, down) },
          { name: "ball" + suffix, bone: `${side}Foot` as Bone, frame: place(0, -0.1, 0.13, down) },
          { name: "toe" + suffix, bone: `${side}Toes` as Bone, frame: place(0, -0.02, 0.05, down) },
        ];
      }),
    ],
    geometry: geometry as unknown as Source["geometry"],
    segments: weighed ? geometry as unknown as Source["segments"] : undefined,
  }), stature: 1.8 * size };
}
