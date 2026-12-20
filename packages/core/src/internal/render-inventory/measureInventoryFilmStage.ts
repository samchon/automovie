import { AutoMovieGeometryFilmPassOperations } from "@automovie/geometry";
import type {
  AutoMovieRenderMetric,
  IAutoMovieFilmPassPlan,
  IAutoMovieRenderSubject,
  IAutoMovieRenderTargetSettings,
} from "@automovie/interface";

import type { AutoMovieCoreRenderMeasureTypes } from "../../render/AutoMovieCoreRenderMeasureTypes";

import type { IRenderTargetAllocation } from "./IRenderTargetAllocation";
import { measureFilmPassTargets } from "./measureFilmPassTargets";

const planFilmPasses = AutoMovieGeometryFilmPassOperations.planFilmPasses;

/**
 * Price what a directly rendered film's stage adds to one frame: every pass of
 * `planFilmPasses` at the beauty pass's drawing buffer, `width × pixelRatio`
 * by `height × pixelRatio` pixels, as one `render-pass:film-*` owner.
 *
 * A scene pass is the opaque frame plus its shadow maps' depth passes, as the
 * feed passes count it, and a quad is one call of two triangles. The probe
 * bake's share of the scene is not known here, so each of its renders is
 * bounded by the whole scene. Without `settings` the raster is unknown: both
 * texture totals are null with a `not-run` gap each, and so are the draw and
 * triangle totals when the film glares, since its pass count follows from the
 * raster's height.
 */
export function measureInventoryFilmStage(
  props: AutoMovieCoreRenderMeasureTypes.IFilmStageProps,
): AutoMovieCoreRenderMeasureTypes.IFilmStageResult {
  const film: IAutoMovieRenderSubject["film"] = props.subject.film;
  if (film === undefined)
    return { targets: 0, bytes: 0, drawCalls: 0, triangles: 0 };
  const settings: IAutoMovieRenderTargetSettings | undefined = props.settings;
  const sized: boolean = settings !== undefined;
  const counted: boolean = sized || (film.optics.glare?.strength ?? 0) === 0;

  let sceneDraws: number = props.drawCalls;
  let sceneTriangles: number = props.triangles;
  for (const caster of props.casters) {
    sceneDraws += props.drawCalls * caster.depthFaces + caster.filterDraws;
    sceneTriangles += props.triangles * caster.depthFaces + caster.filterDraws;
  }
  function write(
    pass: IAutoMovieFilmPassPlan.IPass,
    metric: AutoMovieRenderMetric,
    cost: number,
    kind: "runtime" | "pass",
  ): void {
    if (cost !== 0) props.add(pass.owner, pass.source, metric, cost, kind);
  }
  const total: IRenderTargetAllocation = { targets: 0, bytes: 0 };
  let drawCalls: number = 0;
  let triangles: number = 0;

  // An unknown raster is planned at one pixel, whose sizes are never written.
  const plan: IAutoMovieFilmPassPlan = planFilmPasses({
    ...film,
    medium: (props.subject.scene.medium ?? null) !== null,
    width:
      settings === undefined
        ? 1
        : Math.round(settings.width * settings.pixelRatio),
    height:
      settings === undefined
        ? 1
        : Math.round(settings.height * settings.pixelRatio),
  });
  for (const pass of plan.passes) {
    if (sized) {
      const held: IRenderTargetAllocation = measureFilmPassTargets(
        pass.targets,
      );
      total.targets += held.targets;
      total.bytes += held.bytes;
      write(pass, "textures", held.targets, "runtime");
      write(pass, "textureBytes", held.bytes, "runtime");
    }
    if (counted) {
      const draws: number = pass.scenes * sceneDraws + pass.quads;
      const faces: number = pass.scenes * sceneTriangles + 2 * pass.quads;
      drawCalls += draws;
      triangles += faces;
      write(pass, "drawCalls", draws, "pass");
      write(pass, "triangles", faces, "pass");
    }
  }

  const unknown: AutoMovieRenderMetric[] = [
    ...(sized ? [] : (["textures", "textureBytes"] as const)),
    ...(counted ? [] : (["drawCalls", "triangles"] as const)),
  ];
  for (const metric of unknown)
    props.gaps.push({
      metric,
      status: "not-run",
      reason:
        "the film stage's targets and glare passes are sized by the beauty pass's drawing buffer, and no target settings were supplied",
      remedy:
        "pass the render target settings whose width, height and pixel ratio the beauty pass draws at",
    });
  return {
    targets: sized ? total.targets : null,
    bytes: sized ? total.bytes : null,
    drawCalls: counted ? drawCalls : null,
    triangles: counted ? triangles : null,
  };
}
