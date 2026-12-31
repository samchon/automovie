import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanPair,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import { buildHumanMouthPieces } from "../head/mouth-construction/buildHumanMouthPieces";
import type { IHumanSurface } from "../profile-loft/IHumanSurface";
import type { IHumanEyeGlobe } from "../skin-appearance/IHumanEyeGlobe";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { HUMAN_SURFACE_PARTS } from "./HUMAN_SURFACE_PARTS";
import type { IHumanEyePiece } from "./IHumanEyePiece";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { humanMalleolarLine } from "./humanMalleolarLine";
import { humanSurfaceOwners } from "./humanSurfaceOwners";
import { registerHumanEye } from "./registerHumanEye";
import type { registerHumanSkinFace } from "./registerHumanSkinFace";
import { registerHumanSkinFrames } from "./registerHumanSkinFrames";
import { settleHumanOpeningRows } from "./settleHumanOpeningRows";

/**
 * Turn a finished skin into the construction that the rig binds.
 *
 * Only the owners of the vertices at the eye and mouth openings can change. The
 * surface keeps every position and triangle.
 */
export function registerHumanSurface(input: {
  /** A shell alone needs the oral lining and clearance findings, but no loose dental meshes. */
  readonly purpose?: "surface" | "binding";
  readonly surface: Omit<IHumanSurface, "normals">;
  /** Arches prepared before binding when the crowns affect the lip opening. */
  readonly preparedMouth?: {
    readonly pieces: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]>;
    readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  };
  /** Landmarks and mouth of the person whom the surface shows. */
  readonly face: ReturnType<typeof registerHumanSkinFace>;
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  /** Stations of the same skeleton in the posture of the surface. */
  readonly bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  readonly sex: "female" | "male";
  /** Eyeballs of the person. Without them the mean of adults holds. */
  readonly eyeGlobe?: IAutoMovieHumanPair<IHumanEyeGlobe.IDimensions>;
  /** Measured feet. Without them the survey's proportions for the sex hold. */
  readonly feet?: IAutoMovieHumanExtremityDimensions["feet"];
  readonly options: Pick<IPrepareHumanSkinOptions, "revision" | "contact" | "accuracy" | "jaw" | "eyeTurn" | "jointRanges" | "boneEnds" | "holds" | "gains" | "pieces" | "chains" | "materials" | "branches">;
}): IRegisteredHumanConstruction.IPacked {
  const { surface, face, skeleton, bind, sex, eyeGlobe, feet, options } = input;
  const accuracy: number = options.accuracy ?? HUMAN_SKIN_ACCURACY;
  const { positions, indices } = surface;
  const owners: string[] = humanSurfaceOwners(surface.parts);
  const notes: IAutoMovieConstructionDiagnostic[] = [...surface.notes];
  const openingRows: number[] = [];
  const { coordinates, incident } = settleHumanOpeningRows(
    { positions, indices, owners, coordinates: new Float64Array(positions.length), drawing: surface },
    [
      ...POCKETS.map(({ pocket }) => [pocket]),
      [...HUMAN_MOUTH_LINING_OWNERS],
    ],
    notes,
    openingRows,
  );
  const surfacePartners: Int32Array | undefined = surface.partners;
  const mesh: IRegisteredHumanConstruction.IPacked["mesh"] = {
    positions,
    indices,
    owners,
    coordinates,
    ...(surfacePartners !== undefined && { partners: surfacePartners }),
    ...(surface.boundaries && { boundaries: surface.boundaries }),
    ...(surface.openBoundaries && { openBoundaries: surface.openBoundaries }),
    ...(surface.net && { net: surface.net }),
  };

  const { frames, leftFrames } = registerHumanSkinFrames(bind, {
    left: humanMalleolarLine(feet?.left, sex),
    right: humanMalleolarLine(feet?.right, sex),
  });
  const pockets = POCKETS.map(({ pocket }) => ({
    owner: owners.indexOf(pocket),
    points: new Array<AutoMovieVector3Tuple>(),
    faces: new Array<number>(),
    rows: new Map<number, number>(),
  }));
  const byOwner = owners.map((_, i) =>
    pockets.find(({ owner }) => owner === i),
  );
  for (const v of openingRows) {
    const i = 3 * v;
    const patch = byOwner[mesh.coordinates[i]!];
    if (!patch) continue;
    patch.rows.set(v, patch.points.length);
    patch.points.push([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
  }
  for (let t = 0; t < incident.length; t += 3) {
    const a = incident[t]!;
    const patch = byOwner[mesh.coordinates[3 * a]!];
    if (!patch) continue;
    const b = patch.rows.get(incident[t + 1]!);
    const c = patch.rows.get(incident[t + 2]!);
    if (b !== undefined && c !== undefined)
      patch.faces.push(patch.rows.get(a)!, b, c);
  }
  const left = eyeGlobe?.left;
  const right = eyeGlobe?.right;
  const placeLeft = registerHumanEye(accuracy, left);
  const placeRight = left === right || (
    left && right && left.radial === right.radial && left.axialLength === right.axialLength &&
    left.limbusRadius === right.limbusRadius && left.cornealRadius === right.cornealRadius
  ) ? placeLeft : registerHumanEye(accuracy, right);
  const eyePieces: readonly IHumanEyePiece[] = POCKETS.map(
    ({ name, side }, index): IHumanEyePiece => {
      const [x, y, z] = (side === "left" ? leftFrames : frames).get("eye")!.origin;
      const { points, faces } = pockets[index]!;
      const place = side === "left" ? placeLeft : placeRight;
      return {
        name,
        joint: `${side}Eye`,
        iris: { side, ...(eyeGlobe && { globe: eyeGlobe[side] }) },
        ...place([x / 1000, y / 1000, z / 1000], points, notes, faces),
      };
    },
  );

  // Preserve the order of findings whether the arches were built here
  // or before binding to clear a passage through the lips.
  if (input.preparedMouth) notes.push(...input.preparedMouth.notes);
  return {
    skeleton,
    bind,
    mesh,
    frames,
    leftFrames,
    options: {
      ...options,
      ...face,
      eyePieces,
      diagnostics: notes,
      ...(input.purpose !== "surface" && {
        mouthPieces: input.preparedMouth?.pieces ?? buildHumanMouthPieces(face.mouth, accuracy),
      }),
    },
  };
}

/** The globe that each eye pocket holds, left and right. */
const POCKETS: readonly { readonly pocket: string; readonly name: string; readonly side: "left" | "right" }[] =
  ([["eye.globe.mirror", "left"], ["eye.globe", "right"]] as const).map(
    ([name, side], i) => ({
      pocket: HUMAN_SURFACE_PARTS.globe!.owners[i]!,
      name,
      side,
    }),
  );
