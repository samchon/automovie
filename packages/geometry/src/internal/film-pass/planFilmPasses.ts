import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmPassPlan,
  IAutoMovieFilmShading,
} from "@automovie/interface";

import { irradianceGrid } from "../film-shading/irradianceGrid";
import { filmGlareBlurs } from "./filmGlareBlurs";
import { filmGlareKernels } from "./filmGlareKernels";
import { planFilmMediumTarget } from "./planFilmMediumTarget";
import { planFilmOcclusionTargets } from "./planFilmOcclusionTargets";
import { planFilmProbeTargets } from "./planFilmProbeTargets";
import { planFilmResponseTargets } from "./planFilmResponseTargets";
import { planFilmSampleTargets } from "./planFilmSampleTargets";

/**
 * List the film stage's passes at a raster, each with its targets and the
 * scenes and quads it draws in one frame of `samples` beauty renders.
 *
 * The response draws the final quad, one quad into each glare level and for each
 * blur, and one per kernel into their sum; the samples one quad each and the average; occlusion one prepass and two quads
 * per sample; the probes twelve scenes per grid point in a frame that bakes;
 * and the media a march and a copy per sample.
 */
export function planFilmPasses(
  props: IAutoMovieFilmPassPlan.IProps,
): IAutoMovieFilmPassPlan {
  const { optics, width, height }: IAutoMovieFilmPassPlan.IProps = props;
  const shading: IAutoMovieFilmShading = props.shading ?? {};
  const samples: number = optics.samples ?? 1;
  const kernels: IAutoMovieFilmOptics.IGlareKernel[] = filmGlareKernels(
    optics.glare,
  );
  const response: IAutoMovieFilmPassPlan.ITarget[] = planFilmResponseTargets(
    width,
    height,
    kernels,
  );
  const passes: IAutoMovieFilmPassPlan.IPass[] = [
    {
      owner: "render-pass:film-response",
      source: "film.optics",
      targets: response,
      scenes: 0,
      quads: filmGlareBlurs(height, kernels).reduce(
        // The blurs of a kernel, and one into the sum.
        (sum: number, blurs): number => sum + blurs.length + 1,
        1 + response.filter(({ name }): boolean => name === "glareLevel").length,
      ),
    },
  ];
  if (optics.samples !== undefined)
    passes.push({
      owner: "render-pass:film-samples",
      source: "film.optics.samples",
      targets: planFilmSampleTargets(width, height),
      scenes: samples - 1,
      quads: samples + 1,
    });
  if (shading.occlusion !== undefined)
    passes.push({
      owner: "render-pass:film-occlusion",
      source: "film.shading.occlusion",
      targets: planFilmOcclusionTargets(width, height),
      scenes: samples,
      quads: 2 * samples,
    });
  if (shading.probes !== undefined) {
    const count: number = irradianceGrid(shading.probes).positions.length;
    passes.push({
      owner: "render-pass:film-probes",
      source: "film.shading.probes",
      targets: planFilmProbeTargets(count),
      scenes: PROBE_RENDERS * count,
      quads: 0,
    });
  }
  if (props.medium) {
    const medium: IAutoMovieFilmPassPlan.ITarget = planFilmMediumTarget(
      width,
      height,
    );
    passes.push({
      owner: "render-pass:film-medium",
      source: "scene.media",
      // The picture, and the haze alone.
      targets: [medium, { ...medium, name: "mediumHaze" }],
      scenes: 0,
      quads: 2 * samples,
    });
  }
  return { passes };
}

/** Scene renders per probe: six faces of radiance and six of back faces. */
const PROBE_RENDERS: number = 12;
