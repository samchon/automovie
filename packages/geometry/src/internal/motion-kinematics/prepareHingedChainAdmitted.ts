import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryDistalTwistSwivelRange } from "../../kinematics/inverse/AutoMovieGeometryDistalTwistSwivelRange";
import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryScalarArithmeticOperations } from "../../operations/AutoMovieGeometryScalarArithmeticOperations";
import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import { prepareDistalTwistRange } from "../distal-twist/prepareDistalTwistRange";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import { prepareDistalEndSwivelAdmitted } from "../joint-rom/prepareDistalEndSwivelAdmitted";
import { prepareDistalEndSwivelNearest } from "../joint-rom/prepareDistalEndSwivelNearest";
import type { IAdmittedHingedChain } from "./IAdmittedHingedChain";
import type { IHingedCandidateModel } from "./IHingedCandidateModel";
import type { IHingedPoser } from "./IHingedPoser";

const nearestCycle = AutoMovieGeometryScalarArithmeticOperations.nearestCycle;
const complementArcs = AutoMovieGeometrySwivelArcsOperations.complementArcs;
const fittedSinusoid = AutoMovieGeometrySwivelArcsOperations.fittedSinusoid;
const leastSinusoidSwivel = AutoMovieGeometrySwivelArcsOperations.leastSinusoidSwivel;
const prepareHoldingArc = AutoMovieGeometrySwivelArcsOperations.prepareHoldingArc;
const prepareNearestOutsideArcs = AutoMovieGeometrySwivelArcsOperations.prepareNearestOutsideArcs;
const scaledSinusoid = AutoMovieGeometrySwivelArcsOperations.scaledSinusoid;
const unionArcs = AutoMovieGeometrySwivelArcsOperations.unionArcs;

/**
 * Prepare `IHingedChainPlacer.admitted`: the swivels of each bend branch that
 * every joint's range admits, nearest a pole, without a search.
 *
 * Tolani, Goswami and Badler (2000), "Real-time inverse kinematics techniques
 * for anthropomorphic limbs", Graphical Models 62:353: section 3.2.3 maps each
 * joint's range to arcs of the swivel and intersects them, and section 3.2.4
 * takes the feasible swivel nearest the desired one. The branch is the hinge
 * angle's sign by the law of cosines, and the desired swivel turns the middle
 * joint into the half plane of the pole, as ozz-animation 744eb9d99f does in
 * `src/animation/runtime/ik_two_bone_job.cc`, `ComputeStartJoint`.
 *
 * Every range is read from its own joint: the root from `feasible`, an end
 * joint carried by a twisting segment from `boxArcs`, that segment's twist
 * from `prepareDistalTwistRange`, and an end joint with one immobile axis from
 * `immobile`. A range whose analysis does not apply refuses nothing here, so
 * the caller measures the placed pose before accepting it.
 */
