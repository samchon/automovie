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
} from "@automovie/interface";

import { AutoMovieEngineConstructionPortCurve } from "./AutoMovieEngineConstructionPortCurve";
import { AutoMovieEngineConstructionViews } from "./AutoMovieEngineConstructionViews";
import { AutoMovieEngineConstructionWidths } from "./AutoMovieEngineConstructionWidths";
import { AutoMovieEngineSolidSharedCurve } from "./AutoMovieEngineSolidSharedCurve";
import { readConstructionSeed } from "../internal/solid-construction/readConstructionSeed";

/**
 * A mixed join's record as the kernel's join input: the declared loop of
 * `IAutoMovieConstructionJoin.loop` turned into the shared contact, its width
 * laws and its sides, in millimetres.
 *
 * The loop is read through the port curve's one owner
 * (`AutoMovieEngineConstructionPortCurve.curve`): the ellipse on the host
 * face's chart with its per-column shares joined by the periodic cubic, with
 * two exact clock derivatives. `AutoMovieEngineSolidSharedCurve` maps it
 * through the host and drops its foot on the part;
 * `AutoMovieEngineConstructionWidths` reads each width at the curve's points,
 * the fold's turn among them; the result is what
 * `AutoMovieEngineSolidBody.merge` takes as a join whose curve is supplied, so
 * the rails, the blend, the trims and the faces are the traced join's own.
 */
export namespace AutoMovieEngineConstructionSharedLoop {
  /**
   * Prepare a mixed join's kernel input.
   *
   * @param node The join, with its `loop`.
   * @param part The part's face.
   * @param host The host's atlas.
   * @param face The atlas face the loop lies on, `seed.hostFace`'s.
   * @returns The input, or the refusal.
   */
  export function create(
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
    const curve: IAutoMovieResult<IAutoMovieConstructionPortCurve.ICurve> =
      AutoMovieEngineConstructionPortCurve.curve(
        loop,
        node.count,
        host.faces[face]!.period,
      );
    if (!curve.success)
      return { success: false, contract: "shared loop", detail: curve.reason };

    // The contact: the loop through the host, its foot on the part from the seed's part point when the seed states one.
    const start: [number, number] | undefined =
      seed.type === "point"
        ? [
            seed.part.station * AutoMovieEngineConstructionViews.SCALE,
            seed.part.phase,
          ]
        : undefined;
    const made: IAutoMovieSolidSharedCurve.IResult =
      AutoMovieEngineSolidSharedCurve.create({
        part,
        host,
        face,
        loop: curve.value.at,
        count: node.count,
        tolerance: node.tolerance * AutoMovieEngineConstructionViews.SCALE,
        grazing: node.grazing,
        keep: node.kind === "merge" ? "outside" : "inside",
        ...(start === undefined ? {} : { start }),
      });
    if (made.shared === null) {
      const first: ICreateFirst | undefined = made.diagnostics[0];
      return {
        success: false,
        contract: first?.contract ?? "shared loop",
        detail: first?.detail ?? "the contact could not be built",
      };
    }
    const shared: IAutoMovieSolidSharedCurve.IShared = made.shared;

    // The widths, read on the contact: its clock is not the part's phase, so both rails offset square to it.
    const width: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"]> =
      AutoMovieEngineConstructionWidths.create(
        node.partWidth,
        node.hostWidth,
        false,
        { curve: shared.curve, part, host, diff: node.kind === "diff" },
      );
    if (!width.success)
      return { success: false, contract: "width", detail: width.reason };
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
        tolerance: node.tolerance * AutoMovieEngineConstructionViews.SCALE,
        grazing: node.grazing,
        curve: shared.curve,
        toward: shared.toward,
        width: width.value,
      },
      shared,
    };
  }

  interface ICreateFirst {
    contract: string;
    detail: string;
  }
}
