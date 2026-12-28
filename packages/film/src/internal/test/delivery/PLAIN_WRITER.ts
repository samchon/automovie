import type { IAutoMovieFilmDeliveryCapture } from "@automovie/interface";

/** A writer that holds every value and every key as it is read, for the cases of the capture itself. */
export const PLAIN_WRITER: IAutoMovieFilmDeliveryCapture.IWriter = {
  prepareTrack: () => (value) => (value.length ? Float64Array.from(value) : null),
  packTrack: ({ channel, binding, keys, read }) => ({
    type: "packed", keys,
    channels: [{
      ...binding,
      times: keys.map((key) => key - keys[0]!),
      values: keys.map((key) => [...read(key)]),
      interpolation: keys.length === 1 ? "STEP" : channel.interpolation === "sampled" ? "LINEAR" : channel.interpolation,
    }],
  }),
};
