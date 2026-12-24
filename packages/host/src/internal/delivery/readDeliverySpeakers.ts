import type { IAutoMovieSoundLayout } from "@automovie/interface";

import { DELIVERY_CHANNEL_LAYOUTS } from "./DELIVERY_CHANNEL_LAYOUTS";
import { DELIVERY_CHANNEL_PLACES } from "./DELIVERY_CHANNEL_PLACES";

/**
 * Read the loudspeakers of the layout that FFmpeg prints for a decoded stream, in the
 * order of its interleaved channels. A layout is a name such as `5.1(side)`, or its
 * channels in their order, as `3 channels (FL+FR+LFE)`.
 *
 * @returns The loudspeakers, or null when the layout does not say where one stands.
 */
export function readDeliverySpeakers(
  layout: string,
  channels: number,
): IAutoMovieSoundLayout.ISpeaker[] | null {
  const labels: string[] | undefined = (
    DELIVERY_CHANNEL_LAYOUTS[layout] ??
    /^\d+ channels \(([^()]+)\)$/u.exec(layout)?.[1]
  )?.split("+");
  if (labels?.length !== channels) return null;
  // The large layout of 24 channels puts its front pair where others have the wide pair.
  const wide: boolean = labels.includes("BFL");
  const surround: boolean = labels.includes("FC") && !labels.includes("SL");
  const speakers: IAutoMovieSoundLayout.ISpeaker[] = [];
  for (const label of labels) {
    const place: Omit<IAutoMovieSoundLayout.ISpeaker, "label"> | undefined =
      DELIVERY_CHANNEL_PLACES[label];
    if (place === undefined) return null;
    const magnitude: number | undefined =
      surround && (label === "BL" || label === "BR")
        ? 110
        : wide && (label === "FL" || label === "FR")
          ? 60
          : wide && (label === "FLC" || label === "FRC")
            ? 30
            : undefined;
    speakers.push({
      label,
      ...place,
      ...(magnitude === undefined
        ? {}
        : { azimuthDegrees: Math.sign(place.azimuthDegrees) * magnitude }),
    });
  }
  return speakers;
}
