import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { basisOf } from "./basisOf";
import { prepareChainFit } from "./prepareChainFit";
import { readHingeRange } from "./readHingeRange";

/*
 * Prepare one hinged two-bone request for evaluation at chosen swivels: the
 * fit's own chain preparation, clinical bases, hinge range, swivel chain and
 * bend-branch roots, with no search.
 * Parameter props: The fit request.
 * Returns: The prepared chain, or null when it is not a hinged two-bone chain
 * (the mid joint's abduction is mobile) or is degenerate.
 */
export function prepareHingedChainAt(
  props: IAutoMovieFitChainToTargetProps,
): prepareHingedChainAt.IPrepared | null {
  return prepareHingedChainAt.source(props)?.at(props.target) ?? null;
}

/*
 * The prepared parts of prepareHingedChainAt.
 */
export namespace prepareHingedChainAt {
  /*
   * Prepare the part of a hinged request its target does not change, once for
   * every target of one unchanged source: the fit's chain preparation
   * (`prepareChainFit`: the rig-only constants, the clinical domains and the
   * articulation-free frames under the source pose), the two joints' clinical
   * bases and the hinge range. Each target then costs only its swivel chain
   * and bend-branch roots (`ISource.at`), the same arithmetic on the same
   * prepared records as a one-shot `prepareHingedChainAt` of that target, so
   * the result is the same to the bit. This is the model/data split of
   * pinocchio (b4a2283, `include/pinocchio/src/algorithm/kinematics.hxx`,
   * `forwardKinematics(model, data, q)`): the model is built once and each
   * query writes only its data.
   *
   * The source's target is not read. Keep every source field (rig, pose,
   * chain, topology, clinical tables, reference) unchanged while the result
   * is in use; the result holds no reading of any target.
   * Parameter props: The fit request; its target is not read.
   * Returns: The source, or null when it is not a hinged two-bone chain or is
   * degenerate.
   */
  export function source(
    props: IAutoMovieFitChainToTargetProps,
  ): ISource | null {
    const workspace: prepareChainFit.IWorkspace = prepareChainFit(props);
    const prepared: prepareChainFit.IWorkspace["prepared"] = workspace.prepared;
    if (
      prepared === null ||
      prepared.lowerDomain.constraint === null ||
      prepared.lowerDomain.constraint.abduction !== null
    )
      return null;
    const kept: NonNullable<prepareChainFit.IWorkspace["prepared"]> = prepared;
    const axes: IAutoMovieJointAxes =
      props.jointAxes?.[props.chain.lower] ?? AutoMovieEngineDefaultJointAxes;
    const upperBasis: IAutoMovieJointAxes =
      workspace.rig?.basis(props.chain.upper, "decomposeJointRotation axes") ??
      basisOf(props.jointAxes?.[props.chain.upper]);
    const lowerBasis: IAutoMovieJointAxes =
      workspace.rig?.basis(props.chain.lower, "decomposeJointRotation axes") ??
      basisOf(axes);
    const range: IPrepareHingedChainAtRange | null = readHingeRange(
      props,
      kept,
      axes,
      lowerBasis,
    );
    return {
      workspace,
      prepared: kept,
      upperBasis,
      lowerBasis,
      at: (target: IAutoMovieVector3): IPrepared | null => {
        const chain: IAutoMovieHingedChainGeometry = {
          upper: kept.upper,
          midOffset: kept.lowerOffset,
          midRest: kept.lowerRotation,
          endOffset: kept.effectorOffset,
          hinge: axes.flexion,
          target,
          ...(range === null ? {} : { range }),
        };
        const branches: IAutoMovieHingedArmSwivel.IStop[] | null =
          AutoMovieEngineHingedArmSwivel.branches(chain);
        if (branches === null || branches.length === 0) return null;
        return {
          workspace,
          prepared: kept,
          upperBasis,
          lowerBasis,
          chain,
          branches,
        };
      },
    };
  }

  /*
   * One hinged source prepared for any target.
   */
  export interface ISource {
    /*
     * The fit's chain workspace: clamp, pose writer and rig.
     */
    workspace: prepareChainFit.IWorkspace;

    /*
     * Its rest geometry and clinical domains.
     */
    prepared: NonNullable<prepareChainFit.IWorkspace["prepared"]>;

    /*
     * The root joint's clinical basis.
     */
    upperBasis: IAutoMovieJointAxes;

    /*
     * The mid joint's clinical basis.
     */
    lowerBasis: IAutoMovieJointAxes;

    /*
     * The request toward a target, model metres: its swivel chain and bend
     * branches; null when the target leaves no branch.
     */
    at(target: IAutoMovieVector3): IPrepared | null;
  }

  /*
   * One prepared hinged request.
   */
  export interface IPrepared {
    /*
     * The fit's chain workspace: clamp, pose writer and rig.
     */
    workspace: prepareChainFit.IWorkspace;

    /*
     * Its rest geometry and clinical domains.
     */
    prepared: NonNullable<prepareChainFit.IWorkspace["prepared"]>;

    /*
     * The root joint's clinical basis.
     */
    upperBasis: IAutoMovieJointAxes;

    /*
     * The mid joint's clinical basis.
     */
    lowerBasis: IAutoMovieJointAxes;

    /*
     * The swivel chain toward the request's target.
     */
    chain: IAutoMovieHingedChainGeometry;

    /*
     * The bend branches in `AutoMovieEngineHingedArmSwivel.branches` order, at least one.
     */
    branches: IAutoMovieHingedArmSwivel.IStop[];
  }
}

interface IPrepareHingedChainAtRange {
  min: number;
  max: number;
}
