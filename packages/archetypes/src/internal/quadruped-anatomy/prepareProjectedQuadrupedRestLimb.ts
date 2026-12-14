import {
  AutoMovieEnginePlanarSupport,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieArticulatedRig,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { IQuadrupedProjectedRestGoal } from "./IQuadrupedProjectedRestGoal";

/**
 * Reuse the posed limb's actual sagittal chain and closed clinical flexion
 * ranges as the support solver's inputs. The solver measures heading from
 * down toward +Z, opposite to positive anatomical flexion about +X.
 */
export function prepareProjectedQuadrupedRestLimb(
  archetype: string,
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
  const links: AutoMovieEnginePlanarSupport.IProps["links"] = {
    first: first.link,
    second: second.link,
    third: third.link,
    fourth: fourth.link,
  };
  const reach: number = links.first.length + links.second.length + links.third.length + links.fourth.length;
  const bend: -1 | 1 = limb.endsWith("Fore") ? -1 : 1;
  const neutralBend: number = principal(third.heading - second.heading);
  const relative = {
    second: bounds(second, principal(second.heading - first.heading)),
    third: bounds(third, neutralBend),
    fourth: bounds(fourth, principal(fourth.heading - third.heading)),
  };
  const standing: AutoMovieEnginePlanarSupport.IPreferredDistal = {
    third: third.heading,
    fourth: fourth.heading,
  };
  return {
    reach,
    radius: fourth.link.radius,
    standing,
    project,
    close,
    longitude,
  };

  /**
   * Intersect the second link's circle with the height fixed by the lift,
   * the terminal solid and the other three headings. With both endpoints
   * on the same side the remaining longitudinal component has a known sign.
   */
  function longitude(
    root: IAutoMovieVector3,
    lift: number,
    proximal: number,
    side: number,
    distal: AutoMovieEnginePlanarSupport.IPreferredDistal,
  ): number {
    const toe: number = Math.sin(distal.fourth);
    const clearance: number = links.fourth.radius *
      (links.fourth.type === "capsule" ? 1 : Math.abs(toe));
    const heel: number = floor + lift + clearance +
      Math.max(0, links.fourth.length * Math.cos(distal.fourth));
    const height: number = root.y - links.first.length * Math.cos(proximal)
      - heel - links.third.length * Math.cos(distal.third);
    const length: number = links.second.length;
    const along: number = Math.sqrt(
      Math.max(0, (length - height) * (length + height)),
    );
    return root.z + links.first.length * Math.sin(proximal) + side * along
      + links.third.length * Math.sin(distal.third) + links.fourth.length * toe;
  }

  function segment(index: number) {
    const bone = bones[index]!;
    const geometry: IAutoMovieModelPart["geometry"] | undefined = parts.get(
      bone,
    )?.geometry;
    const node = rig.bones.find((candidate) => candidate.bone === bone);
    const vector: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      points[index + 1]!,
      points[index]!,
    );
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
      ? (limit.constraint.flexion ?? { min: 0, max: 0 })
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
  ): AutoMovieEnginePlanarSupport.IBounds {
    // FK reads the solved heading through a chain of unit rotations. Reserve
    // representable room for that round trip inside the clinical interval.
    const roundoff: number = Math.min(
      (link.upper - link.lower) / 4,
      64 * Number.EPSILON * Math.PI,
    );
    return {
      minimum: reference - link.upper + roundoff,
      maximum: reference - link.lower - roundoff,
    };
  }

  function principal(angle: number): number {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function project(
    root: IAutoMovieVector3,
    pitch: number,
    terminal: AutoMovieEnginePlanarSupport.ITerminal,
    preferred: AutoMovieEnginePlanarSupport.IPreferredDistal,
    folded: boolean = false,
  ): AutoMovieArchetype.IAdmission<IQuadrupedProjectedRestGoal> {
    return solve(
      AutoMovieEnginePlanarSupport.project,
      root,
      pitch,
      terminal,
      preferred,
      folded,
    );
  }

  function close(
    root: IAutoMovieVector3,
    pitch: number,
    terminal: AutoMovieEnginePlanarSupport.ITerminal,
    preferred: AutoMovieEnginePlanarSupport.IPreferredDistal,
  ): AutoMovieArchetype.IAdmission<IQuadrupedProjectedRestGoal> {
    return solve(
      AutoMovieEnginePlanarSupport.close,
      root,
      pitch,
      terminal,
      preferred,
    );
  }

  function solve(
    solveKey: typeof AutoMovieEnginePlanarSupport.project,
    root: IAutoMovieVector3,
    pitch: number,
    terminal: AutoMovieEnginePlanarSupport.ITerminal,
    preferred: AutoMovieEnginePlanarSupport.IPreferredDistal,
    folded: boolean = false,
  ): AutoMovieArchetype.IAdmission<IQuadrupedProjectedRestGoal> {
    const proximal: AutoMovieEnginePlanarSupport.IBounds = bounds(
      first,
      first.heading - (pitch * Math.PI) / 180,
    );
    // In the low support the knee or elbow folds down on its standing
    // side. A distal preference alone also admits an inverted thigh.
    const heading: AutoMovieEnginePlanarSupport.IBounds = folded
      ? {
          minimum: Math.max(
            proximal.minimum,
            first.heading > 0 ? 0 : -Math.PI / 2,
          ),
          maximum: Math.min(
            proximal.maximum,
            first.heading < 0 ? 0 : Math.PI / 2,
          ),
        }
      : proximal;
    // Fold the carpus back from standing. A reflected carpus or a digit
    // turned past the opposing bar can close one support but cannot rise
    // on the same joint branch.
    const carriage: AutoMovieEnginePlanarSupport.IBounds = folded && bend < 0
      ? {
          ...relative.third,
          maximum: Math.min(relative.third.maximum, neutralBend),
        }
      : relative.third;
    const digit: AutoMovieEnginePlanarSupport.IBounds = folded
      ? {
          minimum: Math.max(relative.fourth.minimum, -Math.PI),
          maximum: Math.min(relative.fourth.maximum, Math.PI),
        }
      : relative.fourth;
    const result = solveKey({
      root,
      links,
      joints: {
        first: heading,
        second: relative.second,
        third: carriage,
        fourth: digit,
      },
      floor,
      terminal,
      preferred,
      bend,
    });
    const warnings = result.warnings?.map(locate);
    if (!result.success)
      return { success: false, value: null, errors: result.errors.map(locate), warnings };
    const { points, directions } = result.value;
    return {
      success: true,
      value: {
        foot: points.terminal,
        chain: [
          points.root,
          points.firstEnd,
          points.secondEnd,
          points.thirdEnd,
          points.terminal,
        ],
        terminal: fourth.link.length,
        directions: { third: directions.third, fourth: directions.fourth },
      },
      warnings,
    };

    function locate(source: AutoMovieEnginePlanarSupport.IError): IAutoMovieArchetypeError {
      return {
        ...createArchetypeError({
          kind: "articulation", archetype, axis: "folded", path: "$input.folded",
          value: preferred, reason: `${limb} support. ${source.reason}`, fix: source.fix,
          source, location: source.location,
        }),
        severity: source.severity,
      };
    }
  }
}
