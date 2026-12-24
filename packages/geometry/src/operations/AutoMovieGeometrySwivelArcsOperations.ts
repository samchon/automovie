import type { IStereographicSwivel as internalIStereographicSwivel } from "../internal/swivel-arcs/IStereographicSwivel";
import type { IStereographicSwivelForward as internalIStereographicSwivelForward } from "../internal/swivel-arcs/IStereographicSwivelForward";
import type { IStereographicSwivelJacobian as internalIStereographicSwivelJacobian } from "../internal/swivel-arcs/IStereographicSwivelJacobian";
import { arcAboveMargin as internalArcAboveMargin } from "../internal/swivel-arcs/arcAboveMargin";
import { combinedSinusoids as internalCombinedSinusoids } from "../internal/swivel-arcs/combinedSinusoids";
import { complementArcs as internalComplementArcs } from "../internal/swivel-arcs/complementArcs";
import { fittedSinusoid as internalFittedSinusoid } from "../internal/swivel-arcs/fittedSinusoid";
import { leastSinusoidSwivel as internalLeastSinusoidSwivel } from "../internal/swivel-arcs/leastSinusoidSwivel";
import { prepareArcsCover as internalPrepareArcsCover } from "../internal/swivel-arcs/prepareArcsCover";
import { prepareHoldingArc as internalPrepareHoldingArc } from "../internal/swivel-arcs/prepareHoldingArc";
import { prepareLowestSinusoid as internalPrepareLowestSinusoid } from "../internal/swivel-arcs/prepareLowestSinusoid";
import { prepareNearestOutsideArcs as internalPrepareNearestOutsideArcs } from "../internal/swivel-arcs/prepareNearestOutsideArcs";
import { prepareStereographicSwivel as internalPrepareStereographicSwivel } from "../internal/swivel-arcs/prepareStereographicSwivel";
import { scaledSinusoid as internalScaledSinusoid } from "../internal/swivel-arcs/scaledSinusoid";
import { sinusoidRoots as internalSinusoidRoots } from "../internal/swivel-arcs/sinusoidRoots";
import { unionArcs as internalUnionArcs } from "../internal/swivel-arcs/unionArcs";

/** Shared swivel arcs operations. */
export namespace AutoMovieGeometrySwivelArcsOperations {
  export const arcAboveMargin = internalArcAboveMargin;
  export const combinedSinusoids = internalCombinedSinusoids;
  export const complementArcs = internalComplementArcs;
  export const fittedSinusoid = internalFittedSinusoid;
  export type IStereographicSwivel = internalIStereographicSwivel;
  export type IStereographicSwivelForward = internalIStereographicSwivelForward;
  export type IStereographicSwivelJacobian = internalIStereographicSwivelJacobian;
  export const leastSinusoidSwivel = internalLeastSinusoidSwivel;
  export const prepareArcsCover = internalPrepareArcsCover;
  export const prepareHoldingArc = internalPrepareHoldingArc;
  export const prepareLowestSinusoid = internalPrepareLowestSinusoid;
  export const prepareNearestOutsideArcs = internalPrepareNearestOutsideArcs;
  /**
   * Prepare a singularity-free stereographic 7-DOF SEW swivel parameterization
   * with closed-form `forward`, `poleAt` and analytic `jacobian`.
   *
   * Source: `rpiRobotics/stereo-sew@d691747803` (BSD-3-Clause),
   * `IK_helpers/sew_stereo.m:13-72`.
   */
  export const prepareStereographicSwivel = internalPrepareStereographicSwivel;
  export const scaledSinusoid = internalScaledSinusoid;
  export const sinusoidRoots = internalSinusoidRoots;
  export const unionArcs = internalUnionArcs;
}
