import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalContactBindingRows,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSurfaceAnchor,
  IAutoMoviePoses,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IPhysicalContactPoseReference } from "./IPhysicalContactPoseReference";
import type { ResolvePhysicalContactPose } from "./ResolvePhysicalContactPose";
import { preparePhysicalGeometryContact } from "../../internal/physical-geometry/preparePhysicalGeometryContact";
import { preparePhysicalGeometryProjection } from "../../internal/physical-geometry/preparePhysicalGeometryProjection";
import { preparePhysicalGeometryShape } from "../../internal/physical-geometry/preparePhysicalGeometryShape";

/*
 * Compile contact and separation rows against resolved source and receiver
 * placements. Both exact and linearized reads use the same pair of poses.
 */
export function preparePhysicalContactBindingRows(
  input: IAutoMoviePhysicalContactBindingRows.IInput,
  resolve: ResolvePhysicalContactPose,
): IAutoMoviePhysicalContactBindingRows.IResult {
  return input.bindings.map(
    (
      binding: IAutoMoviePhysicalContactBinding,
    ): { id: string; rows: IAutoMovieLinearizePhysicalTargetRows.IRows } => {
      const source: IAutoMoviePhysicalShape = shape(
        input.profiles[input.body]!,
        binding.source,
      );
      const receiverShape: IAutoMoviePhysicalShape = shape(
        input.profiles[binding.target.body]!,
        binding.target,
      );
      const own: boolean = binding.target.body === input.body;
      const sourcePose: IPhysicalContactPoseReference = resolve(
        input.body,
        binding.source.bone,
      );
      const receiver: IPhysicalContactPoseReference = resolve(
        binding.target.body,
        binding.target.bone,
      );
      const sourceCollider = {
        body: input.body,
        bone: binding.source.bone,
        shape: source,
      };
      const receiverCollider = {
        body: binding.target.body,
        bone: binding.target.bone,
        shape: receiverShape,
      };
      const sourceGeometry = preparePhysicalGeometryShape(
        input.geometry,
        sourceCollider,
      );
      const query = preparePhysicalGeometryContact(
        input.geometry,
        sourceGeometry,
        preparePhysicalGeometryShape(input.geometry, receiverCollider),
      );
      const bones: string[] = [
        ...(sourcePose.key === undefined ? [] : [sourcePose.key]),
        ...(receiver.key === undefined || receiver.key === sourcePose.key
          ? []
          : [receiver.key]),
      ];
      if (binding.kind === "separate") {
        const linearize = AutoMovieEnginePhysics.prepareLinearizePhysicalSeparation(
          input.geometry,
          sourceCollider,
          receiverCollider,
        );
        function contact(
          poses: IAutoMoviePoses,
        ): ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]> {
          return query(sourcePose.read(poses), receiver.read(poses), 0);
        }
        return {
          id: binding.id,
          rows: {
            bones,
            rigidInvariant: own,
            measure: (poses: IAutoMoviePoses): number[] => [
              Math.min(0, contact(poses)?.separation ?? 0) * binding.weight,
            ],
            linearize: (
              poses: IAutoMoviePoses,
            ): ((probe: IAutoMoviePoses) => number[]) => {
              const first: IAutoMovieRigidTransform = sourcePose.read(poses);
              const second: IAutoMovieRigidTransform = receiver.read(poses);
              const model = linearize(first, second, query(first, second, 0));
              return (probe: IAutoMoviePoses): number[] => [
                model(sourcePose.read(probe), receiver.read(probe)) *
                  binding.weight,
              ];
            },
          },
        };
      }
      const pose: IAutoMovieRigidTransform = receiver.read(input.initial);
      const measured: ReturnType<
        IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
      > = query(
        sourcePose.read(input.initial),
        receiver.read(input.initial),
        0,
        100,
      );
      if (!measured)
        throw new Error("Contact binding exceeds query domain: " + binding.id);
      const anchor: IAutoMoviePhysicalShapeSurfaceAnchor.IResult = binding
        .target.normal
        ? AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(receiverShape)(pose, binding.target.normal)
        : {
            point: AutoMovieEngineVector3.add(
              measured.point,
              AutoMovieEngineVector3.scale(
                measured.normal,
                measured.separation / 2,
              ),
            ),
            normal: AutoMovieEngineVector3.scale(measured.normal, -1),
          };
      const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(pose.rotation),
        AutoMovieEngineVector3.subtract(anchor.point, pose.position),
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(pose.rotation),
        anchor.normal,
      );
      const project = preparePhysicalGeometryProjection(
        input.geometry,
        sourceGeometry,
      );
      const start: IAutoMovieVector3 = project(
        sourcePose.read(input.initial),
        anchor.point,
      );
      const endpointOf = AutoMovieEnginePhysics.preparePhysicalSupportPoint(point);
      function measure(poses: IAutoMoviePoses): number[] {
        const target: IAutoMovieRigidTransform = receiver.read(poses);
        const endpoint: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          endpointOf(target),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(target.rotation, normal),
            binding.compression,
          ),
        );
        const goal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          start,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(endpoint, start),
            binding.weight,
          ),
        );
        const difference: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          project(sourcePose.read(poses), goal),
          goal,
        );
        return [difference.x, difference.y, difference.z];
      }
      return {
        id: binding.id,
        rows: { bones, measure, linearize: (): typeof measure => measure },
      };
    },
  );
}

/*
 * Admission owns selector validity; the call-local fitter borrows declared
 * geometry.
 */
function shape(
  profile: IAutoMoviePhysicalProfile,
  selector: IShapeSelector,
): IAutoMoviePhysicalShape {
  return profile.segments
    .find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === selector.bone,
    )!
    .shapes.find(
      (candidate: IAutoMoviePhysicalShape): boolean =>
        candidate.id === selector.shape,
    )!;
}

interface IShapeSelector {
  bone: string;
  shape: string;
}
