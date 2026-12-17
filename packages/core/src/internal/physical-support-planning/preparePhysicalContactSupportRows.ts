import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalContactSupportRows,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePhysicalShapeBoundsLowest,
} from "../physical-bounds/preparePhysicalShapeBoundsLowest";
import {
  preparePhysicalGeometryMinimumY,
} from "../physical-geometry/preparePhysicalGeometryMinimumY";
import {
  prepareLinearizePhysicalInterval,
} from "../physical-joint-targets/prepareLinearizePhysicalInterval";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import { subtract } from "../vectors/vector3";
import type {
  IPhysicalContactSupportGoalsShape,
} from "./IPhysicalContactSupportGoalsShape";
import type {
  IPhysicalContactSupportGoalsWitness,
} from "./IPhysicalContactSupportGoalsWitness";
import type { Poses } from "./Poses";

export function preparePhysicalContactSupportRows(
  input: Omit<IAutoMoviePhysicalContactSupportRows.IInput, "supports">,
): (
  supports: IAutoMoviePhysicalContactSupportRows.IInput["supports"],
) => IAutoMovieLinearizePhysicalTargetRows.IRows[] {
  const interval: ReturnType<typeof prepareLinearizePhysicalInterval> =
    prepareLinearizePhysicalInterval(input.floor);
  /*
   * Keep an endpoint's existing XYZ promise and its explicitly declared real
   * support plane in the same solve. Geometry, witnesses and original goals are
   * borrowed only for this invocation.
   */
  const profile: IAutoMoviePhysicalProfile = input.profile;

  const floors: IAutoMovieLinearizePhysicalTargetRows.IRows[] =
    profile.segments.flatMap(
      (
        segment: IAutoMoviePhysicalSegment,
      ): IAutoMovieLinearizePhysicalTargetRows.IRows[] =>
        segment.shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieLinearizePhysicalTargetRows.IRows => {
            const lowest = preparePhysicalGeometryMinimumY(input.geometry, {
              body: input.body,
              bone: segment.bone,
              shape,
            });
            const minimum = (poses: Poses): number =>
              lowest(poses[segment.bone]!);
            return {
              bones: [segment.bone],
              measure: (poses: Poses): number[] => [
                Math.min(0, minimum(poses) - input.floor),
              ],
              linearize: (poses: Poses): ((probe: Poses) => number[]) => {
                const model: (value: number) => number[] = interval(
                  minimum(poses),
                );
                return (probe: Poses): number[] => model(minimum(probe));
              },
            };
          },
        ),
    );
  return (
    supports: IAutoMoviePhysicalContactSupportRows.IInput["supports"],
  ): IAutoMovieLinearizePhysicalTargetRows.IRows[] => [
    ...floors,
    ...supports.map(
      (
        support: IAutoMoviePhysicalContactSupportRows.ISupport,
      ): IAutoMovieLinearizePhysicalTargetRows.IRows => {
        const names: string[] = [support.bone];
        const patch: IAutoMoviePhysicalContactSupportRows.ISupport["patch"] =
          support.patch;
        if (
          !profile.segments.some(
            (segment: IAutoMoviePhysicalSegment): boolean =>
              segment.bone === support.bone,
          ) ||
          (patch !== undefined &&
            (!patch.contacts.length ||
              patch.contacts.some(
                (bone: string, index: number): boolean =>
                  patch.contacts.indexOf(bone) !== index,
              ) ||
              patch.contacts.some(
                (bone: string): boolean =>
                  !profile.segments.some(
                    (segment: IAutoMoviePhysicalSegment): boolean =>
                      segment.bone === bone && segment.shapes.length > 0,
                  ),
              ) ||
              (patch.floorPoints !== undefined &&
                (patch.floorPoints.length > 64 ||
                  patch.floorPoints.some(
                    (point: {
                      bone: string;
                      localPoint: IAutoMovieVector3;
                    }): boolean => !patch.contacts.includes(point.bone),
                  )))))
        )
          throw new Error("Invalid physical contact support patch");
        for (const bone of patch?.contacts ?? [])
          if (!names.includes(bone)) names.push(bone);
        const carriers: IAutoMoviePhysicalSegment[] = profile.segments.filter(
          (segment: IAutoMoviePhysicalSegment): boolean =>
            patch?.contacts.includes(segment.bone) ?? false,
        );
        const bounds: readonly IPhysicalContactSupportGoalsShape[] =
          carriers.flatMap((segment: IAutoMoviePhysicalSegment) =>
            segment.shapes.map(
              (
                shape: IAutoMoviePhysicalShape,
              ): IPhysicalContactSupportGoalsShape => ({
                bone: segment.bone,
                bounds:
                  preparePhysicalShapeBoundsLowest(shape),
              }),
            ),
          );
        const pointOf: (
          pose: IAutoMovieRigidTransform,
        ) => IAutoMovieVector3 =
          preparePhysicalSupportPoint(
            support.localPoint,
          );
        const witnesses: readonly IPhysicalContactSupportGoalsWitness[] = (
          patch?.floorPoints ?? []
        ).map((point) => ({
          bone: point.bone,
          point: preparePhysicalSupportPoint(
            point.localPoint,
          ),
        }));
        const patchInterval:
          | ReturnType<typeof prepareLinearizePhysicalInterval>
          | undefined =
          patch !== undefined && witnesses.length
            ? prepareLinearizePhysicalInterval(patch.floor)
            : undefined;
        function minimum(poses: Poses): number {
          return Math.min(
            ...bounds.map(({ bone, bounds }): number =>
              bounds(poses[bone]!),
            ),
          );
        }
        function measure(
          poses: Poses,
          linearFloor?: (value: number) => number[],
        ): number[] {
          const difference: IAutoMovieVector3 = subtract(
            pointOf(poses[support.bone]!),
            support.point,
          );
          if (!patch) return [difference.x, difference.y, difference.z];
          const lowest: number = minimum(poses);
          const clearance: number = lowest - patch.floor;
          return [
            difference.x,
            difference.y,
            difference.z,
            ...witnesses.map(
              ({ bone, point }): number => point(poses[bone]!).y - patch.floor,
            ),
            linearFloor === undefined
              ? witnesses.length ? Math.min(0, clearance) : clearance
              : linearFloor(lowest)[0]!,
          ];
        }
        return {
          bones: names,
          measure,
          linearize: (poses: Poses): ((probe: Poses) => number[]) => {
            const floor: ((value: number) => number[]) | undefined =
              patchInterval?.(minimum(poses));
            return (probe: Poses): number[] => measure(probe, floor);
          },
        };
      },
    ),
  ];
}
