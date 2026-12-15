import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import type { IHumanConstructionProfile } from "../../../generation/body/surface/IHumanConstructionProfile";
import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { realizeHumanEyeGlobe } from "./realizeHumanEyeGlobe";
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
  prepared?: IAutoMovieHumanF1.IPiece,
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
  const piece: IAutoMovieHumanF1.IPiece =
    prepared ?? realizeHumanEyeGlobe(placed, params, chord, profile, grid);
  const pieces: IAutoMovieHumanF1.IPiece[] = [];
  if (admitted.includes("eye.pocket")) pieces.push(piece);
  if (admitted.includes("eye.pocket.mirror"))
    pieces.push(reflectHumanMeshPiece(piece, "eye.globe.mirror"));
  if (profile !== undefined) {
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
