import type {
  IAutoMovieEnvironmentRide,
  IAutoMovieEnvironmentStation,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../../motion/trajectory/AutoMovieCoreMotionPath";
import { separateBoxes } from "../../mesh-separation/separateBoxes";
import { orientBox } from "../../mesh-separation/orientBox";
import type { IPlacedPath } from "../../motion-path/IPlacedPath";
import { readPlacedPath } from "../../motion-path/readPlacedPath";
import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentDraft } from "../IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { IEnvironmentStep } from "../IEnvironmentStep";
import { admitEnvironmentFinish } from "../admitEnvironmentFinish";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { describeEnvironmentId } from "../describeEnvironmentId";
import { keyEnvironmentResult } from "../keyEnvironmentResult";
import type { IRideCar } from "./IRideCar";
import type { IRidePlatform } from "./IRidePlatform";
import { admitRidePath } from "./admitRidePath";
import { buildRidePlatform } from "./buildRidePlatform";
import { clearRidePlatforms } from "./clearRidePlatforms";
import { drawRideRails } from "./drawRideRails";
import { nameRideStop } from "./nameRideStop";
import { planRidePlatform } from "./planRidePlatform";
import { publishRide } from "./publishRide";
import { readRideCar } from "./readRideCar";
import { sameRidePlatform } from "./sameRidePlatform";

/**
 * Draft a track with its cars at rest and the platforms where people board.
 *
 * The rails, the cars and the motions that carry them all read one path.
 */
export function draftEnvironmentRide(
  content: IAutoMovieEnvironmentRide,
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  const stations: readonly IAutoMovieEnvironmentStation[] =
    content.stations ?? [];
  admitNames(content, stations, report);
  admitRail(content, report);
  const placed: IPlacedPath | null = admitRidePath(content.path, report);
  const path: AutoMovieCoreMotionPath.IPointed | null =
    placed === null ? null : readPlacedPath(placed);
  const read: (IRideCar | null)[] = content.cars.map((car): IRideCar | null =>
    readRideCar(car, path, { model: context.model, report }),
  );
  const cars: IRideCar[] = read.filter((car): car is IRideCar => car !== null);
  partCars(cars, report);
  const platforms: IRidePlatform[] = stations.flatMap(
    (station): IRidePlatform[] => {
      const platform: IRidePlatform | null = admitStation(station);
      return platform === null ? [] : [platform];
    },
  );
  if (refused || placed === null || read.includes(null)) return null;
  const built: IRidePlatform[] = platforms.filter(
    (platform, i): boolean =>
      !platforms
        .slice(0, i)
        .some((other): boolean => sameRidePlatform(platform, other)),
  );
  clearRidePlatforms(placed, content.rail, cars, built, report);
  if (refused) return null;

  const rails: IAutoMovieModel = drawRideRails(content);
  const solids: IAutoMovieModel[] = built.map(buildRidePlatform);
  const anchors: Map<string, IAutoMovieTransform> = new Map();
  for (const { source, model, rest } of cars) {
    anchors.set(source.id, rest);
    for (const { id, frame } of model.affordances ?? [])
      anchors.set(`${source.id}/${id}`, compose(rest, frame));
  }
  for (const { station, threshold } of platforms)
    anchors.set(nameRideStop(station.id), threshold);
  return {
    anchors,
    expand: ({ entry, name, report }: IEnvironmentScope): IEnvironmentStep[] => {
      const origin: string = keyEnvironmentResult("anchor", entry);
      return [
        {
          id: keyEnvironmentResult("form", entry),
          needs: [{ id: origin, path: "path" }],
          run: (results): IEnvironmentForm | undefined =>
            publishRide(
              name,
              content,
              { rails, cars, platforms: built, solids },
              results<IAutoMovieTransform>(origin),
              report,
            ) ?? undefined,
        },
      ];
    },
  };

  function admitStation(
    station: IAutoMovieEnvironmentStation,
  ): IRidePlatform | null {
    const axis: string = `stations.${station.id}`;
    const sized: boolean[] = (["length", "width", "thickness"] as const).map(
      (name): boolean =>
        admitEnvironmentNumber(
          `${axis}.${name}`,
          station[name],
          { minimum: 0, maximum: null, unit: "m", open: "minimum" },
          report,
        ),
    );
    sized.push(
      admitEnvironmentNumber(
        `${axis}.gap`,
        station.gap ?? 0,
        { minimum: 0, maximum: null, unit: "m" },
        report,
      ),
      path !== null &&
        admitEnvironmentNumber(
          `${axis}.at`,
          station.at,
          { minimum: 0, maximum: path.length, unit: "m" },
          report,
        ),
      admitEnvironmentFinish(station.finish, `${axis}.finish`, report),
    );
    const stated = content.cars.find(({ id }): boolean => id === station.car);
    if (stated?.boarding === undefined)
      report({
        kind: "parameter",
        axis: `${axis}.car`,
        value: station.car,
        reason:
          stated === undefined
            ? `the ride has no car "${station.car}"`
            : `the car "${station.car}" states no boarding site`,
        fix: "name a car that riders board",
        feasible: {
          kind: "alternatives",
          values: content.cars
            .filter(({ boarding }): boolean => boarding !== undefined)
            .map(({ id }): string => id),
        },
      });
    const car: IRideCar | undefined = cars.find(
      ({ source }): boolean => source.id === station.car,
    );
    if (
      sized.includes(false) ||
      path === null ||
      car === undefined ||
      car.boarding === null
    )
      return null;
    const { point, rotation } = path.at(station.at);
    return planRidePlatform(
      station,
      axis,
      of(point, rotation),
      car.boarding,
      report,
    );
  }
}

