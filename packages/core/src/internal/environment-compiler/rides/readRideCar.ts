import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentRideCar,
} from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../../motion/trajectory/AutoMovieCoreMotionPath";
import { of } from "../../rigid-transforms/transform/of";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IRideCar } from "./IRideCar";

/**
 * Read a car's model, its boarding site and its place at rest.
 *
 * @param source The car.
 * @param path The ride's path, or `null` for a refused one.
 * @param context Reads the model and takes the findings.
 */
export function readRideCar(
  source: IAutoMovieEnvironmentRideCar,
  path: AutoMovieCoreMotionPath.IPointed | null,
  context: IEnvironmentDraftContext,
): IRideCar | null {
  const axis: string = `cars.${source.id}`;
  const rests: boolean =
    path !== null &&
    admitEnvironmentNumber(
      `${axis}.rest`,
      source.rest,
      { minimum: 0, maximum: path.length, unit: "m" },
      context.report,
    );
  const read: IEnvironmentModel | null = context.model(
    source.model,
    `${axis}.model`,
  );
  if (read === null) return null;
  const { model, bounds } = read;
  if (bounds === null)
    context.report({
      kind: "parameter",
      axis: `${axis}.model`,
      value: model.id,
      reason: "the model has no measured part, and the track is cleared by its box",
      fix: "give it parts or a proxy",
    });
  const boarding: IAutoMovieAffordance | null = board(source, axis, read, context);
  if (path === null || !rests || bounds === null) return null;
  if (source.boarding !== undefined && boarding === null) return null;
  const { point, rotation } = path.at(source.rest);
  return { source, model, bounds, boarding, rest: of(point, rotation) };
}

/** The car's boarding site, when it states one that lies on one side. */
function board(
  { boarding }: IAutoMovieEnvironmentRideCar,
  axis: string,
  { model }: IEnvironmentModel,
  { report }: IEnvironmentDraftContext,
): IAutoMovieAffordance | null {
  if (boarding === undefined) return null;
  const surfaces: IAutoMovieAffordance[] = (model.affordances ?? []).filter(
    ({ kind, width, depth }): boolean =>
      kind === "surface" && width !== undefined && depth !== undefined,
  );
  const site: IAutoMovieAffordance | undefined = surfaces.find(
    ({ id }): boolean => id === boarding,
  );
  if (site !== undefined && site.frame.translation.x !== 0) {
    const positive = (value: number | undefined): boolean =>
      typeof value === "number" && Number.isFinite(value) && value > 0;
    if (positive(site.width) && positive(site.depth)) return site;
    report({
      kind: "parameter",
      axis: `${axis}.boarding`,
      value: boarding,
      reason: `the surface "${boarding}" has no positive width and depth`,
      fix: "give the boarding surface a positive width and depth",
    });
    return null;
  }
  report({
    kind: "affordance",
    axis: `${axis}.boarding`,
    value: boarding,
    reason:
      site === undefined
        ? `the model has no surface "${boarding}" with a width and a depth`
        : `the surface "${boarding}" lies on the middle of the car, so it names no side`,
    fix: "name a level surface on the side where riders board",
    feasible: {
      kind: "alternatives",
      values: surfaces
        .filter(({ frame }): boolean => frame.translation.x !== 0)
        .map(({ id }): string => id),
    },
  });
  return null;
}
