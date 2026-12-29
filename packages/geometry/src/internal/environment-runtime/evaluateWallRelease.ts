import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentWall,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IReleasedWallPiece } from "./IReleasedWallPiece";
import { environmentFrame } from "./environmentFrame";
import { environmentShape } from "./environmentShape";
import { faceRectangle } from "./faceRectangle";

const EPS: number = 1e-9;

/**
 * Evaluate releasable wall pieces against existing wall openings and answer
 * timed pre-release vs post-release state for one wall without compiling any
 * sibling wall (#8818).
 *
 * - Rejects any release that crosses an opening, naming both ids.
 * - Preserves exact volume conservation (`uncut = remaining + sum(pieces)`) and
 *   piece mass (`volume * densityKgPerM3`).
 * - Before the replacement instant: uncut wall face area (zero inner seam),
 *   static piece obstacle/mass intact, opening portal closed.
 * - At/after the replacement instant: static piece removed so the staged body
 *   carries the single obstacle & mass, and the cutout opens for routes and sights.
 */
export function evaluateWallRelease(props: {
  readonly wallId: string;
  readonly wallFrame: IAutoMovieRigidTransform;
  readonly wallOutline: readonly IAutoMovieVector2[];
  readonly wallThickness: number;
  readonly openings: readonly {
    readonly id: string;
    readonly ring: readonly IAutoMovieVector2[];
  }[];
  readonly releases: readonly IAutoMovieEnvironmentWall.IRelease[];
  readonly basePath?: readonly (string | number)[];
  readonly onWallCompiled?: (wallId: string) => void;
}): evaluateWallRelease.IResult {
  props.onWallCompiled?.(props.wallId);
  const basePath: readonly (string | number)[] = props.basePath ?? ["walls", props.wallId, "releases"];
  const faults: EnvironmentFault[] = [];
  const pieces: IReleasedWallPiece[] = [];
  const acceptedRings: { readonly id: string; readonly ring: readonly IAutoMovieVector2[] }[] = [];

  const uncutArea: number = Math.abs(measurePlanarArea(props.wallOutline));
  const uncutVolume: number = uncutArea * props.wallThickness;
  let totalPieceVolume: number = 0;

  const seen = new Set<string>();
  const validReleases: {
    readonly spec: IAutoMovieEnvironmentWall.IRelease;
    readonly area: number;
    readonly thickness: number;
    readonly volume: number;
  }[] = [];

  for (const spec of props.releases) {
    if (!spec.id || seen.has(spec.id)) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id],
          `Duplicate or empty wall release id "${spec.id}"`,
        ),
      );
      continue;
    }
    seen.add(spec.id);
    const area: number = Math.abs(measurePlanarArea(spec.outline));
    if (area <= EPS) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "outline"],
          `Wall release "${spec.id}" must have positive face area`,
        ),
      );
      continue;
    }

    // Reject any release that crosses an opening/door, naming BOTH ids!
    let crossedOpening: string | null = null;
    for (const opening of props.openings) {
      const hit = combinePlanarRegions(
        [{ outer: [...spec.outline] }],
        [{ outer: [...opening.ring] }],
        "intersection",
      );
      const hitArea: number = (hit.value ?? []).reduce(
        (sum, r) => sum + Math.abs(measurePlanarArea(r.outer)),
        0,
      );
      if (hitArea > EPS) {
        crossedOpening = opening.id;
        break;
      }
    }
    if (crossedOpening !== null) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id],
          `Wall release "${spec.id}" crosses opening "${crossedOpening}" and is refused`,
        ),
      );
      continue;
    }

    const thickness: number = spec.thickness ?? props.wallThickness;
    const volume: number = area * thickness;
    totalPieceVolume += volume;
    validReleases.push({ spec, area, thickness, volume });
    acceptedRings.push({ id: spec.id, ring: spec.outline });
  }

  const remainingWallVolume: number = Math.max(0, uncutVolume - totalPieceVolume);

  for (const item of validReleases) {
    const rect = faceRectangle(item.spec.outline);
    const cx: number = (rect.left + rect.right) * 0.5;
    const cy: number = (rect.bottom + rect.top) * 0.5;
    const pieceFrame: IAutoMovieRigidTransform = {
      position: {
        x: props.wallFrame.position.x + cx,
        y: props.wallFrame.position.y + cy,
        z: props.wallFrame.position.z,
      },
      rotation: props.wallFrame.rotation,
    };
    const halfW: number = (rect.right - rect.left) * 0.5;
    const halfH: number = (rect.top - rect.bottom) * 0.5;
    const halfT: number = item.thickness * 0.5;
    const pieceId: string = `${props.wallId}/releases/${item.spec.id}`;
    pieces.push({
      id: pieceId,
      wallId: props.wallId,
      releaseId: item.spec.id,
      frame: pieceFrame,
      bounds: {
        min: {
          x: pieceFrame.position.x - halfW,
          y: pieceFrame.position.y - halfH,
          z: pieceFrame.position.z - halfT,
        },
        max: {
          x: pieceFrame.position.x + halfW,
          y: pieceFrame.position.y + halfH,
          z: pieceFrame.position.z + halfT,
        },
      },
      outline: item.spec.outline,
      areaSquareMeters: item.area,
      uncutWallFaceAreaSquareMeters: uncutArea,
      remainingWallVolumeCubicMeters: remainingWallVolume,
      thicknessMeters: item.thickness,
      volumeCubicMeters: item.volume,
      massKg:
        item.spec.densityKgPerM3 !== undefined
          ? item.volume * item.spec.densityKgPerM3
          : null,
      portal: {
        id: `${pieceId}/opening`,
        spaceId: props.wallId,
        kind: "opening",
        frame: environmentFrame(pieceFrame.position),
        width: rect.right - rect.left,
        height: rect.top - rect.bottom,
      },
    });
  }

  const atInstant = (
    second: number,
    replacements: ReadonlyMap<string, { readonly from: number; readonly bodyShape: IAutoMovieEnvironmentCollisionShape }>,
  ): evaluateWallRelease.ITimedState => {
    const activePieceIds: string[] = [];
    const releasedPieceIds: string[] = [];
    const openPortals: IReleasedWallPiece["portal"][] = [];
    const obstacles: IAutoMovieEnvironmentCollisionShape[] = [];
    let totalMassKg: number = 0;

    for (const piece of pieces) {
      const rep = replacements.get(piece.id) ?? replacements.get(piece.releaseId);
      const isReleased: boolean = rep !== undefined && second >= rep.from;
      if (isReleased) {
        releasedPieceIds.push(piece.id);
        openPortals.push(piece.portal);
        obstacles.push(rep!.bodyShape);
      } else {
        activePieceIds.push(piece.id);
        obstacles.push(
          environmentShape(
            piece.id,
            piece.releaseId,
            0,
            piece.frame,
            {
              id: piece.releaseId,
              material: "",
              kind: "box",
              halfExtents: {
                x: (piece.bounds.max.x - piece.bounds.min.x) * 0.5,
                y: (piece.bounds.max.y - piece.bounds.min.y) * 0.5,
                z: (piece.bounds.max.z - piece.bounds.min.z) * 0.5,
              },
              transform: environmentFrame(),
            },
            true,
            null,
          ),
        );
      }
      if (piece.massKg !== null) totalMassKg += piece.massKg;
    }

    const anyReleased: boolean = releasedPieceIds.length > 0;
    return {
      drawnFaceAreaSquareMeters: anyReleased
        ? uncutArea - pieces.filter((p) => releasedPieceIds.includes(p.id)).reduce((s, p) => s + p.areaSquareMeters, 0)
        : uncutArea,
      hasInnerSeamFace: anyReleased,
      activePieceIds,
      releasedPieceIds,
      openPortals,
      pieceObstacles: obstacles,
      pieceMassKg: totalMassKg,
    };
  };

  return {
    uncutWallVolumeCubicMeters: uncutVolume,
    remainingWallVolumeCubicMeters: remainingWallVolume,
    pieces,
    acceptedRings,
    faults,
    atInstant,
  };
}

