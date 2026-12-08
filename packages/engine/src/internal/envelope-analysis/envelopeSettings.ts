import {
  IAutoMovieEnvironmentInstant,
  type IAutoMovieEnvelopeAssembly,
  type IAutoMovieEnvelopeBridge,
  type IAutoMovieEnvelopeLayer,
  type IAutoMovieEnvelopeRequest,
} from "@automovie/interface";

import { analysisSettingsTargets } from "../analysis-run/analysisSettingsTargets";

/*
 * Serialize both runs' common instant, indoor conditions, ordered
 * assembly/layer/bridge fields and projected targets. The context id and
 * resolved instant identify the read boundary condition; nested
 * instant/position records are serialized as supplied and may carry extra
 * runtime fields.
 *
 * Linear entry and encoded-text work builds temporary projections and a
 * returned string reused by both seals; it caches nothing beyond this study.
 */
export function envelopeSettings(
  request: IAutoMovieEnvelopeRequest,
  instant: IAutoMovieEnvironmentInstant | null,
): string {
  return JSON.stringify({
    context: request.context.id,
    instant,
    indoor: {
      airTemperature: request.indoor.airTemperature,
      relativeHumidity: request.indoor.relativeHumidity,
    },
    assemblies: request.assemblies.map(
      (assembly: IAutoMovieEnvelopeAssembly): IAutoMovieEnvelopeAssembly => ({
        id: assembly.id,
        boundary: assembly.boundary,
        layers: assembly.layers.map(
          (layer: IAutoMovieEnvelopeLayer): IAutoMovieEnvelopeLayer => ({
            id: layer.id,
            thickness: layer.thickness,
            conductivity: layer.conductivity,
          }),
        ),
        interiorFilm: assembly.interiorFilm,
        exteriorFilm: assembly.exteriorFilm,
        area: assembly.area,
        position: assembly.position,
      }),
    ),
    bridges: request.bridges.map(
      (bridge: IAutoMovieEnvelopeBridge): IAutoMovieEnvelopeBridge => ({
        id: bridge.id,
        assembly: bridge.assembly,
        linearTransmittance: bridge.linearTransmittance,
        length: bridge.length,
      }),
    ),
    targets: analysisSettingsTargets(request.targets),
  });
}
