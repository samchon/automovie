import type {
  IAutoMovieAcousticPartition,
  IAutoMovieAcousticReceiver,
  IAutoMovieAcousticRequest,
  IAutoMovieAcousticSource,
  IAutoMovieAcousticSurface,
} from "@automovie/interface";

import { analysisSettingsTargets } from "../analysis-run/analysisSettingsTargets";

/*
 * Serialize the study's physical fields and projected targets in fixed
 * list/field order, omitting run header identity. Position records are borrowed
 * into the serialization, so extra fields or custom serialization hooks on them
 * can affect text; this is not arbitrary-object canonicalization.
 *
 * Linear encoded-entry/text work creates temporary mapped records and one
 * returned string, with no cache or retained request after hashing.
 */
export function acousticSettings(request: IAutoMovieAcousticRequest): string {
  return JSON.stringify({
    volume: request.volume,
    surfaces: request.surfaces.map(
      (surface: IAutoMovieAcousticSurface): IAutoMovieAcousticSurface => ({
        id: surface.id,
        area: surface.area,
        absorption: surface.absorption,
      }),
    ),
    partitions: request.partitions.map(
      (
        partition: IAutoMovieAcousticPartition,
      ): IAutoMovieAcousticPartition => ({
        id: partition.id,
        area: partition.area,
        transmissionLoss: partition.transmissionLoss,
      }),
    ),
    sources: request.sources.map(
      (source: IAutoMovieAcousticSource): IAutoMovieAcousticSource => ({
        id: source.id,
        position: source.position,
        soundPower: source.soundPower,
        directivity: source.directivity,
      }),
    ),
    receivers: request.receivers.map(
      (receiver: IAutoMovieAcousticReceiver): IAutoMovieAcousticReceiver => ({
        id: receiver.id,
        position: receiver.position,
      }),
    ),
    targets: analysisSettingsTargets(request.targets),
  });
}