export namespace evaluateWallRelease {
  export interface ITimedState {
    /** Wall face area drawn at `second` (uncut area before release, reduced after release). */
    readonly drawnFaceAreaSquareMeters: number;
    /** False before release (no inner cutout seam face drawn), true once a piece is released. */
    readonly hasInnerSeamFace: boolean;
    readonly activePieceIds: readonly string[];
    readonly releasedPieceIds: readonly string[];
    /** Open route/sight portals at `second`. */
    readonly openPortals: readonly IReleasedWallPiece["portal"][];
    /** Exactly one obstacle per piece (static rest piece before `from`, staged body at/after `from`). */
    readonly pieceObstacles: readonly IAutoMovieEnvironmentCollisionShape[];
    /** Exactly one mass across pieces on both sides of the release instant. */
    readonly pieceMassKg: number;
  }

  export interface IResult {
    readonly uncutWallVolumeCubicMeters: number;
    readonly remainingWallVolumeCubicMeters: number;
    readonly pieces: readonly IReleasedWallPiece[];
    readonly acceptedRings: readonly { readonly id: string; readonly ring: readonly IAutoMovieVector2[] }[];
    readonly faults: readonly EnvironmentFault[];
    readonly atInstant: (
      second: number,
      replacements: ReadonlyMap<string, { readonly from: number; readonly bodyShape: IAutoMovieEnvironmentCollisionShape }>,
    ) => ITimedState;
  }
}
