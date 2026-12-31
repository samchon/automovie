import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentWall,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { extrudedForms } from "../model-form/extrudedForms";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IReleasedWallPiece } from "./IReleasedWallPiece";
import { environmentFrame } from "./environmentFrame";
import { environmentShape } from "./environmentShape";
import { faceRectangle } from "./faceRectangle";
import { stationPathKey } from "./stationPathKey";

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
 *   overlaps an earlier accepted release, naming both ids, and one without an
 *   area beyond rounding. Reports every independent fault of a release.
 * - Cuts each accepted outline through the whole wall. The wall keeps
 *   `uncut - sum(areas) * wallThickness`, which equals `uncut - sum(pieces)`
 *   unless a piece states its own thickness.
 * - Measures piece mass as `area * thickness * densityKgPerM3`.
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

  const uncutArea: number = Math.abs(measurePlanarArea(props.wallOutline));
  const uncutVolume: number = uncutArea * props.wallThickness;
  let cutArea: number = 0;

  // An edge shared with the wall or another cut can part by its weld distance along its length.
  const { left, right, bottom, top } = faceRectangle(props.wallOutline);
  const reach: number = Math.max(Math.abs(left), Math.abs(right), Math.abs(bottom), Math.abs(top));
  const sliver: number = weldDistance(reach) * 2 * (right - left + top - bottom);

  const preparedOpenings = props.openings.map((opening) => ({
    id: opening.id,
    ring: opening.ring,
    rect: faceRectangle(opening.ring),
  }));

  const seen = new Set<string>();
  const validReleases: {
    readonly spec: IAutoMovieEnvironmentWall.IRelease;
    readonly rect: IRect2D;
    /** The outline is its own bounding rectangle. */
    readonly exact: boolean;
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
    const known: number = faults.length;
    const outline: IAutoMovieVector2[] = [...spec.outline];
    const flaw = planarRegionFailure({ outer: outline }, `wall release "${spec.id}"`);
    if (flaw !== null) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "outline"],
          `Wall release "${spec.id}" has no usable outline: ${flaw.errors[0]!.reason}`,
        ),
      );
    }
    const thickness: number = spec.thickness ?? props.wallThickness;
    if (thickness <= 0) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "thickness"],
          `Wall release "${spec.id}" thickness must be positive`,
        ),
      );
    }
    if (spec.densityKgPerM3 !== undefined && spec.densityKgPerM3 <= 0) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "densityKgPerM3"],
          `Wall release "${spec.id}" density must be positive`,
        ),
      );
    }
    // Without a sound outline, its relation to the wall and the other cuts has no meaning.
    if (flaw !== null) continue;
    // Such an outline would pass every comparison below, wherever it lies.
    const area: number = Math.abs(measurePlanarArea(outline));
    if (area <= sliver) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "outline"],
          `Wall release "${spec.id}" encloses no more area than the rounding of wall "${props.wallId}"`,
        ),
      );
      continue;
    }

    /** Whether the rule leaves more of the outline than rounding can, or cannot be decided. */
    const leaves = (ring: readonly IAutoMovieVector2[], rule: "difference" | "intersection"): boolean => {
      const met = combinePlanarRegions([{ outer: outline }], [{ outer: [...ring] }], rule);
      return !met.success || planarRegionsArea(met.value) > sliver;
    };

    // Reject releases that extend outside the host wall outline.
    if (leaves(props.wallOutline, "difference")) {
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id, "outline"],
          `Wall release "${spec.id}" extends outside wall "${props.wallId}" and is refused`,
        ),
      );
    }

    const { exact, ...rect } = faceRectangle(outline);

    // Reject any release that crosses an opening/door, naming BOTH ids (with 2D AABB pre-filter).
    for (const opening of preparedOpenings) {
      if (!rectsOverlap(rect, opening.rect) || !leaves(opening.ring, "intersection")) continue;
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id],
          `Wall release "${spec.id}" crosses opening "${opening.id}" and is refused`,
        ),
      );
    }

    // Reject any release that overlaps an already accepted release, naming BOTH ids.
    for (const prev of validReleases) {
      if (!rectsOverlap(rect, prev.rect) || !leaves(prev.spec.outline, "intersection")) continue;
      faults.push(
        new EnvironmentFault(
          [...basePath, spec.id],
          `Wall release "${spec.id}" overlaps release "${prev.spec.id}" and is refused`,
        ),
      );
    }
    if (faults.length > known) continue;

    cutArea += area;
    validReleases.push({ spec, rect, exact, area, thickness, volume: area * thickness });
  }

  // A piece can state its own thickness, but its cut always goes through the wall. The cuts lie
  // in the wall without a common area, so only rounding can take their sum past the uncut area.
  const remainingWallVolume: number = Math.max(0, uncutArea - cutArea) * props.wallThickness;

  // Place each piece once with `wallFrame`. Its rest shapes are built when an instant first needs them.
  const toWorld = preparePoint(props.wallFrame);
  const restShapes: (() => readonly IAutoMovieEnvironmentCollisionShape[])[] = [];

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
    const pieceId: string = `${props.wallId}/releases/${stationPathKey([item.spec.id])}`;
    const base = { id: item.spec.id, material: "", transform: environmentFrame() };
    const outer: IAutoMovieVector2[] = item.spec.outline.map(({ x, y }) => ({ x: x - cx, y: y - cy }));
    const place = (solid: IAutoMoviePhysicalShape, index: number): IAutoMovieEnvironmentCollisionShape =>
      environmentShape(pieceId, item.spec.id, index, pieceFrame, solid, true, null);
    // The hull of an outline has the bounds of the piece, but fills the notch of a concave one.
    const whole: IAutoMovieEnvironmentCollisionShape = place(
      item.exact
        ? { ...base, kind: "box", halfExtents: { x: halfW, y: halfH, z: halfT } }
        : {
            ...base,
            kind: "hull",
            points: [-halfT, halfT].flatMap((z) => outer.map(({ x, y }) => ({ x, y, z }))),
          },
      0,
    );
    let rest: readonly IAutoMovieEnvironmentCollisionShape[] | undefined = item.exact ? [whole] : undefined;
    restShapes.push(() => {
      rest ??= extrudedForms({ type: "extrusion", depth: item.thickness, outer })
        .map(({ solid, frame }, index) => place({
          ...solid!,
          id: item.spec.id,
          transform: { position: frame.translation, rotation: frame.rotation },
        }, index));
      return rest;
    });





    pieces.push({
      id: pieceId,
      wallId: props.wallId,
      releaseId: item.spec.id,
      frame: pieceFrame,
      bounds: whole.bounds,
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
        obstacles.push(...restShapes[i]!());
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
    acceptedRings: validReleases.map(({ spec }) => ({ id: spec.id, ring: spec.outline })),
    faults,
    atInstant,
  };
}

function rectsOverlap(a: IRect2D, b: IRect2D): boolean {
  return a.left < b.right && a.right > b.left && a.bottom < b.top && a.top > b.bottom;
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
    /**
     * What stands in the way of others, piece by piece: the convex parts of a piece at rest
     * before `from`, its staged body at/after `from`. A convex piece has one part.
     */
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
