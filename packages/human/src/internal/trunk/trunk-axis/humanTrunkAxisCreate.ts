import {
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
  AutoMovieGeometryViewParameter,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanTrunkAxis,
  IAutoMovieResult,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanConstructionViewLength } from "../../construction/construction-view/humanConstructionViewLength";
import { humanResultFailure } from "../../result/humanResultFailure";

/**
 * Add actual source values and parameter jets without recentering their
 * first values. At a closure, an unspecified back jet is minus the radial
 * jet so the axis has zero parameter jets. Back values and explicit jets
 * must already be authored for the radius-selected parameter. This factory
 * replaces any input back.parameter; it does not reparameterize another
 * existing scalar curve or transfer jets from a different parameter.
 *
 * @param back World-X knots, calibration mm, spanning the same endpoints, with jets in the selected radial parameter's normalized span. The current production caller supplies no parameter or authored back jets.
 * @param radius Actual positive AP outline, including bounds and pole jets.
 * @param ends Actual radial closing endpoints, calibration mm.
 * @returns Shared metre axis and back declaration, or the source failure.
 */
export function humanTrunkAxisCreate(
  back: IAutoMovieViewPart.IOutline,
  radius: IAutoMovieViewPart.IOutline,
  ends: IAutoMovieViewOutline.IEnds,
): IAutoMovieResult<IAutoMovieHumanTrunkAxis.IResult, IAutoMovieGeometryError, null> {
  const radialResult: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create(radius, ends);
  if (!radialResult.success) return radialResult;
  const radial: IAutoMovieViewOutline.IOutline = radialResult.value;
  if (
    back.knots[0]?.station !== radial.domain[0] ||
    back.knots.at(-1)?.station !== radial.domain[1]
  )
    return humanResultFailure(
      "Trunk back and radius need the same declared station span",
      "$input.radius",
      radial.domain,
      "the same station span as the back",
      "construction",
    );
  const span: number =
    AutoMovieGeometryViewParameter.at(radial.parameter, radial.domain[1]) -
    AutoMovieGeometryViewParameter.at(radial.parameter, radial.domain[0]);
  if (Math.abs(span) === Infinity || span <= 0)
    return humanResultFailure(
      "Trunk source parameter has no positive span",
      "$input.radius",
      span,
      "a positive source parameter span",
      "construction",
    );
  const world: IAutoMovieViewPart.IOutline = {
    ...back,
    parameter: radial.parameter,
    knots: back.knots.map(
      (knot: IAutoMovieViewPart.IKnot): IAutoMovieViewPart.IKnot => ({
        ...knot,
      }),
    ),
  };
  for (const end of ["bottom", "top"] as const) {
    const station: number | undefined = ends[end];
    if (station === undefined) continue;
    const knot: IAutoMovieViewPart.IKnot | undefined = world.knots.find(
      (k: IAutoMovieViewPart.IKnot): boolean => k.station === station,
    );
    const reading = AutoMovieGeometryViewOutlineRead.at(radial, station);
    if (!reading.success) return reading;
    if (knot === undefined) return humanResultFailure(
      "Trunk back misses its radial closing station",
      "$input.back",
      back,
      "a back outline reaching the radial closing station",
      "construction",
    );
    if (knot.jet === undefined)
      knot.jet = {
        first: -reading.value.parameterJet[0] * span,
        second: -reading.value.parameterJet[1] * span * span,
      };
  }
  const preparedResult: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create(world);
  if (!preparedResult.success) return preparedResult;
  const prepared: IAutoMovieViewOutline.IOutline = preparedResult.value;
  const stations: number[] = [
    ...new Set(
      [...world.knots, ...radial.knots].map(
        (k: IAutoMovieViewPart.IKnot): number => k.station,
      ),
    ),
  ].sort((a: number, b: number): number => a - b);
  const centre: IAutoMovieViewPart.IOutline = {
    parameter: radial.parameter,
    knots: [],
  };
  for (const station of stations) {
    const aResult = AutoMovieGeometryViewOutlineRead.at(prepared, station);
    const bResult = AutoMovieGeometryViewOutlineRead.at(radial, station);
    if (!aResult.success) return aResult;
    if (!bResult.success) return bResult;
    const a = aResult.value;
    const b = bResult.value;
    const site: string =
      world.knots.find(
        (k: IAutoMovieViewPart.IKnot): boolean => k.station === station,
      )?.site ??
      radial.knots.find(
        (k: IAutoMovieViewPart.IKnot): boolean => k.station === station,
      )!.site;
    centre.knots.push({
      site,
      station,
      value: a.value + b.value,
      jet: {
        first: (a.parameterJet[0] + b.parameterJet[0]) * span,
        second: (a.parameterJet[1] + b.parameterJet[1]) * span * span,
      },
    });
  }
  const identity: IAutoMovieViewPart.IOutline = {
    knots: radial.domain.map(
      (station: number): IAutoMovieViewPart.IKnot => ({
        site: "height",
        station,
        value: station,
      }),
    ),
  };
  const zero: IAutoMovieViewPart.IOutline = {
    knots: radial.domain.map(
      (station: number): IAutoMovieViewPart.IKnot => ({
        site: "median",
        station,
        value: 0,
      }),
    ),
  };
  return {
    success: true,
    value: {
      back: world,
      axis: {
        type: "parallel",
        origin: {
          x: humanConstructionViewLength(centre),
          y: humanConstructionViewLength(identity),
          z: humanConstructionViewLength(zero),
        },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 0, z: 1 },
      },
    },
  };
}