function admitNames(
  { cars }: IAutoMovieEnvironmentRide,
  stations: readonly IAutoMovieEnvironmentStation[],
  report: (finding: IEnvironmentFinding) => void,
): void {
  if (cars.length === 0)
    report({
      kind: "parameter",
      axis: "cars",
      value: cars,
      reason: "a ride has at least one car",
      fix: "state a car",
    });
  for (const [list, members, taken] of [
    ["cars", cars, ["track", "stops"]],
    ["stations", stations, []],
  ] as const) {
    const names: Set<string> = new Set(taken);
    for (const { id } of members) {
      const bad: string | null = names.has(id)
        ? `the ride already has a part "${id}"`
        : describeEnvironmentId(id);
      names.add(id);
      if (bad !== null)
        report({
          kind: "parameter",
          axis: `${list}.${id}`,
          value: id,
          reason: bad,
          fix: "give it a name of its own without a slash",
        });
    }
  }
}

function admitRail(
  { rail }: IAutoMovieEnvironmentRide,
  report: (finding: IEnvironmentFinding) => void,
): void {
  const sized: boolean[] = (["width", "height"] as const).map(
    (name): boolean =>
      admitEnvironmentNumber(
        `rail.${name}`,
        rail[name],
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        report,
      ),
  );
  admitEnvironmentNumber(
    "rail.gauge",
    rail.gauge,
    {
      minimum: sized[0] ? Math.max(0, rail.width) : 0,
      maximum: null,
      unit: "m",
      open: "minimum",
    },
    report,
  );
  admitEnvironmentNumber(
    "rail.segments",
    rail.segments,
    { minimum: 1, maximum: null, unit: "lengths", whole: true },
    report,
  );
  admitEnvironmentFinish(rail.finish, "rail.finish", report);
}

/** Keep the cars apart at rest. */
function partCars(
  cars: readonly IRideCar[],
  report: (finding: IEnvironmentFinding) => void,
): void {
  const boxes = cars.map(({ bounds, rest }) =>
    orientBox(bounds, rest.translation, rest.rotation),
  );
  for (const [i, { source }] of cars.entries())
    for (const [k, other] of cars.slice(0, i).entries()) {
      const { gap } = separateBoxes(boxes[i]!, boxes[k]!);
      if (gap < -ENVIRONMENT_TOUCH)
        report({
          kind: "parameter",
          axis: `cars.${source.id}.rest`,
          value: source.rest,
          reason: `its box overlaps the box of the car "${other.source.id}" by ${-gap} m at rest`,
          fix: "rest them farther apart along the path",
        });
    }
}
