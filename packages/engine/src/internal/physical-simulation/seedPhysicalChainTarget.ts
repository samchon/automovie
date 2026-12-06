import type { IAutoMoviePhysicalJoint, IAutoMovieRigidTransform, IAutoMovieSeedPhysicalChainTarget, IAutoMovieTwoBoneArticulation, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { prepareTwoBoneChainArticulation } from "../kinematics/kinematic-chains/prepareTwoBoneChainArticulation";
import type { ISeedPhysicalChainTargetAxis } from "./ISeedPhysicalChainTargetAxis";
import type { ISeedPhysicalChainTargetCarrier } from "./ISeedPhysicalChainTargetCarrier";

/**
 * Seed one fit's targets.
 */
export function seedPhysicalChainTarget(
  input: IAutoMovieSeedPhysicalChainTarget.IInput,
  carriers: readonly (ISeedPhysicalChainTargetCarrier | undefined)[],
  anchors: readonly ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalJointPoint>[],
  endpointOf: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalSupportPoint>,
): void {
  // The chain's distinct anchors, by their places in the chain.
  const places: number[] = [];
  for (const place of input.chain.keys())
    if (
      !places.length ||
      lengthVector3(
        subtractVector3(
          point(place),
          point(places.at(-1)!),
        ),
      ) > input.tolerance
    )
      places.push(place);
  const distinct: string[] = places.map(
    (place: number): string => input.chain[place]!,
  );
  const endpoint: IAutoMovieVector3 = endpointOf(
    input.targets[input.chain.at(-1)!]!,
  );
  const virtual: boolean =
    distinct.length === 2 &&
    lengthVector3(
      subtractVector3(endpoint, point(places[1]!)),
    ) > input.tolerance;
  if (distinct.length < 3 && !virtual) return;
  const first: string = distinct[0]!;
  const middle: string = distinct[1]!;
  const tip: string | undefined = virtual ? undefined : distinct[2]!;
  const tipPoint: IAutoMovieVector3 = tip ? point(places[2]!) : endpoint;
  const upper: IAutoMovieVector3 = subtractVector3(
    point(places[1]!),
    point(places[0]!),
  );
  const lower: IAutoMovieVector3 = subtractVector3(
    tipPoint,
    point(places[1]!),
  );
  if (
    lengthVector3(crossVector3(upper, lower)) >
    input.tolerance ** 2
  )
    return;
  const carrier: ISeedPhysicalChainTargetCarrier | undefined = carriers[places[1]!];
  if (!carrier?.axes.length) return;
  const { joint }: ISeedPhysicalChainTargetCarrier = carrier;
  const frame: IAutoMovieRigidTransform["rotation"] =
    multiplyQuaternion(
      input.targets[joint.parent]!.rotation,
      joint.parentFrame.rotation,
    );
  const goal: IAutoMovieVector3 = subtractVector3(
    input.goal,
    subtractVector3(endpoint, tipPoint),
  );
  const plane: IAutoMovieVector3 = crossVector3(
    subtractVector3(goal, point(places[0]!)),
    upper,
  );
  const hasPlane: boolean = lengthVector3(plane) > 0;
  const axes: ISeedPhysicalChainTargetAxis[] = carrier.axes
    .map(({ direction: local, width, sign }): ISeedPhysicalChainTargetAxis => {
      const direction: IAutoMovieVector3 =
        rotateVectorQuaternion(frame, local);
      return {
        direction,
        score: hasPlane
          ? Math.abs(dotVector3(direction, plane))
          : width,
        sign,
      };
    })
    .sort((a, b): number => b.score - a.score);
  const chosen: (typeof axes)[number] = axes[0]!;
  const originalUpper: IAutoMovieRigidTransform["rotation"] = {
    ...input.targets[first]!.rotation,
  };
  const originalLower: IAutoMovieRigidTransform["rotation"] = {
    ...input.targets[middle]!.rotation,
  };
  const originalTip: IAutoMovieRigidTransform["rotation"] | undefined = tip
    ? { ...input.targets[tip]!.rotation }
    : undefined;
  const solution: IAutoMovieTwoBoneArticulation | undefined =
    prepareTwoBoneChainArticulation({
      upper: { worldPosition: point(places[0]!), worldRotation: originalUpper },
      lower: { worldPosition: point(places[1]!), worldRotation: originalLower },
      end: tipPoint,
    })?.target(goal)?.solve(
      scaleVector3(
        chosen.direction,
        chosen.sign,
      ),
    );
  if (!solution) return;
  const upperWorld: IAutoMovieRigidTransform["rotation"] =
    multiplyQuaternion(originalUpper, solution.upper);
  const delta: IAutoMovieRigidTransform["rotation"] =
    multiplyQuaternion(
      upperWorld,
      inverseQuaternion(originalUpper),
    );
  fit(0, upperWorld);
  fit(
    1,
    multiplyQuaternion(
      multiplyQuaternion(delta, originalLower),
      solution.lower,
    ),
  );
  if (tip && originalTip) fit(2, originalTip);

  /**
   * Resolve actual anchors, including off-centre primitive origins.
   */
  function point(place: number): IAutoMovieVector3 {
    return anchors[place]!(input.targets);
  }

  /**
   * Project the analytic orientation of one of the distinct anchors' bones
   * through only the declared bounded motor axes.
   */
  function fit(
    anchor: number,
    world: IAutoMovieRigidTransform["rotation"],
  ): void {
    const bone: string = distinct[anchor]!;
    const targetJoint: IAutoMoviePhysicalJoint | undefined =
      carriers[places[anchor]!]?.joint;
    if (!targetJoint) return;
    for (let pass: number = 0; pass < 3; pass++)
      for (const axis of targetJoint.axes) {
        const parentFrame: IAutoMovieRigidTransform["rotation"] =
          multiplyQuaternion(
            input.targets[targetJoint.parent]!.rotation,
            targetJoint.parentFrame.rotation,
          );
        const inverse: IAutoMovieRigidTransform["rotation"] =
          inverseQuaternion(parentFrame);
        const current: IAutoMovieRigidTransform["rotation"] =
          multiplyQuaternion(
            inverse,
            multiplyQuaternion(
              input.targets[bone]!.rotation,
              targetJoint.childFrame.rotation,
            ),
          );
        const desired: IAutoMovieRigidTransform["rotation"] =
          multiplyQuaternion(
            inverse,
            multiplyQuaternion(
              world,
              targetJoint.childFrame.rotation,
            ),
          );
        const angle: number =
          2 * Math.atan2(desired[axis.axis], desired.w) -
          2 * Math.atan2(current[axis.axis], current.w);
        input.rotate(
          targetJoint,
          axis,
          Math.atan2(Math.sin(angle), Math.cos(angle)),
        );
      }
  }
}
