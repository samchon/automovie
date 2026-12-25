import type {
  IAutoMovieConstructionJoin,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type {
  IAutoMovieConstructionPortCurve,
} from "../../geometry/construction/IAutoMovieConstructionPortCurve";
import type {
  IAutoMovieConstructionSharedLoop,
} from "../../geometry/construction/IAutoMovieConstructionSharedLoop";
import { AutoMovieGeometrySolidSharedCurve } from "../../geometry/solid/AutoMovieGeometrySolidSharedCurve";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidSharedCurve } from "../../geometry/solid/IAutoMovieSolidSharedCurve";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { createConstructionWidths } from "./createConstructionWidths";

const curveConstructionPortCurve = AutoMovieGeometryConstructionPortOperations.curveConstructionPortCurve;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;

export function createConstructionSharedLoop(
  node: IAutoMovieConstructionJoin,
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  face: number,
): IAutoMovieConstructionSharedLoop.IResult {
  const seed = node.seed;
  const loop: IAutoMovieConstructionJoin["loop"] = node.loop;
  if (loop === undefined)
    return refuse("shared loop", "the join declares no loop", "$input.loop", loop);
  const sourceShape: boolean = loop.shapeSampling === "source";
  if (
    loop.semi.stationMetres <= 0 ||
    loop.semi.phaseRadians <= 0 ||
    loop.semi.phaseRadians >= Math.PI ||
    (loop.shape !== undefined &&
      ((sourceShape
        ? loop.shape.length < 3
        : loop.shape.length !== node.count) ||
        loop.shape.some((share: number): boolean => share <= 0)))
  )
    return refuse(
      "shared loop",
      sourceShape
        ? "the loop needs a centre, positive semi-axes with the phase one under pi and, when source-shaped, at least 3 positive shares"
        : `the loop needs a centre, positive semi-axes with the phase one under pi and, when shaped, ${node.count} positive shares`,
      "$input.loop",
      loop,
    );
  if (node.count < 8 || node.count % 4 !== 0)
    return refuse("shared loop", `the count ${node.count} is not a multiple of 4 of at least 8`, "$input.count", node.count);
  const curve: IAutoMovieResult<IAutoMovieConstructionPortCurve.ICurve, IAutoMovieGeometryError, null> =
    curveConstructionPortCurve(loop, node.count, host.faces[face]!.period);
  if (!curve.success) return annotate(curve, "shared loop");

  // The contact: the loop through the host, its foot on the part from the seed's part point when the seed states one.
  const start: [number, number] | undefined =
    seed.type === "point"
      ? [seed.part.station * CONSTRUCTION_VIEWS_SCALE, seed.part.phase]
      : undefined;
  const made: IAutoMovieSolidSharedCurve.IResult =
    AutoMovieGeometrySolidSharedCurve.create({
      part,
      host: { type: "atlas", atlas: host },
      face,
      loop: curve.value.at,
      count: node.count,
      tolerance: node.tolerance * CONSTRUCTION_VIEWS_SCALE,
      grazing: node.grazing,
      keep: node.kind === "merge" ? "outside" : "inside",
      ...(start === undefined ? {} : { start }),
    });
  if (made.shared === null) {
    if (made.errors !== undefined)
      return annotate(
        { success: false, value: null, errors: made.errors },
        made.diagnostics[0]?.contract ?? "shared loop",
      );
    return made.diagnostics.length === 0
      ? refuse("shared loop", "the contact could not be built", "$input.loop", loop)
      : {
          success: false,
          value: null,
          errors: made.diagnostics.flatMap(({ contract, detail }) =>
            refuse(contract, detail, "$input.loop", loop).errors,
          ),
        };
  }
  const shared: IAutoMovieSolidSharedCurve.IShared = made.shared;

  // The widths, read on the contact: its clock is not the part's phase, so both rails offset square to it.
  const width: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"], IAutoMovieGeometryError, null> =
    createConstructionWidths(node.partWidth, node.hostWidth, false, {
      curve: shared.curve,
      part,
      host,
      diff: node.kind === "diff",
    });
  if (!width.success) return annotate(width, "width");
  const first: IAutoMovieSolidIntersection.IPoint = shared.curve.points[0]!;
  return {
    success: true,
    value: {
      join: {
        seed: {
          phi: first.phi,
          s: first.s,
          y: first.y,
          theta: first.theta,
          face,
        },
        parameter: { kind: "arc" },
        count: node.count,
        tolerance: node.tolerance * CONSTRUCTION_VIEWS_SCALE,
        grazing: node.grazing,
        curve: shared.curve,
        toward: shared.toward,
        width: width.value,
      },
      shared,
    },
  };

  function refuse(
    contract: string,
    reason: string,
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstructionSharedLoop.IError> {
    return annotate(
      refuseGeometry("construction", reason, { path, value }),
      contract,
    );
  }

  function annotate(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>,
    contract: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstructionSharedLoop.IError> {
    const tag = (
      error: IAutoMovieGeometryError,
    ): IAutoMovieConstructionSharedLoop.IError => ({
      ...error,
      contract,
    });
    return {
      success: false,
      value: null,
      errors: failure.errors.map(tag),
      ...(failure.warnings === undefined ? {} : { warnings: failure.warnings.map(tag) }),
    };
  }
}
