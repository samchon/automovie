import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
} from "@automovie/interface";

import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";
import { finishHumanOrbitalTrim } from "../../head/eyelid/finishHumanOrbitalTrim";
import { humanBodyMasterGrid } from "./humanBodyMasterGrid";

/** Realize the calibrated sources and seal both orbital trims on their original host. */
export function humanBodyLawSurface(
  body: IAutoMovieHumanBodyLaw.IDefinition,
  detail: "reference" | "master" = "reference",
  plan: IAutoMovieHumanEyelid.IBodyOpenings = AutoMovieHumanHeadEyeMargin.prepareBody(
    body,
    detail,
  ),
  onMargin?: (owner: string, anterior: number, posterior: number) => void,
): IAutoMovieConstructionRealization.IMesh {
  const chord: number = detail === "master"
    ? 0.0006
    : body.lane.limits.gap * HUMAN_CONSTRUCTION_VIEW_METRES;
  const host: IAutoMovieConstructionRealization.IRealization =
    AutoMovieGeometryConstruction.realize(plan.construction, {
      chord,
      ...(detail === "master" ? { grid: humanBodyMasterGrid(body.lane.sourceParts.keys(), chord) } : {}),
      sources: body.lane.sourceParts,
      skin: true,
    });
  if (host.diagnostics.length > 0)
    throw new Error(host.diagnostics.map(({ node, detail }) => `${node}: ${detail}`).join("\n"));
  const surface = finishHumanOrbitalTrim(host, plan.openings, onMargin);
  if (detail === "master" && surface.positions.length > 3 * 100_000)
    throw new Error(`Master body exceeds 100000 vertices: ${surface.positions.length / 3}`);
  return surface;
}
