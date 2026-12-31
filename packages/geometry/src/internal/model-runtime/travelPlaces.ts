import type { IAutoMovieTransform } from "@automovie/interface";

/** Order one copy's frames by driving coordinate and locate its rest frame. */
export function travelPlaces(
  stations: readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[],
  step: number | "distance",
): {
  readonly places: readonly { readonly leader: number; readonly frame: IAutoMovieTransform }[];
  readonly still: number;
} {
  const metres = step === "distance";
  const pitch: number = metres ? 1 : step;
  const places = stations.map(({ steps, frame }, i) => {
    if (metres && i > 0 && steps <= stations[i - 1]!.steps)
      throw new RangeError("Distance travel needs distinct successive frame origins");
    const leader = steps * pitch;
    // A long course can overflow the driving coordinate even with a bounded pitch.
    if (Math.abs(leader) === Infinity)
      throw new RangeError("Travel exceeds the range of the driving coordinate");
    return { leader, frame };
  });
  let still = places.findIndex(({ leader }) => leader === 0);
  if (still < 0) throw new RangeError("Travel needs a station at rest");
  if (pitch < 0) {
    places.reverse();
    still = places.length - 1 - still;
  }
  return { places, still };
}
