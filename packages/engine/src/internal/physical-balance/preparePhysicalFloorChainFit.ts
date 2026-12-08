import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalFloorChainTarget } from "../../physics/AutoMovieEnginePhysicalFloorChainTarget";
import { preparePhysicalShapeBoundsLowest } from "../physical-bounds/preparePhysicalShapeBoundsLowest";
import { prepareSolvePhysicalArticulationTargets } from "../physical-joint-targets/prepareSolvePhysicalArticulationTargets";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import type { IPhysicalFloorChainFitPatch } from "./IPhysicalFloorChainFitPatch";
import type { PhysicalFloorChainFitMeasure } from "./PhysicalFloorChainFitMeasure";

export function preparePhysicalFloorChainFit(
  input: AutoMovieEnginePhysicalFloorChainTarget.FixedInput,
  minimum?: (poses: Readonly<Record<string, IAutoMovieRigidTransform>>) => number,
): {
  solve(
    moment: AutoMovieEnginePhysicalFloorChainTarget.MomentInput,
  ): IAutoMovieSolvePhysicalArticulationTargets.IResult;
  residual(
    moment: AutoMovieEnginePhysicalFloorChainTarget.MomentInput,
    clearance?: number,
  ): number;
} {
  const invalid: string | undefined =
    input.iterations < 1 ||
    input.iterations > 64 ||
    input.tolerance <= 0 ||
    input.chain.length < 2 ||
    !input.contacts.length
      ? "Invalid physical floor-chain target"
      : (input.endpointBone !== undefined &&
            !input.chain.includes(input.endpointBone)) ||
          (input.floorPoints !== undefined &&
            (input.floorPoints.length > 64 ||
              input.floorPoints.some(
                (point: {
                  bone: string;
                  localPoint: IAutoMovieVector3;
                }): boolean => !input.contacts.includes(point.bone),
              )))
        ? "Invalid physical support-plane or endpoint witness"
        : undefined;
  if (invalid !== undefined) {
    const refuse = (): never => {
      throw new Error(invalid);
    };
    return { solve: refuse, residual: refuse };
  }
  const floorPoints = (input.floorPoints ?? []).map((point) => ({
    bone: point.bone,
    place: preparePhysicalSupportPoint(point.localPoint),
  }));
  const endpointBone: string = (input.endpointBone ?? input.chain.at(-1))!;
  const placeEndpoint = preparePhysicalSupportPoint(input.localPoint);
  const patches: readonly IPhysicalFloorChainFitPatch[] = minimum === undefined ? input.contacts.map(
    (bone: string): IPhysicalFloorChainFitPatch => {
      const segment = input.profile.segments.find(
        (candidate: IAutoMoviePhysicalSegment): boolean =>
          candidate.bone === bone,
      );
      return {
        bone,
        shapes: segment?.shapes.map(
          preparePhysicalShapeBoundsLowest,
        ),
      };
    },
  ) : [];
  const lowest = minimum ?? readLowest;
  const solve = prepareSolvePhysicalArticulationTargets({
    profile: input.profile,
    bones: input.chain,
  });
  function lowerBound(
    moment: AutoMovieEnginePhysicalFloorChainTarget.MomentInput,
  ): boolean {
    return (
      floorPoints.length > 0 ||
      (moment.endpointHeight !== undefined && input.fitPatchMinimum !== true)
    );
  }
  function fit(
    moment: AutoMovieEnginePhysicalFloorChainTarget.MomentInput,
  ): IAutoMovieSolvePhysicalArticulationTargets.IResult {
    const floorLowerBound: boolean = lowerBound(moment);
    const measure: PhysicalFloorChainFitMeasure = prepareMeasure(
      moment,
      floorLowerBound,
    );
    return solve({
      targets: moment.targets,
      iterations: input.iterations,
      tolerance: input.tolerance,
      measure,
      linearize: (
        poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
      ): ((
        probe: Readonly<Record<string, IAutoMovieRigidTransform>>,
      ) => number[]) => {
        const active: boolean | undefined = floorLowerBound
          ? lowest(poses) < moment.floor
          : undefined;
        return (
          probe: Readonly<Record<string, IAutoMovieRigidTransform>>,
        ): number[] => measure(probe, active);
      },
    });
  }
  return {
    solve: fit,
    residual: (moment, clearance) =>
      Math.hypot(
        ...prepareMeasure(moment, lowerBound(moment))(
          moment.targets, undefined, clearance,
        ),
      ),
  };

  function readLowest(
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): number {
    let result: number = Infinity;
    let hasShape: boolean = false;
    for (const { bone, shapes } of patches) {
      const pose: IAutoMovieRigidTransform | undefined = poses[bone];
      if (!shapes || !pose)
        throw new Error(`Missing floor-chain patch ${bone}`);
      for (const read of shapes) {
        hasShape = true;
        result = Math.min(result, read(pose));
      }
    }
    if (!hasShape) throw new Error("Empty physical floor-chain patch");
    return result;
  }

  /**
   * Prepare the residual of one goal: the nonlinear height witness follows the
   * same complete convex patch as contact.
   */
  function prepareMeasure(
    moment: AutoMovieEnginePhysicalFloorChainTarget.MomentInput,
    floorLowerBound: boolean,
  ): PhysicalFloorChainFitMeasure {
    const { goal, endpointHeight } = moment;
    return (
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
      activeFloor?: boolean,
      measuredClearance?: number,
    ): number[] => {
      const endpoint: IAutoMovieVector3 = placeEndpoint(poses[endpointBone]!);
      const clearance: number = measuredClearance ?? (lowest(poses) - moment.floor);
      const floor: number =
        !floorLowerBound || activeFloor === true
          ? clearance
          : activeFloor === false
            ? 0
            : Math.min(0, clearance);
      const rows: number[] = [endpoint.x - goal.x, endpoint.z - goal.z];
      if (endpointHeight !== undefined) rows.push(endpoint.y - endpointHeight);
      for (const point of floorPoints)
        rows.push(point.place(poses[point.bone]!).y - moment.floor);
      rows.push(floor);
      return rows;
    };
  }
}
