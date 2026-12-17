import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";

/** Read a profile once per material station in this source construction. */
export function prepareHumanNativeSourceJets(
  profile: AutoMovieHumanNativeScaleProfile.ICentre,
  positive: boolean,
): (station: number) => AutoMovieHumanNativeScaleProfile.IJet {
  const jets: Map<number, AutoMovieHumanNativeScaleProfile.IJet> = new Map();
  return (station: number): AutoMovieHumanNativeScaleProfile.IJet => {
    const cached: AutoMovieHumanNativeScaleProfile.IJet | undefined = jets.get(
      station,
    );
    if (cached !== undefined) return cached;
    const { value, first, second } = profile.jet(station);
    if (!value.every(Number.isFinite) || !first.every(Number.isFinite) ||
        !second.every(Number.isFinite) || (positive &&
          !(value[0] > 0 &&
          value[1] > 0)))
      throw new Error("Invalid native " + (positive ? "scale" : "position") + " jet at " + station);
    const owned: AutoMovieHumanNativeScaleProfile.IJet = {
      value: [...value],
      first: [...first],
      second: [...second],
    };
    jets.set(station, owned);
    return owned;
  };
}
