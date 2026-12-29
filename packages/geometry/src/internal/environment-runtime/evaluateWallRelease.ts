import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentWall,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IReleasedWallPiece } from "./IReleasedWallPiece";
import { environmentFrame } from "./environmentFrame";
import { environmentShape } from "./environmentShape";
import { faceRectangle } from "./faceRectangle";

const EPS: number = 1e-9;

interface IRect2D {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/**
 * Evaluate releasable wall pieces against existing wall openings and answer
 * timed pre-release vs post-release state for one wall without compiling any
 * sibling wall (#8818).
 *
 * - Rejects any release that extends outside the wall, crosses an opening, or
 *   overlaps an earlier accepted release, naming both ids.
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

  const preparedOpenings = props.openings.map((opening) => ({
    id: opening.id,
    ring: opening.ring,
    rect: faceRectangle(opening.ring),
  }));
  const acceptedRects: { readonly id: string; readonly ring: readonly IAutoMovieVector2[]; readonly rect: IRect2D }[] = [];

  const seen = new Set<string>();
  const validReleases: {
    readonly spec: IAutoMovieEnvironmentWall.IRelease;
    readonly rect: IRect2D;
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
    if (!(area > EPS)) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "outline"],
          `Wall release "${spec.id}" must have positive face area`,
        ),
      );
      continue;
    }

    const thickness: number = spec.thickness ?? props.wallThickness;
    if (!(thickness > 0 && thickness < Infinity)) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "thickness"],
          `Wall release "${spec.id}" thickness must be finite and positive`,
        ),
      );
      continue;
    }
    if (
      spec.densityKgPerM3 !== undefined &&
      !(spec.densityKgPerM3 >= 0 && spec.densityKgPerM3 < Infinity)
    ) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "densityKgPerM3"],
          `Wall release "${spec.id}" density must be finite and non-negative`,
        ),
      );
      continue;
    }

    // Reject releases that extend outside the host wall outline.
    const outside = combinePlanarRegions(
      [{ outer: [...spec.outline] }],
      [{ outer: [...props.wallOutline] }],
      "difference",
    );
    if (!outside.success || planarRegionsArea(outside.value) > EPS) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "outline"],
          `Wall release "${spec.id}" extends outside wall "${props.wallId}" and is refused`,
        ),
      );
      continue;
    }

    const specRect: IRect2D = faceRectangle(spec.outline);

    // Reject any release that crosses an opening/door, naming BOTH ids (with 2D AABB pre-filter).
    let crossedOpening: string | null = null;
    for (const opening of preparedOpenings) {
      if (!rectsOverlap(specRect, opening.rect)) continue;
      const hit = combinePlanarRegions(
        [{ outer: [...spec.outline] }],
        [{ outer: [...opening.ring] }],
        "intersection",
      );
      if (!hit.success || planarRegionsArea(hit.value) > EPS) {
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

    // Reject any release that overlaps an already accepted release, naming BOTH ids.
    let crossedRelease: string | null = null;
    for (const prev of acceptedRects) {
      if (!rectsOverlap(specRect, prev.rect)) continue;
      const hit = combinePlanarRegions(
        [{ outer: [...spec.outline] }],
        [{ outer: [...prev.ring] }],
        "intersection",
      );
      if (!hit.success || planarRegionsArea(hit.value) > EPS) {
        crossedRelease = prev.id;
        break;
      }
    }
    if (crossedRelease !== null) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id],
          `Wall release "${spec.id}" overlaps release "${crossedRelease}" and is refused`,
        ),
      );
      continue;
    }

    const volume: number = area * thickness;
    totalPieceVolume += volume;
    validReleases.push({ spec, rect: specRect, area, thickness, volume });
    acceptedRings.push({ id: spec.id, ring: spec.outline });
    acceptedRects.push({ id: spec.id, ring: spec.outline, rect: specRect });
  }

  const remainingWallVolume: number = Math.max(0, uncutVolume - totalPieceVolume);

  // Transform piece centers, world bounds, and portal frames with `wallFrame`, and prebuild
  // static rest collision shapes once using exact local half-extents (zero rebuilds in `atInstant`).
  const toWorld = preparePoint(props.wallFrame);
  const axisX: IAutoMovieVector3 = rotateVector(props.wallFrame.rotation, { x: 1, y: 0, z: 0 });
  const axisY: IAutoMovieVector3 = rotateVector(props.wallFrame.rotation, { x: 0, y: 1, z: 0 });
  const axisZ: IAutoMovieVector3 = rotateVector(props.wallFrame.rotation, { x: 0, y: 0, z: 1 });
  const staticShapes: IAutoMovieEnvironmentCollisionShape[] = [];

  for (const item of validReleases) {
    const { rect } = item;
    const cx: number = (rect.left + rect.right) * 0.5;
    const cy: number = (rect.bottom + rect.top) * 0.5;
    const piecePos: IAutoMovieVector3 = toWorld({ x: cx, y: cy, z: 0 });
    const pieceFrame: IAutoMovieRigidTransform = {
      position: piecePos,
      rotation: props.wallFrame.rotation,
    };
    const halfW: number = (rect.right - rect.left) * 0.5;
    const halfH: number = (rect.top - rect.bottom) * 0.5;
    const halfT: number = item.thickness * 0.5;
    const extX: number = Math.abs(axisX.x) * halfW + Math.abs(axisY.x) * halfH + Math.abs(axisZ.x) * halfT;
    const extY: number = Math.abs(axisX.y) * halfW + Math.abs(axisY.y) * halfH + Math.abs(axisZ.y) * halfT;
    const extZ: number = Math.abs(axisX.z) * halfW + Math.abs(axisY.z) * halfH + Math.abs(axisZ.z) * halfT;
    const pieceId: string = `${props.wallId}/releases/${item.spec.id}`;
    pieces.push({
      id: pieceId,
      wallId: props.wallId,
      releaseId: item.spec.id,
      frame: pieceFrame,
      bounds: {
        min: {
          x: piecePos.x - extX,
          y: piecePos.y - extY,
          z: piecePos.z - extZ,
        },
        max: {
          x: piecePos.x + extX,
          y: piecePos.y + extY,
          z: piecePos.z + extZ,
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
        frame: pieceFrame,
        width: rect.right - rect.left,
        height: rect.top - rect.bottom,
      },
    });
    staticShapes.push(
      environmentShape(
        pieceId,
        item.spec.id,
        0,
        pieceFrame,
        {
          id: item.spec.id,
          material: "",
          kind: "box",
          halfExtents: { x: halfW, y: halfH, z: halfT },
          transform: environmentFrame(),
        },
        true,
        null,
      ),
    );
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
    let releasedArea: number = 0;

    for (let i: number = 0; i < pieces.length; ++i) {
      const piece = pieces[i]!;
      const rep = replacements.get(piece.id) ?? replacements.get(piece.releaseId);
      const isReleased: boolean = rep !== undefined && second >= rep.from;
      if (isReleased) {
        releasedPieceIds.push(piece.id);
        openPortals.push(piece.portal);
        obstacles.push(rep!.bodyShape);
        releasedArea += piece.areaSquareMeters;
      } else {
        activePieceIds.push(piece.id);
        obstacles.push(staticShapes[i]!);
      }
      if (piece.massKg !== null) totalMassKg += piece.massKg;
    }

    const anyReleased: boolean = releasedPieceIds.length > 0;
    return {
      drawnFaceAreaSquareMeters: anyReleased ? Math.max(0, uncutArea - releasedArea) : uncutArea,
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

function rectsOverlap(a: IRect2D, b: IRect2D): boolean {
  return (
    a.left <= b.right + EPS &&
    a.right >= b.left - EPS &&
    a.bottom <= b.top + EPS &&
    a.top >= b.bottom - EPS
  );
}

function planarRegionsArea(
  regions: readonly {
    readonly outer: readonly IAutoMovieVector2[];
    readonly holes?: readonly (readonly IAutoMovieVector2[])[];
  }[] | null,
): number {
  if (!regions) return 0;
  let total: number = 0;
  for (const r of regions) {
    let area: number = Math.abs(measurePlanarArea(r.outer));
    if (r.holes) {
      for (const h of r.holes) area -= Math.abs(measurePlanarArea(h));
    }
    if (area > 0) total += area;
  }
  return total;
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
