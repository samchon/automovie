import { AutoMovieEngineViewOutline, AutoMovieEngineViewOutlineRead, AutoMovieEngineViewParameter } from "@automovie/engine";
import type { IAutoMovieHumanTrunkAxis, IAutoMovieResult, IAutoMovieResultFailure, IAutoMovieViewOutline, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";

export function create(
  back: IAutoMovieViewPart.IOutline,
  radius: IAutoMovieViewPart.IOutline,
  ends: IAutoMovieViewOutline.IEnds,
): IAutoMovieResult<IAutoMovieHumanTrunkAxis.IResult> {
  const radialResult: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create(radius, ends);
  if (!radialResult.success) return fail(radialResult.detail);
  const radial: IAutoMovieViewOutline.IOutline = radialResult.value;
  if (
    back.knots[0]?.station !== radial.domain[0] ||
    back.knots.at(-1)?.station !== radial.domain[1]
  )
    return fail("Trunk back and radius need the same declared station span");
  const span: number =
    AutoMovieEngineViewParameter.at(radial.parameter, radial.domain[1]) -
    AutoMovieEngineViewParameter.at(radial.parameter, radial.domain[0]);
  if (Math.abs(span) === Infinity || span <= 0)
    return fail("Trunk source parameter has no positive span");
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
    const reading = AutoMovieEngineViewOutlineRead.at(radial, station);
    if (!reading.success) return reading;
    if (knot === undefined) return fail("Trunk back misses its radial closing station");
    if (knot.jet === undefined)
      knot.jet = {
        first: -reading.value.parameterJet[0] * span,
        second: -reading.value.parameterJet[1] * span * span,
      };
  }
  const preparedResult: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create(world);
  if (!preparedResult.success) return fail(preparedResult.detail);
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
    const aResult = AutoMovieEngineViewOutlineRead.at(prepared, station);
    const bResult = AutoMovieEngineViewOutlineRead.at(radial, station);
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
          x: AutoMovieHumanConstructionView.length(centre),
          y: AutoMovieHumanConstructionView.length(identity),
          z: AutoMovieHumanConstructionView.length(zero),
        },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 0, z: 1 },
      },
    },
  };
}

/*
 * A refused trunk axis with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
