import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanConstruction,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import type { IHumanEyeGlobeParams } from "./IHumanEyeGlobeParams";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { buildHumanEyeGlobes } from "./buildHumanEyeGlobes";

/** Realize the positive globe independently of the eyelid pocket cuts. */
export function realizeHumanEyeGlobe(
  placed: Pick<IHumanEyePlacement, "frames">,
  params: IHumanEyeGlobeParams,
  chord: number,
  profile?: IHumanConstructionProfile,
  grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>,
): IAutoMovieHumanConstruction.IPiece {
  // The mirrored globe shares the positive one's gaze and profile, seated
  // across the median plane: construct and realize only the positive globe
  // once and reflect the mesh rather than building or realizing the mirror
  // side. Bitwise the reflection departs from an independent mirrored
  // realization by about one ULP on roughly half the vertices because libm
  // sine and cosine do not commute exactly with axis negation, which is
  // geometrically nil while keeping the reflection strictly symmetric.
  const positive: IAutoMovieViewPart | undefined = buildHumanEyeGlobes(
    placed,
    params,
    1,
  )[0];
  if (positive === undefined)
    throw new Error("eye construction published no positive globe");
  const eyeRealization:
    | AutoMovieGeometryConstruction.IRealizationProfile
    | undefined =
    profile === undefined
      ? undefined
      : AutoMovieGeometryConstruction.createRealizationProfile();
  const eye: IAutoMovieConstructionRealization.IRealization =
    AutoMovieGeometryConstruction.realize(
      {
        name: positive.name,
        root: { type: "source", name: positive.name, source: positive.name },
      },
      {
        chord,
        ...(grid === undefined ? {} : { grid }),
        sources: new Map<string, IAutoMovieViewPart>([
          [positive.name, positive],
        ]),
        ...(eyeRealization === undefined ? {} : { profile: eyeRealization }),
      },
    );
  const piece: IAutoMovieHumanConstruction.IPiece = {
    name: positive.name,
    positions: Array.from(eye.mesh.positions),
    indices: Array.from(eye.mesh.indices),
    diagnostics: eye.diagnostics.map(
      ({
        node,
        contract,
        detail,
      }: {
        readonly node: string;
        readonly contract: string;
        readonly detail: string;
      }): string => `${node} (${contract}): ${detail}`,
    ),
  };
  if (profile !== undefined && eyeRealization !== undefined)
    profile.eyeRealization = eyeRealization;
  return piece;
}
