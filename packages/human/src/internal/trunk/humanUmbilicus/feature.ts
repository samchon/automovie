import type { IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";
import { AutoMovieHumanUmbilicalProfile } from "../../../generation/AutoMovieHumanUmbilicalProfile";

export function feature(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
): IAutoMovieHumanTrunkFeature {
  return {
    frame,
    height: (u: number, v: number): number =>
      AutoMovieHumanUmbilicalProfile.height(
        AutoMovieHumanTrunkFeatureProfile.rho(
          u,
          v,
          AutoMovieHumanUmbilicalProfile.RADIUS,
          AutoMovieHumanUmbilicalProfile.RADIUS,
          AutoMovieHumanUmbilicalProfile.RADIUS,
        ),
      ),
    reach: {
      u: [
        -AutoMovieHumanUmbilicalProfile.RADIUS,
        AutoMovieHumanUmbilicalProfile.RADIUS,
      ],
      v: [
        -AutoMovieHumanUmbilicalProfile.RADIUS,
        AutoMovieHumanUmbilicalProfile.RADIUS,
      ],
    },
    apex: [0, 0],
  };
}
