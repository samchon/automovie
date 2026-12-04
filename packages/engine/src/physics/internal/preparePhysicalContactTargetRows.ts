import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalContactBindingRows,
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePlanPhysicalContactTargets,
  IAutoMoviePoses,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { IPhysicalContactPoseReference } from "../../internal/physical-contact-targets/IPhysicalContactPoseReference";
import type { ResolvePhysicalContactPose } from "../../internal/physical-contact-targets/ResolvePhysicalContactPose";
import { preparePhysicalContactBindingRows } from "../../internal/physical-contact-targets/preparePhysicalContactBindingRows";
import { preparePhysicalGeometryContact } from "../../internal/physical-geometry/preparePhysicalGeometryContact";
import { preparePhysicalGeometryShape } from "../../internal/physical-geometry/preparePhysicalGeometryShape";

/*
 * Prepare one body's geometry constraints against either its local pose map or
 * a common scene candidate.
 */
export function preparePhysicalContactTargetRows(
  fixed: Pick<Input, "body" | "profiles" | "selfAvoidance" | "geometry" | "floor">,
): (
  moment: Omit<Input, keyof typeof fixed>,
  readInitial: () => Record<string, IAutoMovieRigidTransform>,
  scope?: Scope,
) => IPrepared {
  const profile: IAutoMoviePhysicalProfile = fixed.profiles[fixed.body]!;
  const supportOf = defer(() =>
    AutoMovieEnginePhysics.preparePhysicalContactSupportRows({
      profile,
      body: fixed.body,
      geometry: fixed.geometry,
      floor: fixed.floor,
    }),
  );
  const selfOf = defer(() => prepareSelf(fixed, profile));
  return (moment, readInitial, scope): IPrepared => {
    const input: Input = { ...fixed, ...moment };
    const supportRows: Rows[] = supportOf()(input.supports ?? []);
    const bounds: readonly IAutoMoviePhysicalPointBound[] =
    input.pointBounds ?? [];
    AutoMovieEnginePhysics.admitPhysicalPointBounds(
      input.profiles,
      input.body,
      bounds,
      input.bindings.map(
        (binding: IAutoMoviePhysicalContactBinding): string => binding.id,
      ),
    );
    const seed: Record<string, IAutoMovieRigidTransform> = readInitial();
    const bindings: IAutoMoviePhysicalContactBinding[] = input.bindings.filter(
    (binding: IAutoMoviePhysicalContactBinding): boolean => binding.weight > 0,
  );
    const key: (bone: string) => string =
    scope?.key ?? ((bone: string): string => bone);
    const relationships: IAutoMoviePhysicalContactBindingRows.IResult =
    scope === undefined
      ? AutoMovieEnginePhysics.physicalContactBindingRows({
          ...input,
          bindings,
          initial: seed,
        })
      : preparePhysicalContactBindingRows(
          { ...input, bindings, initial: seed },
          scope.resolve,
        );
    const points: IPrepared["points"] = bounds.map(
    (bound: IAutoMoviePhysicalPointBound): IPrepared["points"][number] => {
      const sameBody: boolean = bound.reference.body === input.body;
      const peer: IPhysicalContactPoseReference | undefined = sameBody
        ? undefined
        : scope?.resolve(bound.reference.body, bound.reference.bone);
      const source: string = key(bound.source.bone);
      const other: string | undefined = sameBody
        ? key(bound.reference.bone)
        : peer?.key;
      const names: string[] =
        other === undefined || other === source ? [source] : [source, other];
      const projectPoint = AutoMovieEnginePhysics.preparePhysicalPointProjection(
        input.body, input.profiles, bound,
      );
      const linearizeInterval = AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(
        bound.minimum, bound.maximum,
      );
      const project: PoseRead<number> = (poses: IAutoMoviePoses): number =>
        projectPoint(
          peer?.key !== undefined
            ? {
                [bound.reference.body]: {
                  [bound.reference.bone]: peer.read(poses),
                },
              }
            : input.actual,
          scope?.local(poses) ?? poses,
        );
      const measure: PoseRead<number[]> = (
        poses: IAutoMoviePoses,
      ): number[] => {
        const value: number = project(poses);
        return [
          ...(bound.minimum !== undefined
            ? [Math.min(0, value - bound.minimum)]
            : []),
          ...(bound.maximum !== undefined
            ? [Math.max(0, value - bound.maximum)]
            : []),
        ];
      };
      return {
        id: bound.id,
        rows: {
          bones: names,
          measure,
          linearize: (poses: IAutoMoviePoses): PoseRead<number[]> => {
            const interval: (value: number) => number[] =
              linearizeInterval(project(poses));
            return (probe: IAutoMoviePoses): number[] =>
              interval(project(probe));
          },
        },
      };
    },
  );
    const fixedSelf: IFixedSelf = selfOf();
    const self: Rows[] = fixedSelf.pairs.map((read) => read(key));
    const supports: Rows[] =
    scope === undefined ? supportRows : supportRows.map(scoped);
    return {
    initial: seed,
    rows: [
      ...relationships.map(
        (relationship: (typeof relationships)[number]): Rows =>
          relationship.rows,
      ),
      ...points.map((point: (typeof points)[number]): Rows => point.rows),
      ...self,
      ...supports,
    ],
    bindings: relationships,
    points,
    iterations: Math.max(
      input.selfAvoidance?.iterations ?? 1,
      ...bindings.map(
        (binding: IAutoMoviePhysicalContactBinding): number =>
          binding.iterations,
      ),
      ...bounds.map(
        (bound: IAutoMoviePhysicalPointBound): number => bound.iterations,
      ),
    ),
    tolerance: Math.min(
      input.selfAvoidance?.tolerance ?? Infinity,
      ...bindings.map(
        (binding: IAutoMoviePhysicalContactBinding): number =>
          binding.tolerance,
      ),
      ...bounds.map(
        (bound: IAutoMoviePhysicalPointBound): number => bound.tolerance,
      ),
    ),
    coupledScalarRows:
      scope === undefined
        ? 0
        : fixedSelf.shapeCount +
          self.length +
          bindings.reduce(
            (sum: number, binding: IAutoMoviePhysicalContactBinding): number =>
              sum + (binding.kind === "contact" ? 3 : 1),
            0,
          ) +
          bounds.reduce(
            (sum: number, bound: IAutoMoviePhysicalPointBound): number =>
              sum +
              Number(bound.minimum !== undefined) +
              Number(bound.maximum !== undefined),
            0,
          ) +
          (input.supports ?? []).reduce(
            (
              sum: number,
              support: NonNullable<Input["supports"]>[number],
            ): number =>
              sum +
              (support.patch
                ? 4 + (support.patch.floorPoints?.length ?? 0)
                : 3),
            0,
          ),
  };

    function scoped(row: Rows): Rows {
      return {
        bones: row.bones.map(key),
        rigidInvariant: row.rigidInvariant,
        measure: (poses: IAutoMoviePoses): number[] =>
          row.measure(scope!.local(poses)),
        linearize: (poses: IAutoMoviePoses): PoseRead<number[]> => {
          const model: PoseRead<number[]> = row.linearize(scope!.local(poses));
          return (probe: IAutoMoviePoses): number[] =>
            model(scope!.local(probe));
        },
      };
    }
  };
}

