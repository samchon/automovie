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
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPhysicalContactPoseReference } from "./IPhysicalContactPoseReference";
import type { ResolvePhysicalContactPose } from "./ResolvePhysicalContactPose";
import { initialPhysicalContactTargets } from "./initialPhysicalContactTargets";
import { preparePhysicalContactBindingRows } from "./preparePhysicalContactBindingRows";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Prepare one body's geometry constraints against either its local pose map or
 * a common scene candidate.
 */
export function preparePhysicalContactTargetRows(
  input: Input,
  initial?: Record<string, IAutoMovieRigidTransform>,
  scope?: Scope,
): IPrepared {
  const profile: IAutoMoviePhysicalProfile = input.profiles[input.body]!;
  const supportRows: Rows[] = AutoMovieEnginePhysics.physicalContactSupportRows({
    profile,
    supports: input.supports ?? [],
    body: input.body,
    geometry: input.geometry,
    floor: input.floor,
  });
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
  const seed: Record<string, IAutoMovieRigidTransform> =
    initial ?? initialPhysicalContactTargets(input);
  const bindings: IAutoMoviePhysicalContactBinding[] = input.bindings.filter(
    (binding: IAutoMoviePhysicalContactBinding): boolean => binding.weight > 0,
  );
  const key: (bone: string) => string =
    scope?.key ?? ((bone: string): string => bone);
  const shapes: IPreparePhysicalContactTargetRowsShape[] =
    profile.segments.flatMap(
      (segment: IAutoMoviePhysicalSegment): typeof shapes =>
        segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): (typeof shapes)[number] => ({
            bone: segment.bone,
            key: key(segment.bone),
            shape,
          }),
        ),
    );

  interface IPair {
    a: (typeof shapes)[number];
    b: (typeof shapes)[number];
  }
  const pairs: IPair[] = input.selfAvoidance
    ? shapes.flatMap(
        (a: (typeof shapes)[number], index: number): typeof pairs =>
          shapes
            .slice(index + 1)
            .filter(
              (b: typeof a): boolean =>
                !AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(profile, a.bone, b.bone),
            )
            .map((b: typeof a): { a: typeof a; b: typeof a } => ({ a, b })),
      )
    : [];
  const relationships: IAutoMoviePhysicalContactBindingRows.IResult =
    scope === undefined
      ? AutoMovieEnginePhysics.physicalContactBindingRows({ ...input, bindings, initial: seed })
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
      const project: PoseRead<number> = (poses: IAutoMoviePoses): number =>
        AutoMovieEnginePhysics.physicalPointProjection(
          input.body,
          input.profiles,
          peer?.key !== undefined
            ? {
                [bound.reference.body]: {
                  [bound.reference.bone]: peer.read(poses),
                },
              }
            : input.actual,
          bound,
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
              AutoMovieEnginePhysics.linearizePhysicalInterval(
                project(poses),
                bound.minimum,
                bound.maximum,
              );
            return (probe: IAutoMoviePoses): number[] =>
              interval(project(probe));
          },
        },
      };
    },
  );
  const self: Rows[] = pairs.map((pair: (typeof pairs)[number]): Rows => {
    const colliderA: PoseRead<IAutoMoviePreparePhysicalGeometry.ICollider> =
      prepareCollider(pair.a);
    const colliderB: PoseRead<IAutoMoviePreparePhysicalGeometry.ICollider> =
      prepareCollider(pair.b);
    const contact: PoseRead<
      ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]>
    > = (
      poses: IAutoMoviePoses,
    ): ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]> =>
      input.geometry.contact(colliderA(poses), colliderB(poses), 0);
    return {
      bones:
        pair.a.key === pair.b.key
          ? [pair.a.key]
          : [pair.a.key, pair.b.key],
      rigidInvariant: true,
      measure: (poses: IAutoMoviePoses): number[] => [
        Math.min(0, contact(poses)?.separation ?? 0),
      ],
      linearize: (poses: IAutoMoviePoses): PoseRead<number[]> => {
        const model: (
          first: IAutoMovieRigidTransform,
          second: IAutoMovieRigidTransform,
        ) => number = AutoMovieEnginePhysics.linearizePhysicalSeparation(
          input.geometry,
          colliderA(poses),
          colliderB(poses),
          contact(poses),
        );
        return (probe: IAutoMoviePoses): number[] => [
          model(probe[pair.a.key]!, probe[pair.b.key]!),
        ];
      },
    };
  });
  const supports: Rows[] =
    scope === undefined
      ? supportRows
      : supportRows.map(
          (row: Rows): Rows => ({
            bones: row.bones.map(key),
            rigidInvariant: row.rigidInvariant,
            measure: (poses: IAutoMoviePoses): number[] =>
              row.measure(scope.local(poses)),
            linearize: (poses: IAutoMoviePoses): PoseRead<number[]> => {
              const model: PoseRead<number[]> = row.linearize(
                scope.local(poses),
              );
              return (probe: IAutoMoviePoses): number[] =>
                model(scope.local(probe));
            },
          }),
        );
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
        : shapes.length +
          pairs.length +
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

  /*
   * Prepare an admitted shape, borrowed at the selected candidate bone pose.
   */
  function prepareCollider(
    entry: (typeof shapes)[number],
  ): PoseRead<IAutoMoviePreparePhysicalGeometry.ICollider> {
    return (
      poses: IAutoMoviePoses,
    ): IAutoMoviePreparePhysicalGeometry.ICollider => ({
      body: input.body,
      bone: entry.bone,
      shape: entry.shape,
      pose: poses[entry.key]!,
    });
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
  key: string;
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
