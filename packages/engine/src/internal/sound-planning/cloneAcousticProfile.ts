import { IAutoMovieAcousticResponseProfile } from "@automovie/interface";

/*
 * Defensively retain the exact selected room-response source in the plan.
 */
export function cloneAcousticProfile(
  profile: IAutoMovieAcousticResponseProfile,
): IAutoMovieAcousticResponseProfile {
  return profile.kind === "derived-room-analysis"
    ? { ...profile }
    : {
        ...profile,
        roomMappings: profile.roomMappings.map(
          (mapping: {
            source: string;
            listener: string;
            response: string;
          }): { source: string; listener: string; response: string } => ({
            ...mapping,
          }),
        ),
        ...(profile.provider === undefined
          ? {}
          : { provider: { ...profile.provider } }),
      };
}
