import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationLayoutExplicit,
  IAutoMovieVector3,
} from "@automovie/interface";

/** List places as an explicit layout that tells which slot is read, each time that one is. */
export function watchPlaces(
  places: readonly IAutoMovieVector3[],
  read: (slot: number) => void = (): void => {},
): IAutoMoviePopulationLayoutExplicit {
  return {
    kind: "explicit",
    transforms: places.map((place, slot): IAutoMovieExplicitInstanceTransform => ({
      id: `place-${slot}`,
      get translation(): IAutoMovieVector3 {
        read(slot);
        return place;
      },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    })),
  };
}
