import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConstructionProfile } from "../../../generation/IHumanConstructionProfile";
import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { buildHumanEyeGlobes } from "./buildHumanEyeGlobes";
import { reflectHumanMeshPiece } from "./reflectHumanMeshPiece";

/**
 * Generate the detached globes for the orbital pockets that a skin
 * construction published: constructs and realizes only the positive side's
 * globe once when at least one pocket is admitted, and reflects that realized
 * mesh across `z = 0` when the mirrored pocket is admitted.
 *
 * Returns `[]` immediately without constructing or realizing any globe when
 * neither `eye.pocket` nor `eye.pocket.mirror` is present in `faces`.
 */
export function realizeHumanEyePieces(
  placed: Pick<IHumanEyePlacement, "frames">,
  params: IHumanEyeConstructionParams,
  faces: readonly { readonly name: string }[],
  bandName: (pocket: string) => string,
  chord: number = 0.001,
  profile?: IHumanConstructionProfile,
  grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>,
): IAutoMovieHumanF1.IPiece[] {
  const published: Set<string> = new Set<string>(
    faces.map(({ name }: { readonly name: string }): string => name),
  );
  const admitted: string[] = ["eye.pocket", "eye.pocket.mirror"].filter(
    (pocket: string): boolean =>
      published.has(bandName(pocket)) || published.has("cut." + pocket),
  );
  if (admitted.length === 0) return [];
  const start: number = profile === undefined ? 0 : performance.now();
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
    | AutoMovieCoreConstruction.IRealizationProfile
    | undefined =
    profile === undefined
      ? undefined
      : AutoMovieCoreConstruction.createRealizationProfile();
  const eye: IAutoMovieConstructionRealization.IRealization =
    AutoMovieCoreConstruction.realize(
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
  const piece: IAutoMovieHumanF1.IPiece = {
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
  const pieces: IAutoMovieHumanF1.IPiece[] = [];
  if (admitted.includes("eye.pocket")) pieces.push(piece);
  if (admitted.includes("eye.pocket.mirror"))
    pieces.push(reflectHumanMeshPiece(piece, "eye.globe.mirror"));
  if (profile !== undefined) {
    if (eyeRealization !== undefined) profile.eyeRealization = eyeRealization;
    for (const emitted of pieces)
      profile.pieces.push({
        owner: emitted.name,
        vertices: emitted.positions.length / 3,
        triangles: emitted.indices.length / 3,
      });
    if (admitted.includes("eye.pocket.mirror")) profile.eyeGlobesReflected += 1;
    profile.stages.push({
      stage: "eyePieces",
      milliseconds: performance.now() - start,
    });
  }
  return pieces;
}
