import type { IAutoMovieAngleRange, IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieVector3 } from "@automovie/interface";

import { cross, dot, scale } from "../../vectors/vector3";
import { swivelReadingRig } from "../swivel-readings/swivelReadingRig";
import type { IAlong } from "./IAlong";
import type { IDistalEndSwivelReader } from "./IDistalEndSwivelReader";
import type { IDistalEndSwivelReadings } from "./IDistalEndSwivelReadings";
import type { IDistalEndSwivelReadingsProps } from "./IDistalEndSwivelReadingsProps";
import { prepareAlong } from "./prepareAlong";

export function prepareDistalEndSwivelReadings(props: IDistalEndSwivelReadingsProps): IDistalEndSwivelReader | null {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (constraint === null) return null;
  if (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
    return null;
  if (constraint.twist !== null) return null;
  // The column readings below use the legacy end-joint swing chart.
  if (
    props.basis.rotationOrder !== undefined ||
    props.basis.twistPlacement === "distal"
  )
    return null;
  const basis: IAutoMovieJointAxes = props.basis;
  const handed: 1 | -1 =
    dot(
      basis.twist,
      cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const twist: IAutoMovieVector3 = scale(
    basis.twist,
    handed,
  );

  // The rest carries the mid segment's axis onto the joint's twist axis or
  // onto its opposite (a limb whose bones run against their own twist
  // axis, as one side of a rig that gives both sides one basis). The
  // derivation reads where the twist axis itself is carried, so the
  // opposite sense reads the direction negated.
  const aligned: number = dot(props.axis, twist);
  if (Math.abs(aligned) <= 1 - 1e-9) return null;
  const sense: 1 | -1 = aligned > 0 ? 1 : -1;

  const abductionRange: IAutoMovieAngleRange | null = constraint.abduction;
  const abduction: readonly [number, number] | null =
    abductionRange === null
      ? null
      : swivelReadingRig(
          abductionRange,
          props.frame?.abduction,
        );
  if (abduction !== null && (abduction[0] < -90 || abduction[1] > 90))
    return null;
  const flexionRange: IAutoMovieAngleRange | null = constraint.flexion;
  const flexion: readonly [number, number] | null =
    flexionRange === null
      ? null
      : swivelReadingRig(
          flexionRange,
          props.frame?.flexion,
        );
  if (flexion !== null && flexion[1] - flexion[0] > 180) return null;
  const onFlexion: IAlong = prepareAlong(sense, basis.flexion);
  const onAbduction: IAlong = prepareAlong(sense, basis.abduction);
  const onTwist: IAlong = prepareAlong(sense, twist);
  return {
    abduction,
    flexion,
    sense,
    read: (direction: (swivel: number) => IAutoMovieVector3): IDistalEndSwivelReadings => {
      // The direction's three components on the basis, each a sinusoid of the swivel.
      const zero: IAutoMovieVector3 = direction(0);
      const quarter: IAutoMovieVector3 = direction(90);
      const half: IAutoMovieVector3 = direction(180);
      return {
        onFlexion: onFlexion(zero, quarter, half),
        onAbduction: onAbduction(zero, quarter, half),
        onTwist: onTwist(zero, quarter, half),
      };
    },
  };
}
