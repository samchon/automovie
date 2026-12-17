import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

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
  const open: Partial<
    Record<
      Extract<IAutoMovieDeliveryContentAudit.Detector, "black" | "frozen">,
      IDeliveryVideoFrame
    >
  > = {};
  const observations: IAutoMovieDeliveryContentAudit.IObservation[] = [];
  for (const marker of markers) {
    const carrier: IDeliveryVideoFrame | undefined = byTick.get(marker.carrier);
    const start: IDeliveryVideoFrame | undefined = open[marker.detector];
    if (carrier === undefined) return undefined;
    if (marker.edge === "start") {
      const origin: IDeliveryVideoFrame | null | undefined =
        marker.detector === "frozen"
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
      open[marker.detector] = origin;
      continue;
    }
    if (
      start === undefined ||
      carrier.ptsTime !== marker.ptsTime ||
      start.index >= carrier.index
    )
      return undefined;
    delete open[marker.detector];
    if (marker.detector === "frozen" && carrier.index - start.index < 2)
      continue;
    observations.push({
      detector: marker.detector,
      start: { ticks: start.pts, timeBase },
      end: { ticks: carrier.pts, timeBase },
    });
  }

  for (const detector of ["black", "frozen"] as const) {
    const start: IDeliveryVideoFrame | undefined = open[detector];
    if (start !== undefined)
      observations.push({
        detector,
        start: { ticks: start.pts, timeBase },
        end: null,
      });
  }
  return observations;
}
