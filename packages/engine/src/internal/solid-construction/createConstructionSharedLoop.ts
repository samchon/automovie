import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionPortCurve,
  IAutoMovieConstructionSharedLoop,
  IAutoMovieResult,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
  IAutoMovieSolidSharedCurve,
  IAutoMovieSolidSurface,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineSolidSharedCurve } from "../../geometry/AutoMovieEngineSolidSharedCurve";
import { curveConstructionPortCurve } from "../construction-port/curveConstructionPortCurve";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";
import type { ICreateConstructionSharedLoopFirst } from "./ICreateConstructionSharedLoopFirst";
import { createConstructionWidths } from "./createConstructionWidths";
import { readConstructionSeed } from "./readConstructionSeed";

export function createConstructionSharedLoop(
  node: IAutoMovieConstructionJoin,
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  face: number,
):
  | IAutoMovieConstructionSharedLoop.IPrepared
  | IAutoMovieConstructionSharedLoop.IRefusal {
  const seed = readConstructionSeed(node.seed);
  const loop: IAutoMovieConstructionJoin["loop"] = node.loop;
  if (loop === undefined)
    return {
      success: false,
      contract: "shared loop",
      detail: "the join declares no loop",
    };
  if (
    loop.semi.stationMetres <= 0 ||
    loop.semi.phaseRadians <= 0 ||
    loop.semi.phaseRadians >= Math.PI ||
    (loop.shape !== undefined && loop.shape.length !== node.count)
  )
    return {
      success: false,
      contract: "shared loop",
      detail: `the loop needs a centre, positive semi-axes with the phase one under pi and, when shaped, ${node.count} shares`,
    };
  if (node.count < 8 || node.count % 4 !== 0)
    return {
      success: false,
      contract: "shared loop",
      detail: `the count ${node.count} is not a multiple of 4 of at least 8`,
    };
  const curve: IAutoMovieResult<IAutoMovieConstructionPortCurve.ICurve, IAutoMovieGeometryError> =
    curveConstructionPortCurve(loop, node.count, host.faces[face]!.period);
  if (!curve.success)
    return { success: false, contract: "shared loop", detail: readGeometryFailureReason(curve) };

  // The contact: the loop through the host, its foot on the part from the seed's part point when the seed states one.
  const start: [number, number] | undefined =
    seed.type === "point"
      ? [seed.part.station * CONSTRUCTION_VIEWS_SCALE, seed.part.phase]
      : undefined;
  const made: IAutoMovieSolidSharedCurve.IResult =
    AutoMovieEngineSolidSharedCurve.create({
      part,
      host,
      face,
      loop: curve.value.at,
      count: node.count,
      tolerance: node.tolerance * CONSTRUCTION_VIEWS_SCALE,
      grazing: node.grazing,
      keep: node.kind === "merge" ? "outside" : "inside",
      ...(start === undefined ? {} : { start }),
    });
  if (made.shared === null) {
    const first: ICreateConstructionSharedLoopFirst | undefined = made.diagnostics[0];
    return {
      success: false,
      contract: first?.contract ?? "shared loop",
      detail: first?.detail ?? "the contact could not be built",
    };
  }
  const shared: IAutoMovieSolidSharedCurve.IShared = made.shared;

  // The widths, read on the contact: its clock is not the part's phase, so both rails offset square to it.
  const width: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"], IAutoMovieGeometryError> =
    createConstructionWidths(node.partWidth, node.hostWidth, false, {
      curve: shared.curve,
      part,
      host,
      diff: node.kind === "diff",
    });
  if (!width.success)
    return { success: false, contract: "width", detail: readGeometryFailureReason(width) };
  const first: IAutoMovieSolidIntersection.IPoint = shared.curve.points[0]!;
  return {
    success: true,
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
  };
}
