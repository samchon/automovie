import { AutoMovieEngineLoftSectionNative, AutoMovieEngineViewOutline, AutoMovieEngineViewOutlineRead, AutoMovieEngineViewSection } from "@automovie/engine";
import type { IAutoMovieHumanHeadNeckCurves, IAutoMovieHumanNeckBoundary, IAutoMovieHumanTrunkConnection, IAutoMovieViewOutline, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanTrunkNeckSeat } from "../../../generation/AutoMovieHumanTrunkNeckSeat";

export function create(
  controls: IAutoMovieHumanHeadNeckCurves.IOutput,
  station: number,
): IAutoMovieHumanNeckBoundary.IOutput {
  const radius: IAutoMovieViewOutline.IOutline = prepare(controls.radius);
  const centre: IAutoMovieViewOutline.IOutline = prepare(controls.centre);
  const origin: IAutoMovieViewOutline.IReading = read(centre, station);
  const r: IAutoMovieViewOutline.IReading = read(radius, station);
  const inputs: IAutoMovieHumanTrunkConnection.IDefinition["field"]["inputs"] =
    {
      extents: controls.extents.map(
        (extent: number): [number, number, number] => [
          (extent * r.value) / controls.lateral,
          (extent * r.stationJet![0]) / controls.lateral,
          (extent * r.stationJet![1]) / controls.lateral,
        ],
      ) as IAutoMovieHumanTrunkConnection.IDefinition["field"]["inputs"]["extents"],
      shoulders: [
        [AutoMovieEngineViewSection.ELLIPSE, 0, 0],
        [AutoMovieEngineViewSection.ELLIPSE, 0, 0],
        [AutoMovieEngineViewSection.ELLIPSE, 0, 0],
        [AutoMovieEngineViewSection.ELLIPSE, 0, 0],
      ],
    };
  AutoMovieEngineLoftSectionNative.jet(inputs)(0);
  const connection: IAutoMovieHumanTrunkConnection.IDefinition = {
    boundary: {
      y: station,
      frame: {
        origin: [origin.value, station, 0],
        u: [1, 0, 0],
        v: [0, 0, 1],
      },
      frameSlopes: {
        origin: [origin.stationJet![0], 1, 0],
        u: [0, 0, 0],
        v: [0, 0, 0],
      },
      frameCurvatures: {
        origin: [origin.stationJet![1], 0, 0],
        u: [0, 0, 0],
        v: [0, 0, 0],
      },
    },
    field: { kind: "native", inputs },
  };
  const z0: number = r.value;
  const z1: number = read(
    radius,
    station + AutoMovieHumanTrunkNeckSeat.STEP,
  ).value;
  const z2: number = read(
    radius,
    station + 2 * AutoMovieHumanTrunkNeckSeat.STEP,
  ).value;
  return {
    connection,
    seat: {
      y: station,
      width: z0,
      middle: origin.value,
      front: [origin.value + inputs.extents[0]![0], station, 0],
      back: [origin.value - inputs.extents[2]![0], station, 0],
      side: [origin.value, station, z0],
      lateral: {
        y: station,
        z: z0,
        slope:
          (-3 * z0 + 4 * z1 - z2) / (2 * AutoMovieHumanTrunkNeckSeat.STEP),
        curvature:
          (z0 - 2 * z1 + z2) /
          (AutoMovieHumanTrunkNeckSeat.STEP *
            AutoMovieHumanTrunkNeckSeat.STEP),
      },
    },
  };
}

/*
 * Admit the actual numeric scalar in its original parameter.
 */
function prepare(
  outline: IAutoMovieViewPart.IOutline,
): IAutoMovieViewOutline.IOutline {
  const result: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create(outline);
  if (!result.success) throw new Error(result.detail);
  return result.value;
}

/*
 * Physical station derivatives of the original law, never fitted boundary jets.
 */
function read(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieViewOutline.IReading {
  const outcome = AutoMovieEngineViewOutlineRead.at(outline, station);
  if (!outcome.success) throw new Error(outcome.reason);
  const result = outcome.value;
  if (result.stationJet === null)
    throw new Error("Original neck boundary has no qualified physical2");
  return result;
}
