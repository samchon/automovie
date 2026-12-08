import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  IAutoMovieBuiltEnvironment,
  type IAutoMovieFootprint,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePlanarRegion, AutoMovieEngineSpace } from "../index";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import {
  assertFootprintVoidGeometry,
} from "../internal/test/engine/assertFootprintVoidGeometry";
import { createModel } from "../internal/test/engine/createModel";

function v(
  x: number,
  z: number,
  y: number = 0,
): { x: number; y: number; z: number } {
  return { x, y, z };
}

/** An 8x8 floor plate with a 4x4 atrium void cut through the middle of it. */
const plate: IAutoMovieSurface = {
  id: "plate",
  kind: "floor",
  polygon: [v(0, 0), v(8, 0), v(8, 8), v(0, 8)],
  holes: [[v(2, 2), v(6, 2), v(6, 6), v(2, 6)]],
  anchor: { x: 0, y: 3, z: 0 },
  rampTo: null,
};

/** The same plate without the void, as the shape the hull query used to see. */
const solid: IAutoMovieSurface = {
  id: "plate",
  kind: "floor",
  polygon: plate.polygon,
  anchor: plate.anchor,
  rampTo: null,
};

/** An L-shaped plate: the notch is the quadrant x>2, z>2. */
const ell: IAutoMovieSurface = {
  id: "ell",
  kind: "floor",
  polygon: [v(0, 0), v(4, 0), v(4, 2), v(2, 2), v(2, 4), v(0, 4)],
  anchor: { x: 0, y: 1, z: 0 },
  rampTo: null,
};

/**
 * A diamond plate with a square void, whose slabs are trapezoids that close to
 * a point at the west apex of one band and the east apex of another.
 */
const diamond: IAutoMovieSurface = {
  id: "diamond",
  kind: "floor",
  polygon: [v(0, 4), v(4, 0), v(8, 4), v(4, 8)],
  holes: [[v(3, 3), v(5, 3), v(5, 5), v(3, 5)]],
  anchor: { x: 0, y: 0, z: 0 },
  rampTo: null,
};

/** The holed plate again, stating its ground as a lattice instead of anchors. */
const relief: IAutoMovieSurface = {
  id: "relief",
  kind: "floor",
  polygon: plate.polygon,
  holes: plate.holes,
  height: {
    kind: "heightfield",
    originX: 0,
    originZ: 0,
    spacingX: 4,
    spacingZ: 4,
    columns: 3,
    rows: 3,
    samples: [0, 1, 0, 1, 2, 1, 0, 1, 0],
  },
};

/** A one-room building whose only support patch is the holed plate. */
function gallery(): IAutoMovieBuiltEnvironment {
  return {
    version: 1,
    id: "gallery",
    units: "meter",
    buildings: [{ id: "block", element: "root", space: "hall" }],
    models: [{ ...createModel(null), id: "stone" }],
    modelReferences: [],
    elements: [
      {
        id: "root",
        kind: "building",
        parent: null,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        model: "stone",
        space: "hall",
      },
    ],
    spaces: [{ id: "hall", kind: "room", parent: null, cells: [] }],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [{ space: "hall", surface: plate }],
    walkable: [plate.id],
  };
}

function spaceOf(surface: IAutoMovieSurface): IAutoMovieSpace {
  return {
    id: "set",
    surfaces: [surface],
    walkable: [surface.id],
  };
}

/** Plan area of one convex piece, by the shoelace formula. */
function pieceArea(piece: readonly IAutoMovieVector3[]): number {
  return (
    Math.abs(
      AutoMovieEngineSpace.footprintRing(
        piece.map((p: IAutoMovieVector3): { x: number; y: number; z: number } =>
          v(p.x, p.z),
        ),
      ).doubleArea,
    ) / 2
  );
}