export function prepareHingedChainAdmitted(
  source: Pick<IAutoMovieFitChainToTargetProps, "effectorRotation">,
  { prepared, rig: hinged }: IPrepareHingedChainSourceSource,
  rig: Pick<AutoMovieGeometryMotionKinematics.IHingedChainFitRig, "distalTwist">,
  model: IHingedCandidateModel,
): IAdmittedHingedChain {
  const { along, boxArcs, end }: IHingedCandidateModel = model;
  const requested: IAutoMovieQuaternion | undefined = source.effectorRotation;
  const rotation: IAutoMovieQuaternion | null =
    requested === undefined
      ? null
      : AutoMovieGeometryQuaternion.normalize(requested);
  const back: IAutoMovieQuaternion | null =
    rotation === null ? null : AutoMovieGeometryQuaternion.inverse(rotation);
  const twistRange: ReturnType<typeof prepareDistalTwistRange> | null =
    rotation === null || !model.distal
      ? null
      : prepareDistalTwistRange({
          prepared,
          axis: hinged.lowerBasis.twist,
          frame: model.lowerFrame?.twist,
          flexion: end.basis.flexion,
          fixed: rig.distalTwist(),
        });

  // The mid bone's world rotation at a swivel of a branch.
  function lowerWorld(
    posed: IHingedPoser,
    swivel: number,
  ): IAutoMovieQuaternion {
    const at: AutoMovieGeometryHingedArmSwivel.IPoseResult = posed(swivel);
    return AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(
          prepared.upper.worldRotation,
          at.upper,
        ),
        prepared.lowerRotation,
      ),
      at.lower,
    );
  }

  // The swivel carrying the mid joint farthest toward the pole. Its offset
  // along the pole is a sinusoid of the swivel, constant where the pole lies on
  // the line to the target; the aim alone then stands, as in ozz.
  function poleSwivel(
    posed: IHingedPoser,
    toward: IAutoMovieVector3,
  ): number {
    function read(swivel: number): number {
      return AutoMovieGeometryVector3.dot(
        AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.multiply(
            prepared.upper.worldRotation,
            posed(swivel).upper,
          ),
          prepared.lowerOffset,
        ),
        toward,
      );
    }
    return (
      leastSinusoidSwivel(
        scaledSinusoid(fittedSinusoid(read(0), read(90), read(180)), -1),
      ) ?? 0
    );
  }

  // The end joint's refusals on a branch; null where its analysis is absent.
  function boxRefused(
    posed: IHingedPoser,
  ): IAutoMovieSwivelArcs.IArc[] | "all" | null {
    if (back === null || along === null || boxArcs === null) return null;
    return boxArcs((swivel: number): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(
        back,
        AutoMovieGeometryQuaternion.rotateVector(
          lowerWorld(posed, swivel),
          along,
        ),
      ),
    );
  }

  return (
    at: IPrepareHingedChainSourcePrepared,
    pole: IAutoMovieVector3,
  ): AutoMovieGeometryMotionKinematics.IHingedChainAdmission[] => {
    const toward: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      pole,
      prepared.upper.worldPosition,
    );
    return at.branches.map(
      (
        stop: IAutoMovieHingedArmSwivel.IStop,
        branch: number,
      ): AutoMovieGeometryMotionKinematics.IHingedChainAdmission => {
        const posed: IHingedPoser = at.posed.pose(stop.theta);
        const desired: number = poleSwivel(posed, toward);
        const feasible: IAutoMovieSwivelArcs.IArc[] | "all" = model.feasible(
          (swivel: number): IAutoMovieQuaternion => posed(swivel).upper,
        );
        const feasibleAt: (
          swivel: number,
        ) => IAutoMovieSwivelArcs.IArc | null =
          feasible === "all"
            ? (): null => null
            : prepareHoldingArc(feasible);

        function admission(
          swivels: readonly number[],
          refused: AutoMovieGeometryMotionKinematics.IHingedChainAdmission["refused"],
          admittedAt?: (swivel: number) => IAutoMovieSwivelArcs.IArc | null,
        ): AutoMovieGeometryMotionKinematics.IHingedChainAdmission {
          return {
            branch,
            shortfall: stop.shortfall,
            pole: desired,
            seeds: swivels
              .map((swivel: number): number =>
                nearestCycle(swivel, desired, 360),
              )
              .sort(
                (a: number, b: number): number =>
                  Math.abs(a - desired) - Math.abs(b - desired) || a - b,
              )
              .map((swivel: number): IAutoMovieSwivelSeed => {
                const held: IAutoMovieSwivelArcs.IArc | null =
                  feasibleAt(swivel);
                const admitted: IAutoMovieSwivelArcs.IArc | null =
                  admittedAt?.(swivel) ?? null;
                return {
                  swivel,
                  branch,
                  ...(admitted === null ? {} : { admitted }),
                  ...(held === null ? {} : { feasible: held }),
                };
              }),
            refused,
          };
        }
        if (feasible !== "all" && feasible.length === 0)
          return admission([], "upper");
        const root: readonly IAutoMovieSwivelArcs.IArc[] =
          feasible === "all" ? [] : complementArcs(unionArcs(feasible));

        // An end joint with one immobile axis takes the rotation only where the
        // rotation asked of it reads that axis neutral.
        const roots: number[] | null =
          rotation === null || model.distal
            ? null
            : model.immobile((swivel: number): IAutoMovieQuaternion =>
                AutoMovieGeometryQuaternion.normalize(
                  AutoMovieGeometryQuaternion.multiply(
                    end.restInverse,
                    AutoMovieGeometryQuaternion.multiply(
                      AutoMovieGeometryQuaternion.inverse(
                        lowerWorld(posed, swivel),
                      ),
                      rotation,
                    ),
                  ),
                ),
              );
        if (roots !== null) {
          const outside: (swivel: number) => number | null =
            prepareNearestOutsideArcs(unionArcs(root));
          const swivels: number[] = roots.filter(
            (swivel: number): boolean => outside(swivel) === swivel,
          );
          return admission(swivels, swivels.length === 0 ? "effector" : null);
        }

        const box: IAutoMovieSwivelArcs.IArc[] | "all" | null =
          boxRefused(posed);
        const refused: IAutoMovieSwivelArcs.IArc[] | "all" =
          box === "all" ? "all" : unionArcs([...root, ...(box ?? [])]);
        const range: AutoMovieGeometryDistalTwistSwivelRange.IRange | null =
          refused === "all" || rotation === null || twistRange === null
            ? null
            : twistRange({ posed, rotation });
        const nearest: number | null = prepareDistalEndSwivelNearest(
          refused,
          range,
        )(desired);
        if (nearest === null) return admission([], "effector");
        // The reading falls back to the box alone where the twist range admits
        // no swivel.
        return range !== null && !range.admits(nearest)
          ? admission([], "lower")
          : admission(
              [nearest],
              null,
              box === null
                ? undefined
                : prepareDistalEndSwivelAdmitted(
                    box,
                    range,
                    AutoMovieGeometryHingedArmSwivel.RESOLUTION,
                  ),
            );
      },
    );
  };
}
