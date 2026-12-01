import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMovieSolvePhysicalFloorChainTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalShapeBoundsImplementation } from "./internal/physicalShapeBoundsImplementation";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/** Physical floor-chain target fitting. */
export namespace AutoMovieEnginePhysicalFloorChainTarget {
  /**
   * Prepare a chain's fit, which fits endpoint goals and their floor constraints
   * together using bounded native joint coordinates. The residual retains
   * unresolved endpoint and floor errors.
   */
  export function prepareSolve(
    input: FixedInput,
  ): (
    moment: MomentInput,
  ) => IAutoMovieSolvePhysicalArticulationTargets.IResult {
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
    const floorPoints: NonNullable<
      IAutoMovieSolvePhysicalFloorChainTarget.IInput["floorPoints"]
    > = input.floorPoints ?? [];
    const endpointBone: string = (input.endpointBone ?? input.chain.at(-1))!;
    const patches: readonly IPatch[] = input.contacts.map(
      (bone: string): IPatch => ({
        bone,
        segment: input.profile.segments.find(
          (candidate: IAutoMoviePhysicalSegment): boolean =>
            candidate.bone === bone,
        ),
      }),
    );
    return (
      moment: MomentInput,
    ): IAutoMovieSolvePhysicalArticulationTargets.IResult => {
      if (invalid !== undefined) throw new Error(invalid);
      const floorLowerBound: boolean =
        floorPoints.length > 0 ||
        (moment.endpointHeight !== undefined && input.fitPatchMinimum !== true);
      const measure: Measure = prepareMeasure(moment, floorLowerBound);
      return AutoMovieEnginePhysics.solvePhysicalArticulationTargets({
        profile: input.profile,
        bones: input.chain,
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
            ? measure(poses).at(-1)! < 0
            : undefined;
          return (
            probe: Readonly<Record<string, IAutoMovieRigidTransform>>,
          ): number[] => measure(probe, active);
        },
      });
    };

    /*
     * Prepare the residual of one goal: the nonlinear height witness follows the
     * same complete convex patch as contact.
     */
    function prepareMeasure(
      moment: MomentInput,
      floorLowerBound: boolean,
    ): Measure {
      const { goal, endpointHeight } = moment;
      return (
        poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
        activeFloor?: boolean,
      ): number[] => {
      const endpoint: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
        poses[endpointBone]!,
        input.localPoint,
      );
      const heights: number[] = patches.flatMap(
        ({ bone, segment }: IPatch): number[] => {
          const pose: IAutoMovieRigidTransform | undefined = poses[bone];
          if (!segment || !pose)
            throw new Error(`Missing floor-chain patch ${bone}`);
          return segment.shapes.map(
            (shape: IAutoMoviePhysicalShape): number =>
              physicalShapeBoundsImplementation.physicalShapeBounds(pose, shape).min.y,
          );
        },
      );
      if (!heights.length) throw new Error("Empty physical floor-chain patch");
      const clearance: number = Math.min(...heights) - moment.floor;
      const floor: number =
        !floorLowerBound || activeFloor === true
          ? clearance
          : activeFloor === false
            ? 0
            : Math.min(0, clearance);
      const rows: number[] = [
        endpoint.x - goal.x,
        endpoint.z - goal.z,
      ];
      if (endpointHeight !== undefined) rows.push(endpoint.y - endpointHeight);
      for (const point of floorPoints)
        rows.push(
          AutoMovieEnginePhysics.physicalSupportPoint(poses[point.bone]!, point.localPoint).y -
            moment.floor,
        );
      rows.push(floor);
      return rows;
      };
    }
  }

  /** What every fit of one chain shares. */
  export type FixedInput = Omit<
    IAutoMovieSolvePhysicalFloorChainTarget.IInput,
    keyof MomentInput
  >;

  /** The seed, the goal, its height and the floor of one fit. */
  export type MomentInput = Pick<
    IAutoMovieSolvePhysicalFloorChainTarget.IInput,
    "targets" | "goal" | "endpointHeight" | "floor"
  >;
}

/*
 * A fit's residual at a posture, on a side of the floor when given.
 */
type Measure = (
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  activeFloor?: boolean,
) => number[];

/*
 * One contact patch and its segment, if the profile declares it.
 */
interface IPatch {
  bone: string;
  segment: IAutoMoviePhysicalSegment | undefined;
}
