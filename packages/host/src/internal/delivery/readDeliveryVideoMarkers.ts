import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryVideoDetector } from "./IDeliveryVideoDetector";
import type { IDeliveryVideoFrame } from "./IDeliveryVideoFrame";
import type { IDeliveryVideoMarker } from "./IDeliveryVideoMarker";

/**
 * Resolves paired transitions to exact decoded frame starts, allowing an open
 * range at verified EOF.
 */
export function readDeliveryVideoMarkers(
  markers: IDeliveryVideoMarker[],
  frames: IDeliveryVideoFrame[],
  timeBase: IAutoMovieDeliveryContentAudit.Ratio,
  detectors: readonly IDeliveryVideoDetector[],
): IAutoMovieDeliveryContentAudit.IObservation[] | undefined {
  if (markers.length === 0) return [];
  const byTick: Map<number, IDeliveryVideoFrame> = new Map();
  const byPrintedTime: Map<string, IDeliveryVideoFrame | null> = new Map();
  for (const frame of frames) {
    byTick.set(frame.pts, frame);
    byPrintedTime.set(
      frame.ptsTime,
      byPrintedTime.has(frame.ptsTime) ? null : frame,
    );
  }
  const open: Map<IDeliveryVideoDetector, IDeliveryVideoFrame> = new Map();
  const observations: IAutoMovieDeliveryContentAudit.IObservation[] = [];
  for (const marker of markers) {
    const carrier: IDeliveryVideoFrame | undefined = byTick.get(marker.carrier);
    const start: IDeliveryVideoFrame | undefined = open.get(
      marker.detector,
    );
    if (carrier === undefined) return undefined;
    if (marker.edge === "start") {
      const origin: IDeliveryVideoFrame | null | undefined =
        marker.detector.startCarrier === "earlier"
          ? byPrintedTime.get(marker.ptsTime)
          : carrier;
      if (
        start !== undefined ||
        origin === undefined ||
        origin === null ||
        origin.index > carrier.index ||
        origin.ptsTime !== marker.ptsTime
      )
        return undefined;
      open.set(marker.detector, origin);
      continue;
    }
    if (
      start === undefined ||
      carrier.ptsTime !== marker.ptsTime ||
      start.index >= carrier.index
    )
      return undefined;
    open.delete(marker.detector);
    if (carrier.index - start.index < marker.detector.minimumFrames) continue;
    observations.push({
      detector: marker.detector.name,
      start: { ticks: start.pts, timeBase },
      end: { ticks: carrier.pts, timeBase },
    });
  }

  for (const detector of detectors) {
    const start: IDeliveryVideoFrame | undefined = open.get(detector);
    if (start !== undefined)
      observations.push({
        detector: detector.name,
        start: { ticks: start.pts, timeBase },
        end: null,
      });
  }
  return observations;
}
