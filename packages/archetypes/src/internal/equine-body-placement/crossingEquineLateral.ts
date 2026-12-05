import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedHoofTrackCrossing } from "../quadruped-gait/QuadrupedHoofTrackCrossing";
import type { IQuadrupedHoofTrackCross } from "../quadruped-gait/IQuadrupedHoofTrackCross";

import type { IEquineLateralWindow } from "./IEquineLateralWindow";
import type { IEquineLateralSpan } from "./IEquineLateralSpan";
import { spansOfEquineLateral } from "./spansOfEquineLateral";
import { EQUINE_LATERAL_DEGREE } from "./EQUINE_LATERAL_DEGREE";

/**
 * The crossover of leg-yielding and half-pass: the stances of the legs away
 * from the movement, shifted toward it in the body frame so each lands across
 * its partner's track.
 *
 * DR111.2.b and DR112.2.b have the outside legs cross in front of the inside
 * legs. A rigid trunk carries each hoof sideways in the body frame by D =
 * travel · sin|ψ| over one stance, ψ the heading offset, so a footprint
 * centred under its neutral point lands D/2 toward the movement and leaves
 * D/2 away from it. The crossing hoof's stance is therefore shifted toward
 * the movement by Δ = max(0, W − D + 2r), W the pair's neutral track width
 * and r its pastern's radius, so it lands at least one hoof breadth beyond
 * the point its partner leaves from; a figure's entry and recovery scale Δ by
 * the same minimum-jerk share as the heading. The shift is taken up by limb
 * adduction of about asin(Δ / L), L the attachment-to-hoof length. That
 * adduction is authored and provisional: a search for "horse forelimb
 * adduction abduction angle degrees shoulder half-pass leg-yield kinematics
 * range of motion hip adduction equine" found no measured equine shoulder or
 * hip adduction range, only fetlock adduction-abduction of 13 ± 7 degrees at
 * walk and 18 ± 7 at trot and a passive stifle adduction of 6 ± 2.7 degrees,
 * neither of which bounds the shoulder or hip.
 * `AutoMovieArchetypeEquineJointLimits` therefore holds no such bound; the
 * limb reach and the ride's pose fit refuse a shift they cannot take.
 * Parameter windows: The admitted figures.
 * Parameter limbs: The neutral limb points in model metres, the hoof endpoint
 * last.
 * Parameter parts: The neutral model parts, read for each pastern's radius.
 * Returns: The stance shift of a two-track figure's crossing legs, or
 * undefined when the ride has no leg-yield or half-pass.
 */
export function crossingEquineLateral(
  windows: readonly IEquineLateralWindow[],
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  parts: readonly IAutoMovieModelPart[],
): QuadrupedHoofTrackCrossing | undefined {
  const crossed: readonly IEquineLateralWindow[] = windows.filter(
    (window: IEquineLateralWindow): boolean =>
      window.kind === "leg-yield" || window.kind === "half-pass",
  );
  if (crossed.length === 0) return undefined;
  const holding: (t: number) => IEquineLateralSpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(spansOfEquineLateral(crossed));

  /**
   * The pastern radius, metres, of one limb.
   */
  function radius(limb: AutoMovieArchetypeQuadrupedBody.Limb): number {
    const part: IAutoMovieModelPart | undefined = parts.find(
      (candidate: IAutoMovieModelPart): boolean =>
        candidate.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
    );
    if (
      part?.geometry.type !== "primitive" ||
      part.geometry.shape.type === "box" ||
      part.geometry.shape.type === "plane"
    )
      throw new RangeError(`The ${limb} pastern has no radius`);
    return part.geometry.shape.radius;
  }
  const fore: IPair = {
    width: Math.abs(limbs.leftFore[4]!.x - limbs.rightFore[4]!.x),
    radius: Math.max(radius("leftFore"), radius("rightFore")),
  };
  const hind: IPair = {
    width: Math.abs(limbs.leftHind[4]!.x - limbs.rightHind[4]!.x),
    radius: Math.max(radius("leftHind"), radius("rightHind")),
  };
  return (
    start: number,
    end: number,
    travel: number,
    front: boolean,
  ): IQuadrupedHoofTrackCross | undefined => {
    const middle: number = (start + end) / 2;
    // A figure holds the seconds strictly inside both of its ends.
    const span: IEquineLateralSpan | undefined = holding(middle);
    if (span === undefined || middle <= span.start) return undefined;
    const window: IEquineLateralWindow = span.window;
    const share: number = span.entered(middle);
    const pair: IPair = front ? fore : hind;
    const lateral: number =
      Math.abs(travel) * Math.sin(Math.abs(window.yaw * share) / EQUINE_LATERAL_DEGREE);
    return {
      toward: window.yaw < 0 ? 1 : -1,
      shift: share * Math.max(0, pair.width - lateral + 2 * pair.radius),
    };
  };
}

/**
 * One pair's neutral track width and largest pastern radius, metres.
 */
interface IPair {
  /**
   * Lateral distance between the pair's neutral hoof endpoints.
   */
  width: number;
  /**
   * The larger pastern radius of the pair.
   */
  radius: number;
}
