import { AutoMovieEnginePlanarSupport, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieArticulatedRig, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRestGoal } from "./IQuadrupedRestGoal";

/**
 * Reuse the posed limb's actual sagittal chain and closed clinical flexion
 * ranges as the support solver's inputs. The solver measures heading from
 * down toward +Z, opposite to positive anatomical flexion about +X.
 */
export function prepareProjectedQuadrupedRestLimb(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  points: readonly IAutoMovieVector3[],
  parts: ReadonlyMap<string, IAutoMovieModelPart>,
  rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>,
  floor: number,
) {
  const bones = AutoMovieArchetypeQuadrupedBody.BONES[limb];
  const first = segment(0);
  const second = segment(1);
  const third = segment(2);
  const fourth = segment(3);
  const links = [first.link, second.link, third.link, fourth.link] as const;
  const reach: number = links.reduce((sum: number, link): number => sum + link.length, 0);
  const bend: -1 | 1 = limb.endsWith("Fore") ? -1 : 1;
  const relative = [
    bounds(second, principal(second.heading - first.heading)),
    bounds(third, principal(third.heading - second.heading)),
    bounds(fourth, principal(fourth.heading - third.heading)),
  ] as const;
  const standing = [third.heading, fourth.heading] as const;
  return { reach, radius: fourth.link.radius, standing, project, close };

  function segment(index: number) {
    const bone = bones[index]!;
    const geometry: IAutoMovieModelPart["geometry"] | undefined = parts.get(bone)?.geometry;
    const node = rig.bones.find((candidate) => candidate.bone === bone);
    const vector: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(points[index + 1]!, points[index]!);
    const lateralError: number = Math.abs(vector.x);
    const length: number = AutoMovieEngineVector3.length(vector);
    if (
      lateralError > 64 * Number.EPSILON * length ||
      geometry?.type !== "primitive" ||
      (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder") ||
      node?.joint.type !== "spherical"
    )
      throw new RangeError(`Projected rest requires a planar link and round solid at ${bone}`);
    const limit = node.joint.limit;
    if (limit.type !== "free" && limit.type !== "clinical")
      throw new RangeError(`Projected rest requires the clinical flexion range of ${bone}`);
    const native = limit.type === "clinical"
      ? limit.constraint.flexion ?? { min: 0, max: 0 }
      : { min: -180, max: 180 };
    return {
      link: { type: geometry.shape.type, radius: geometry.shape.radius, length } as const,
      heading: Math.atan2(vector.z, -vector.y),
      lower: (native.min * Math.PI) / 180,
      upper: (native.max * Math.PI) / 180,
    };
  }

  function bounds(
    link: ReturnType<typeof segment>,
    reference: number,
  ): { minimum: number; maximum: number } {
    return { minimum: reference - link.upper, maximum: reference - link.lower };
  }

  function principal(angle: number): number {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function project(
    root: IAutoMovieVector3,
    pitch: number,
    terminal: AutoMovieEnginePlanarSupport.ITerminal,
    preferred: readonly [number, number],
  ): IQuadrupedRestGoal & { directions: readonly [number, number] } {
    return solve(AutoMovieEnginePlanarSupport.project, root, pitch, terminal, preferred);
  }

  function close(
    root: IAutoMovieVector3,
    pitch: number,
    terminal: AutoMovieEnginePlanarSupport.ITerminal,
    preferred: readonly [number, number],
  ): IQuadrupedRestGoal & { directions: readonly [number, number] } {
    return solve(AutoMovieEnginePlanarSupport.close, root, pitch, terminal, preferred);
  }

  function solve(
    solveKey: typeof AutoMovieEnginePlanarSupport.project,
    root: IAutoMovieVector3,
    pitch: number,
    terminal: AutoMovieEnginePlanarSupport.ITerminal,
    preferred: readonly [number, number],
  ): IQuadrupedRestGoal & { directions: readonly [number, number] } {
    const result = solveKey({
      root,
      links,
      joints: [bounds(first, first.heading - (pitch * Math.PI) / 180), ...relative],
      floor,
      terminal,
      preferred,
      bend,
    });
    if (!result.success)
      throw new RangeError(
        `${limb} support. ${result.errors.map((error) => error.reason).join(" ")}`,
      );
    const pose = result.value;
    if (pose === null) throw new Error("Successful planar support returned no limb pose");
    return {
      foot: pose.points[4],
      chain: [...pose.points],
      terminal: fourth.link.length,
      directions: [pose.directions[2], pose.directions[3]],
    };
  }
}