describe("AutoMovieEngineSpace.surfaceFootprint", (): void => {
  /**
   * A support patch is the region its own rings describe, notch and void
   * included.
   *
   * Until #1868 the ground query classified a plan point against
   * `convexHull2D(polygon)`, so the only shapes it could tell the truth about
   * were convex ones — and `validateSpace` refused the rest, correctly, because a
   * hull fills an L-shaped plate's notch and floors a slab's atrium without ever
   * saying so. This case pins the inverse from the query side: the rings are read
   * as authored, a point over the void is off the surface everywhere that fact is
   * consumed, and a convex patch answers exactly what it always did.
   *
   * Scenarios:
   *
   * 1. A holed plate is one surface. A point inside the void is outside the
   *    footprint; points in each of the four arms around it are inside; a point
   *    beyond the outer ring is outside.
   * 2. The region is closed at both rims: a point exactly on the void's own rim is
   *    on the slab (the concrete reaches its own edge), and so is a point on the
   *    outer rim.
   * 3. Regression: over the same plate without the void, every one of those probes
   *    answers what the convex query answered — the void is the only difference
   *    the change makes.
   * 4. An L-shaped plate's notch is outside while both arms are inside; the notch
   *    probe is the exact point the old refusal existed to prevent.
   * 5. The void is off the surface in every query built on containment, not only the
   *    predicate: `heightAt`, `isWalkable`, `supportContactsFor` and
   *    `spaceGround`'s fallback all read it as nothing.
   * 6. Plan area is the outer ring less its holes: a donut is 64 - 16 = 48 m².
   * 7. The convex decomposition covers exactly the region: its pieces sum to the
   *    footprint's own area, and a solid convex patch decomposes to one piece.
   * 8. An interior anchor lands on the region, not in the notch a vertex mean would
   *    fall into.
   * 9. The drawn surface is the queried surface: no tessellated vertex of the holed
   *    plate falls strictly inside the void.
   * 10. Degenerate and negative twins: a collinear ring holds nothing, a ring of two
   *     points holds nothing, and the validator accepts the holed plate the
   *     queries just answered for.
   * 11. A slab band that closes to a point at either end is emitted as the triangle
   *     it is: a diamond plate with a void has one at its west apex and one at
   *     its east, and the decomposition still sums to the plate's own area.
   * 12. Relief over a holed plate: every drawn vertex reads `surfaceHeightAt` at its
   *     own plan position and none of them falls in the void, so the lattice path
   *     and the void agree rather than one of them winning.
   * 13. The void is honoured by what reads the patch, not only by the patch: a prop
   *     over the atrium bears on nothing while the same prop over an arm bears on
   *     the slab, a patch with no area is no face at all, and the take-off
   *     subtracts the void from the floor area somebody orders against.
   * 14. An admitted positive thin band survives decomposition. An independently
   *     specified dyadic L has normalized area three in its authored winding, so
   *     a hull replacement or dropped band cannot hide behind a broad absolute
   *     tolerance.
   * 15. Validation refuses a crossing ring; its decomposition contains only finite
   *     points and its containment query returns a boolean. These assertions do
   *     not require an empty decomposition or compare repeated readings.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Footprint membership, support/ground outputs, convex-piece area and emitted surface triangles exercise actual region readers and consumers; the dyadic thin L catches both hull-filled notches and dropped positive slabs.
   * @evidence contracts/development/testing.md#independent-expectations Authored rectangles give plate area 64-16=48 and thin L area three times its binary-exact width. Shoelace sums check the actual decomposition, while downstream membership and emitted triangle probes establish the asserted local void cases rather than universal polygon exactness.
   * @evidence contracts/development/common.md#meaningful-documentation Checks holed and concave footprints in containment, support, decomposition, tessellation and take-off. Exercises closed rims, degenerate and crossed rings, a thin positive band and relief over a void.
   */
  test("a support patch is the region its own rings describe, notch and void included", (): void => {
    // An admitted dyadic L is three width-by-one rectangles. Normalize its area
    // by width so a broad absolute tolerance cannot hide the positive feature.
    const width: number = 2 ** -32;
    const thin: IAutoMovieFootprint = AutoMovieEngineSpace.surfaceFootprint({
      ...ell,
      polygon: [
        v(0, 0),
        v(width, 0),
        v(width, 1),
        v(2 * width, 1),
        v(2 * width, 2),
        v(0, 2),
      ],
    });
    assert.equal(AutoMovieEnginePlanarRegion.failure({ outer: thin.outer.plan }), null, "thin positive L is admitted by canonical region hygiene");
    const thinArea: number = AutoMovieEngineSpace.footprintConvexPieces(
      thin,
    ).reduce(
      (sum: number, piece: readonly IAutoMovieVector3[]): number =>
        sum + pieceArea(piece),
      0,
    );
    assert.ok(nclose(thinArea / width, 3, 1e-12), `convex pieces preserve the independently authored thin L area: measured ${thinArea / width}, expected 3`);
    const holed: IAutoMovieFootprint =
      AutoMovieEngineSpace.surfaceFootprint(plate);
    const filled: IAutoMovieFootprint =
      AutoMovieEngineSpace.surfaceFootprint(solid);

    const containsPlate = AutoMovieEngineSpace.prepareSurfaceContains(plate);
    const containsSolid = AutoMovieEngineSpace.prepareSurfaceContains(solid);
    const containsEll = AutoMovieEngineSpace.prepareSurfaceContains(ell);
    const placeHole = AutoMovieEngineSpace.prepareFootprintRingPlacement(
      holed.holes[0]!,
    );
    const containsHoled = AutoMovieEngineSpace.prepareFootprintContains(holed);
    assert.deepEqual(namedFacts([
        [
          "inTheVoid",
          (): boolean =>
            containsPlate(4, 4) === false,
        ],
        [
          "southArm",
          (): boolean => containsPlate(
            4,
            1,
          ),
        ],
        [
          "northArm",
          (): boolean => containsPlate(
            4,
            7,
          ),
        ],
        [
          "westArm",
          (): boolean => containsPlate(
            1,
            4,
          ),
        ],
        [
          "eastArm",
          (): boolean => containsPlate(
            7,
            4,
          ),
        ],
        [
          "beyondThePlate",
          (): boolean =>
            containsPlate(9, 4) === false,
        ],
        [
          "voidCorner",
          (): boolean =>
            containsPlate(5.9, 5.9) === false,
        ],
      ]), {
        inTheVoid: true,
        southArm: true,
        northArm: true,
        westArm: true,
        eastArm: true,
        beyondThePlate: true,
        voidCorner: true,
      }, "a void in a plate is off the surface while its arms are on it");

    assert.deepEqual(namedFacts([
        [
          "onTheVoidRim",
          (): boolean => containsPlate(
            2,
            4,
          ),
        ],
        [
          "onTheVoidCorner",
          (): boolean => containsPlate(
            6,
            6,
          ),
        ],
        [
          "onTheOuterRim",
          (): boolean => containsPlate(
            0,
            4,
          ),
        ],
        [
          "ringPlacementSaysBoundary",
          (): boolean =>
            placeHole(
              2,
              4,
            ) ===
              "boundary" &&
            placeHole(
              4,
              4,
            ) ===
              "inside" &&
            placeHole(
              7,
              4,
            ) ===
              "outside",
        ],
      ]), {
        onTheVoidRim: true,
        onTheVoidCorner: true,
        onTheOuterRim: true,
        ringPlacementSaysBoundary: true,
      }, "both rims belong to the slab, because the concrete reaches them");

    assert.deepEqual(namedFacts([
        [
          "theVoidsPlace",
          (): boolean => containsSolid(
            4,
            4,
          ),
        ],
        [
          "southArm",
          (): boolean => containsSolid(
            4,
            1,
          ),
        ],
        [
          "northArm",
          (): boolean => containsSolid(
            4,
            7,
          ),
        ],
        [
          "westArm",
          (): boolean => containsSolid(
            1,
            4,
          ),
        ],
        [
          "eastArm",
          (): boolean => containsSolid(
            7,
            4,
          ),
        ],
        [
          "beyondThePlate",
          (): boolean =>
            containsSolid(9, 4) === false,
        ],
        [
          "onTheOuterRim",
          (): boolean => containsSolid(
            0,
            4,
          ),
        ],
      ]), {
        theVoidsPlace: true,
        southArm: true,
        northArm: true,
        westArm: true,
        eastArm: true,
        beyondThePlate: true,
        onTheOuterRim: true,
      }, "without the void the same plate answers what the convex query answered");

    assert.deepEqual(namedFacts([
        [
          "inTheNotch",
          (): boolean =>
            containsEll(3, 3) === false,
        ],
        [
          "longArm",
          (): boolean => containsEll(3, 1),
        ],
        [
          "shortArm",
          (): boolean => containsEll(1, 3),
        ],
        [
          "onTheInnerCorner",
          (): boolean => containsEll(2, 2),
        ],
        [
          "outside",
          (): boolean =>
            containsEll(5, 5) === false,
        ],
      ]), {
        inTheNotch: true,
        longArm: true,
        shortArm: true,
        onTheInnerCorner: true,
        outside: true,
      }, "an L-shaped plate keeps its notch out and both arms in");

    const holedSpace: IAutoMovieSpace = spaceOf(plate);
    const heightAt = AutoMovieEngineSpace.prepareHeightAt(holedSpace);
    const isWalkable = AutoMovieEngineSpace.prepareIsWalkable(holedSpace);
    assert.deepEqual(namedFacts([
        [
          "heightOverTheArm",
          (): boolean =>
            nclose(heightAt(4, 1) ?? NaN, 3, 0),
        ],
        [
          "heightOverTheVoid",
          (): boolean => heightAt(4, 4) === null,
        ],
        [
          "walkableOverTheArm",
          (): boolean => isWalkable(
            4,
            1,
          ),
        ],
        [
          "walkableOverTheVoid",
          (): boolean =>
            isWalkable(4, 4) === false,
        ],
        [
          "onlyTheArmCornersSupport",
          (): boolean =>
            AutoMovieEngineSpace.prepareSupportContacts(holedSpace)(
              [
                  v(4, 1),
                  v(4, 4),
                  v(4, 7),
                ],
            ).length === 2,
        ],
        [
          "groundOverTheArm",
          (): boolean =>
            nclose(AutoMovieEngineSpace.spaceGround(holedSpace)(4, 1), 3, 0),
        ],
        [
          "groundOverTheVoid",
          (): boolean =>
            nclose(AutoMovieEngineSpace.spaceGround(holedSpace, -1)(4, 4), -1, 0),
        ],
      ]), {
        heightOverTheArm: true,
        heightOverTheVoid: true,
        walkableOverTheArm: true,
        walkableOverTheVoid: true,
        onlyTheArmCornersSupport: true,
        groundOverTheArm: true,
        groundOverTheVoid: true,
      }, "every query built on containment reads the void as nothing");

    assert.deepEqual(namedFacts([
        [
          "holed",
          (): boolean =>
            nclose(AutoMovieEngineSpace.footprintArea(holed), 8 * 8 - 4 * 4),
        ],
        [
          "filled",
          (): boolean =>
            nclose(AutoMovieEngineSpace.footprintArea(filled), 8 * 8),
        ],
      ]), { holed: true, filled: true }, "the plate's plan area is its outer ring less the void");

    const holedPieces: IAutoMovieVector3[][] =
      AutoMovieEngineSpace.footprintConvexPieces(holed);
    const ellPieces: IAutoMovieVector3[][] =
      AutoMovieEngineSpace.footprintConvexPieces(
        AutoMovieEngineSpace.surfaceFootprint(ell),
      );
    assert.deepEqual(namedFacts([
        [
          "holedPiecesSumToTheHoledArea",
          (): boolean =>
            nclose(
              holedPieces.reduce(
                (sum: number, piece: IAutoMovieVector3[]): number =>
                  sum + pieceArea(piece),
                0,
              ),
              48,
            ),
        ],
        [
          "ellPiecesSumToTheEllArea",
          (): boolean =>
            nclose(
              ellPieces.reduce(
                (sum: number, piece: IAutoMovieVector3[]): number =>
                  sum + pieceArea(piece),
                0,
              ),
              4 * 2 + 2 * 2,
            ),
        ],
        [
          "noPieceReachesIntoTheVoid",
          (): boolean =>
            holedPieces.every(
              (piece: IAutoMovieVector3[]): boolean =>
                containsHoled(
                  piece.reduce(
                      (sum: number, point: IAutoMovieVector3): number =>
                        sum + point.x,
                      0,
                    ) / piece.length,
                  piece.reduce(
                      (sum: number, point: IAutoMovieVector3): number =>
                        sum + point.z,
                      0,
                    ) / piece.length,
                ) === true,
            ),
        ],
        [
          "aConvexPatchIsOnePiece",
          (): boolean =>
            AutoMovieEngineSpace.footprintConvexPieces(filled).length === 1,
        ],
      ]), {
        holedPiecesSumToTheHoledArea: true,
        ellPiecesSumToTheEllArea: true,
        noPieceReachesIntoTheVoid: true,
        aConvexPatchIsOnePiece: true,
      }, "the convex decomposition is exactly the region, no more and no less");

    assert.deepEqual(namedFacts([
        [
          "holedAnchorIsOnTheSlab",
          (): boolean => {
            const anchor: { x: number; z: number } | null =
              AutoMovieEngineSpace.footprintInteriorPoint(holed);
            return (
              anchor !== null &&
              containsHoled(
                anchor.x,
                anchor.z,
              )
            );
          },
        ],
        [
          "ellAnchorIsOutOfTheNotch",
          (): boolean => {
            const anchor: { x: number; z: number } | null =
              AutoMovieEngineSpace.footprintInteriorPoint(
                AutoMovieEngineSpace.surfaceFootprint(ell),
              );
            return (
              anchor !== null &&
              AutoMovieEngineSpace.prepareFootprintContains(
                AutoMovieEngineSpace.surfaceFootprint(ell),
              )(anchor.x, anchor.z)
            );
          },
        ],
        [
          "aConvexPatchKeepsItsOwnCentre",
          (): boolean => {
            const anchor: { x: number; z: number } | null =
              AutoMovieEngineSpace.footprintInteriorPoint(filled);
            return anchor !== null && nclose(anchor.x, 4) && nclose(anchor.z, 4);
          },
        ],
        [
          "aRegionWithNoAreaHasNoAnchor",
          (): boolean =>
            AutoMovieEngineSpace.footprintInteriorPoint({
              outer: AutoMovieEngineSpace.footprintRing([
                v(0, 0),
                v(1, 1),
                v(2, 2),
              ]),
              holes: [],
            }) === null,
        ],
      ]), {
        holedAnchorIsOnTheSlab: true,
        ellAnchorIsOutOfTheNotch: true,
        aConvexPatchKeepsItsOwnCentre: true,
        aRegionWithNoAreaHasNoAnchor: true,
      }, "an interior anchor stands on the patch rather than in its hole");

    assertFootprintVoidGeometry({
      holed,
      holedSpace,
      plate,
      ell,
      diamond,
      relief,
      v,
      gallery,
      spaceOf,
      pieceArea,
    });
  });
});