interface IFixedSelf {
  shapeCount: number;
  pairs: IBindSelfRow[];
}

type IBindSelfRow = (key: (bone: string) => string) => Rows;

function prepareSelf(
  fixed: Pick<Input, "body" | "selfAvoidance" | "geometry">,
  profile: IAutoMoviePhysicalProfile,
): IFixedSelf {
  const shapes: IPreparePhysicalContactTargetRowsShape[] =
    profile.segments.flatMap((segment: IAutoMoviePhysicalSegment) =>
      segment.shapes.map((shape: IAutoMoviePhysicalShape) => ({
        bone: segment.bone,
        shape,
      })),
    );
  const pairs: IBindSelfRow[] = [];
  if (!fixed.selfAvoidance) return { shapeCount: shapes.length, pairs };
  const prepared: (ReturnType<typeof preparePhysicalGeometryShape> | undefined)[] = [];
  function geometryAt(index: number): ReturnType<typeof preparePhysicalGeometryShape> {
    prepared[index] ??= preparePhysicalGeometryShape(fixed.geometry, {
      body: fixed.body,
      ...shapes[index]!,
    });
    return prepared[index]!;
  }
  for (const [first, a] of shapes.entries())
    for (let second = first + 1; second < shapes.length; ++second) {
      const b: IPreparePhysicalContactTargetRowsShape = shapes[second]!;
      if (AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(profile, a.bone, b.bone))
        continue;
      const geometryA = geometryAt(first);
      const geometryB = geometryAt(second);
      const contact = preparePhysicalGeometryContact(
        fixed.geometry,
        geometryA,
        geometryB,
      );
      const linearize = AutoMovieEnginePhysics.prepareLinearizePhysicalSeparation(
        fixed.geometry,
        geometryA.collider,
        geometryB.collider,
      );
      pairs.push((key): Rows => {
        const left: string = key(a.bone);
        const right: string = key(b.bone);
        return {
          bones: left === right ? [left] : [left, right],
          rigidInvariant: true,
          measure: (poses: IAutoMoviePoses): number[] => [
            Math.min(
              0,
              contact(poses[left]!, poses[right]!, 0)?.separation ?? 0,
            ),
          ],
          linearize: (poses: IAutoMoviePoses): PoseRead<number[]> => {
            const firstPose: IAutoMovieRigidTransform = poses[left]!;
            const secondPose: IAutoMovieRigidTransform = poses[right]!;
            const model = linearize(
              firstPose,
              secondPose,
              contact(firstPose, secondPose, 0),
            );
            return (probe: IAutoMoviePoses): number[] => [
              model(probe[left]!, probe[right]!),
            ];
          },
        };
      });
    }
  return { shapeCount: shapes.length, pairs };
}

function defer<Value>(prepare: () => Value): () => Value {
  try {
    const value: Value = prepare();
    return () => value;
  } catch (error) {
    return () => {
      throw error;
    };
  }
}
type Input = IAutoMoviePlanPhysicalContactTargets.IInput;
type Rows = IAutoMovieLinearizePhysicalTargetRows.IRows;

type PoseRead<Value> = (poses: IAutoMoviePoses) => Value;

type Scope = {
  key(bone: string): string;
  local(poses: IAutoMoviePoses): IAutoMoviePoses;
  resolve: ResolvePhysicalContactPose;
};

type IPrepared = {
  initial: Record<string, IAutoMovieRigidTransform>;
  rows: Rows[];
  bindings: IAutoMoviePhysicalContactBindingRows.IResult;
  points: IPrepared.IPoint[];
  iterations: number;
  tolerance: number;
  coupledScalarRows: number;
};

interface IPreparePhysicalContactTargetRowsShape {
  bone: string;
  shape: IAutoMoviePhysicalShape;
}

/*
 * Named shapes of `IPrepared`.
 */
namespace IPrepared {
  /*
   * One bounded point's id and its linearized rows.
   */
  export interface IPoint {
    id: string;
    rows: Rows;
  }
}
