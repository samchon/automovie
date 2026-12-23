import type {
  IAutoMovieServiceMedium,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceSystem,
} from "@automovie/interface";

/** Whether the network declares the medium of a system as a liquid. */
export function carriesLiquid(
  system: IAutoMovieServiceSystem,
  media: IAutoMovieServiceNetwork["media"],
): boolean {
  return media.some(
    (medium: IAutoMovieServiceMedium): boolean =>
      medium.id === system.medium && medium.liquid,
  );
}
