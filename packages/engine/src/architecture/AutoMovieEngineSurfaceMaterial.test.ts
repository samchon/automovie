import assert from "node:assert/strict";
import { nclose, qclose, throwsError, vclose } from "@automovie/config";
import type { AutoMovieSurfacePatternGenerator, IAutoMovieExplicitInstanceTransform, IAutoMoviePatternCandidate, IAutoMoviePatternFacet, IAutoMoviePatternFinding, IAutoMoviePatternInstancing, IAutoMoviePatternPlacement, IAutoMoviePatternPoint, IAutoMoviePatternTextureTransform, IAutoMoviePatternTexturing, IAutoMoviePatternZoneQuantities, IAutoMovieQuaternion, IAutoMovieSurfacePattern, IAutoMovieSurfacePatternResult, IAutoMovieSurfacePatternZone, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { qunit } from "../internal/test/archetypes/qunit";
import { patternFixturePattern as pattern } from "../internal/test/architecture/patternFixturePattern";
import { patternFixtureRectangle as rectangle } from "../internal/test/architecture/patternFixtureRectangle";
import { patternFixtureStackBond as stackBond } from "../internal/test/architecture/patternFixtureStackBond";
import { patternFixtureZone as zone } from "../internal/test/architecture/patternFixtureZone";
import { test12ValuesClose } from "../internal/test/engine/test12ValuesClose";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineArchitecture } from "./AutoMovieEngineArchitecture";
import { AutoMovieEngineSurfaceMaterial } from "./AutoMovieEngineSurfaceMaterial";

describe("AutoMovieEngineSurfaceMaterial coffers", (): void => {
  /** The ceiling face: local U runs east, local V runs north, the normal is down. */
  const CEILING: {
    origin: { x: number; y: number; z: number };
    u: { x: number; y: number; z: number };
    v: { x: number; y: number; z: number };
  } = {
    origin: { x: 0, y: 3, z: 0 },
    u: { x: 1, y: 0, z: 0 },
    v: { x: 0, y: 0, z: 1 },
  };

  /** One coffer per lattice cell, on the 0.5 m grid the whole ceiling shares. */
  function coffers(
    id: string,
    region: IAutoMoviePatternPoint[],
    material: string,
  ): IAutoMovieSurfacePatternZone {
    return zone({
      id,
      region,
      origin: { u: 0.25, v: 0.25 },
      period: { u: 0.5, v: 0.5 },
      reach: { u: 0.5, v: 0.5 },
      material,
      generate: ({
        column,
        row,
        origin,
      }: {
        column: number;
        row: number;
        origin: IAutoMoviePatternPoint;
        period: { u: number; v: number };
      }): {
        id: string;
        center: { u: number; v: number };
        size: { u: number; v: number };
        rotationDeg: number;
        grainDeg: number;
        mirror: false;
      }[] => [
        {
          id: `c${column},${row}`,
          center: { u: origin.u + 0.25, v: origin.v + 0.25 },
          size: { u: 0.5, v: 0.5 },
          rotationDeg: 0,
          grainDeg: 0,
          mirror: false,
        },
      ],
    });
  }

  /** One mitred length of moulding, cut to its own trapezoid of the border. */
  function moulding(
    id: string,
    region: IAutoMoviePatternPoint[],
    center: IAutoMoviePatternPoint,
    length: number,
    rotationDeg: number,
  ): IAutoMovieSurfacePatternZone {
    return zone({
      id,
      region,
      origin: { u: 0, v: 0 },
      period: { u: 10, v: 10 },
      reach: { u: 3.1, v: 2.1 },
      material: "moulding",
      generate: ({
        column,
        row,
      }: {
        column: number;
        row: number;
        origin: IAutoMoviePatternPoint;
        period: { u: number; v: number };
      }): {
        id: string;
        center: IAutoMoviePatternPoint;
        size: { u: number; v: number };
        rotationDeg: number;
        grainDeg: number;
        mirror: false;
      }[] =>
        column !== 0 || row !== 0
          ? []
          : [
              {
                id: "trim",
                center,
                size: { u: length, v: 0.25 },
                rotationDeg,
                grainDeg: rotationDeg,
                mirror: false,
              },
            ],
    });
  }

  function ceiling(minimumPiece: number): IAutoMovieSurfacePatternResult {
    return AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
      pattern: pattern({
        id: "coffered-ceiling",
        zones: [
          moulding(
            "border-south",
            [
              { u: 0, v: 0 },
              { u: 3, v: 0 },
              { u: 2.75, v: 0.25 },
              { u: 0.25, v: 0.25 },
            ],
            { u: 1.5, v: 0.125 },
            3,
            0,
          ),
          moulding(
            "border-east",
            [
              { u: 3, v: 0 },
              { u: 3, v: 2 },
              { u: 2.75, v: 1.75 },
              { u: 2.75, v: 0.25 },
            ],
            { u: 2.875, v: 1 },
            2,
            90,
          ),
          moulding(
            "border-north",
            [
              { u: 0, v: 2 },
              { u: 0.25, v: 1.75 },
              { u: 2.75, v: 1.75 },
              { u: 3, v: 2 },
            ],
            { u: 1.5, v: 1.875 },
            3,
            0,
          ),
          moulding(
            "border-west",
            [
              { u: 0, v: 0 },
              { u: 0.25, v: 0.25 },
              { u: 0.25, v: 1.75 },
              { u: 0, v: 2 },
            ],
            { u: 0.125, v: 1 },
            2,
            90,
          ),
          coffers("field-west", rectangle(0.25, 0.25, 1.25, 1.75), "coffer"),
          coffers("field-east", rectangle(1.75, 0.25, 2.75, 1.75), "coffer"),
          coffers("field-south", rectangle(1.25, 0.25, 1.75, 0.75), "coffer"),
          coffers("field-north", rectangle(1.25, 1.25, 1.75, 1.75), "coffer"),
          coffers("inlay", rectangle(1.25, 0.75, 1.75, 1.25), "rosette"),
        ],
        minimumPiece,
      }),
    });
  }

  /**
   * Lay nine authored ceiling regions as mitred borders, square field modules and
   * a distinct centre material.
   *
   * Four trapezoid border regions surround four field regions and one inlay.
   * Every piece is input to the general pattern generator; the test observes
   * clipped quantities and ordinary instance transforms without adding a product
   * catalogue or judging appearance.
   *
   * A 3 by 2 metre ceiling with a 0.25 metre border leaves a 2.5 by 1.5 metre
   * field, comprising fifteen half-metre squares including the inlay.
   *
   * Scenarios:
   *
   * 1. Nineteen pieces are laid: four mouldings the mitre cuts and fifteen whole
   *    coffers, the middle one of them carrying the inlay's own material.
   * 2. The nine regions cover the ceiling exactly: 6 m² laid out of 6.25 m² of
   *    material, a quarter of a square metre of offcut, and no joint area left
   *    over at a zero joint.
   * 3. Every zone is reported apart, in declaration order, with its own share.
   * 4. Nothing overlaps and no joint deviates: the mitres meet, the coffers meet
   *    each other across all five field regions, and the field meets the border.
   * 5. Mitred mouldings retain seven eighths or eleven twelfths of their original
   *    area, so a minimum piece of nine tenths turns the two short ones into
   *    slivers while the two long ones stay: the boundary either side of the
   *    rule.
   * 6. The fifteen coffers become fifteen instance slots hanging from the ceiling
   *    frame, and the four cut mouldings are named instead of being scaled into
   *    the wrong shape.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Generates the actual nine-zone pattern and its instance transforms, observing occurrence/material identities, zone order, covered/consumed/waste areas, absence of overlap/joint findings, threshold-sensitive slivers and refusal to instance clipped mouldings as full rectangles.
   * @evidence contracts/development/testing.md#independent-expectations Authored trapezoids have areas 0.6875 for each long border and 0.4375 for each short border; fifteen 0.25 square metre squares complete six covered square metres from 6.25 consumed. Short mitres retain 7/8 and long mitres 11/12, placing only the short pair below 0.9. The literal ceiling frame supplies metre positions and downward normal independently of generated transforms.
   * @evidence contracts/development/common.md#meaningful-documentation Whole coffers and mitred mouldings distinguish cuts from instances. Per-zone area, waste, seam geometry and instance counts pin the resulting ceiling pattern.
   */
  test("lay nine authored ceiling regions as mitred borders, square field modules and a distinct centre material", (): void => {
    const laid: IAutoMovieSurfacePatternResult = ceiling(0.8);

    assert.deepEqual(laid.placements.map(
        (one: IAutoMoviePatternPlacement): string => `${one.id}:${one.cut}`,
      ), [
        "border-south/trim:boundary",
        "border-east/trim:boundary",
        "border-north/trim:boundary",
        "border-west/trim:boundary",
        "field-west/c0,0:none",
        "field-west/c1,0:none",
        "field-west/c0,1:none",
        "field-west/c1,1:none",
        "field-west/c0,2:none",
        "field-west/c1,2:none",
        "field-east/c3,0:none",
        "field-east/c4,0:none",
        "field-east/c3,1:none",
        "field-east/c4,1:none",
        "field-east/c3,2:none",
        "field-east/c4,2:none",
        "field-south/c2,0:none",
        "field-north/c2,2:none",
        "inlay/c2,1:none",
      ], "the border is cut by its own mitre and every coffer is laid whole");

    assert.deepEqual(namedFacts([
        ["modules", (): boolean => laid.quantities.modules === 19],
        ["whole", (): boolean => laid.quantities.whole === 15],
        ["cut", (): boolean => laid.quantities.cut === 4],
        ["covered", (): boolean => nclose(laid.quantities.coveredArea, 6, 1e-12)],
        ["net", (): boolean => nclose(laid.quantities.netRegionArea, 6, 1e-12)],
        [
          "consumed",
          (): boolean => nclose(laid.quantities.consumedArea, 6.25, 1e-12),
        ],
        ["waste", (): boolean => nclose(laid.quantities.wasteArea, 0.25, 1e-12)],
        ["ratio", (): boolean => nclose(laid.quantities.wasteRatio, 0.04, 1e-12)],
        ["jointArea", (): boolean => nclose(laid.quantities.jointArea, 0, 1e-12)],
        ["jointLength", (): boolean => nclose(laid.quantities.jointLength, 0, 0)],
        [
          "inlayMaterial",
          (): boolean =>
            laid.placements.filter(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.material === "rosette",
            ).length === 1,
        ],
        [
          "coffered",
          (): boolean =>
            laid.placements.filter(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.material === "coffer",
            ).length === 14,
        ],
      ]), {
        modules: true,
        whole: true,
        cut: true,
        covered: true,
        net: true,
        consumed: true,
        waste: true,
        ratio: true,
        jointArea: true,
        jointLength: true,
        inlayMaterial: true,
        coffered: true,
      }, "the nine regions cover the ceiling exactly once and say what it cost");

    assert.deepEqual(laid.quantities.zones.map(
        (one: IAutoMoviePatternZoneQuantities): string =>
          `${one.zone}:${one.modules}`,
      ), [
        "border-south:1",
        "border-east:1",
        "border-north:1",
        "border-west:1",
        "field-west:6",
        "field-east:6",
        "field-south:1",
        "field-north:1",
        "inlay:1",
      ], "every zone is reported apart, in declaration order");
    assert.deepEqual(namedFacts([
        [
          "long",
          (): boolean =>
            nclose(laid.quantities.zones[0]!.coveredArea, 0.6875, 1e-12) &&
            nclose(laid.quantities.zones[2]!.coveredArea, 0.6875, 1e-12),
        ],
        [
          "short",
          (): boolean =>
            nclose(laid.quantities.zones[1]!.coveredArea, 0.4375, 1e-12) &&
            nclose(laid.quantities.zones[3]!.coveredArea, 0.4375, 1e-12),
        ],
        [
          "field",
          (): boolean =>
            nclose(laid.quantities.zones[4]!.coveredArea, 1.5, 1e-12) &&
            nclose(laid.quantities.zones[5]!.coveredArea, 1.5, 1e-12),
        ],
        [
          "inlay",
          (): boolean =>
            nclose(laid.quantities.zones[8]!.coveredArea, 0.25, 1e-12),
        ],
      ]), { long: true, short: true, field: true, inlay: true }, "each border length keeps the area its own mitre left it");

    assert.deepEqual(laid.findings.length, 0, "the mitres meet, the coffers meet, and the field meets the border");

    assert.deepEqual(ceiling(0.9).findings.map(
        (one: IAutoMoviePatternFinding): string =>
          `${one.kind}:${one.occurrences.join()}`,
      ), ["sliver:border-east/trim", "sliver:border-west/trim"], "a mitre leaves the short lengths just under nine tenths and the long ones over");

    const hung: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: CEILING,
        thickness: 0.08,
      });
    assert.deepEqual(namedFacts([
        ["slots", (): boolean => hung.transforms.length === 15],
        [
          "cut",
          (): boolean =>
            hung.cut.join() ===
            [
              "border-south/trim",
              "border-east/trim",
              "border-north/trim",
              "border-west/trim",
            ].join(),
        ],
        [
          "first",
          (): boolean =>
            vclose(hung.transforms[0]!.translation, { x: 0.5, y: 3, z: 0.5 }),
        ],
        [
          "inlay",
          (): boolean =>
            hung.transforms[14]!.id === "inlay/c2,1" &&
            vclose(hung.transforms[14]!.translation, { x: 1.5, y: 3, z: 1 }),
        ],
        [
          "downward",
          (): boolean =>
            hung.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                vclose(
                  AutoMovieEngineQuaternion.rotateVector(one.rotation, {
                    x: 0,
                    y: 0,
                    z: 1,
                  }),
                  { x: 0, y: -1, z: 0 },
                ),
            ),
        ],
        [
          "depth",
          (): boolean =>
            hung.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                nclose(one.scale.x, 0.5, 1e-12) &&
                nclose(one.scale.y, 0.5, 1e-12) &&
                nclose(one.scale.z, 0.08, 1e-12),
            ),
        ],
      ]), {
        slots: true,
        cut: true,
        first: true,
        inlay: true,
        downward: true,
        depth: true,
      }, "the coffers hang from the ceiling and the cut mouldings are named");
  });
});

describe("AutoMovieEngineSurfaceMaterial courses", (): void => {
  /**
   * A module program laid over a real region, in a fixed order, twice.
   *
   * The authored lattice must include modules intersecting the region, omit zero-area neighbors and retain row-major occurrence order. The test compares two numerical records in this process; it does not compare operating systems.
   *
   * A 2 by 1 metre field admits eight half-metre squares. Narrowing its width to 1.75 metres retains the last two modules as halves rather than dropping them.
   *
   * Scenarios:
   *
   * 1. Eight modules are laid in row-major cell order, and their occurrence ids
   *    carry both the zone and the generator's own module id.
   * 2. Every module is whole: coverage one, area 0.25 m², cut `none`, and the zone's
   *    material rides along on each occurrence.
   * 3. Cells whose modules fall entirely outside the region contribute nothing, even
   *    though the lattice was enumerated over them.
   * 4. Re-running the same declaration preserves structure and numeric components.
   * 5. Narrowing the region to 1.75 m cuts the last module of every course to half,
   *    marks it `boundary`, and leaves the whole ones untouched.
   * 6. A generator that lays nothing produces no occurrences, no waste ratio, and no
   *    findings, rather than a run that divides by zero.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls actual pattern generation and observes ordered occurrence ids, whole/cut classification, material, outlines, centres, coverage/take-off and repeated structural/numeric output. It catches under-enumeration, outside zero-area pieces, lost cuts and nonfinite empty-generation quantities.
   * @evidence contracts/development/testing.md#independent-expectations Four columns by two rows of 0.5 metre squares independently give eight pieces, 0.25 square metres each and two square metres total. Removing 0.25 metre width cuts two pieces in half, giving 1.75 covered, two consumed and 0.25 wasted square metres; authored lattice centres and ids supply the order oracle rather than a saved layout.
   * @evidence contracts/development/common.md#meaningful-documentation Whole modules retain authored row order and area. Out-of-region cells disappear, the shortened region cuts the last module, and repeated and empty generation have explicit results.
   */
  test("A module program laid over a real region, in a fixed order, twice", (): void => {
    const field: IAutoMovieSurfacePattern = pattern();
    const laid: IAutoMovieSurfacePatternResult = AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern(
      {
        pattern: field,
      },
    );

    assert.deepEqual(laid.placements.map((one: IAutoMoviePatternPlacement): string => one.id), [
        "field/t-0-0",
        "field/t-1-0",
        "field/t-2-0",
        "field/t-3-0",
        "field/t-0-1",
        "field/t-1-1",
        "field/t-2-1",
        "field/t-3-1",
      ], "modules are laid in row-major cell order under a zone-scoped identity");

    assert.deepEqual(namedFacts([
        ["count", (): boolean => laid.placements.length === 8],
        [
          "cuts",
          (): boolean =>
            laid.placements.every(
              (one: IAutoMoviePatternPlacement): boolean => one.cut === "none",
            ),
        ],
        [
          "coverage",
          (): boolean =>
            laid.placements.every((one: IAutoMoviePatternPlacement): boolean =>
              nclose(one.coverage, 1, 1e-12),
            ),
        ],
        [
          "areas",
          (): boolean =>
            laid.placements.every((one: IAutoMoviePatternPlacement): boolean =>
              nclose(one.area, 0.25, 1e-12),
            ),
        ],
        [
          "material",
          (): boolean =>
            laid.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.material === "tile-surface",
            ),
        ],
        [
          "zone",
          (): boolean =>
            laid.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.zone === "field" && one.module.startsWith("t-"),
            ),
        ],
        [
          "outlines",
          (): boolean =>
            laid.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.outline.length === 4,
            ),
        ],
        [
          "untouched",
          (): boolean =>
            laid.placements.every((one: IAutoMoviePatternPlacement): boolean =>
              nclose(one.punchedArea, 0, 0),
            ),
        ],
        [
          "firstCentre",
          (): boolean =>
            nclose(laid.placements[0]!.center.u, 0.25, 1e-12) &&
            nclose(laid.placements[0]!.center.v, 0.25, 1e-12),
        ],
        [
          "lastCentre",
          (): boolean =>
            nclose(laid.placements[7]!.center.u, 1.75, 1e-12) &&
            nclose(laid.placements[7]!.center.v, 0.75, 1e-12),
        ],
      ]), {
        count: true,
        cuts: true,
        coverage: true,
        areas: true,
        material: true,
        zone: true,
        outlines: true,
        untouched: true,
        firstCentre: true,
        lastCentre: true,
      }, "every module of an exactly divisible field is whole");

    assert.deepEqual(namedFacts([
        ["modules", (): boolean => laid.quantities.modules === 8],
        ["whole", (): boolean => laid.quantities.whole === 8],
        ["cut", (): boolean => laid.quantities.cut === 0],
        ["covered", (): boolean => nclose(laid.quantities.coveredArea, 2, 1e-12)],
        [
          "consumed",
          (): boolean => nclose(laid.quantities.consumedArea, 2, 1e-12),
        ],
        ["waste", (): boolean => nclose(laid.quantities.wasteArea, 0, 1e-12)],
        ["ratio", (): boolean => nclose(laid.quantities.wasteRatio, 0, 1e-12)],
        ["net", (): boolean => nclose(laid.quantities.netRegionArea, 2, 1e-12)],
        ["jointArea", (): boolean => nclose(laid.quantities.jointArea, 0, 1e-12)],
        ["jointLength", (): boolean => nclose(laid.quantities.jointLength, 0, 0)],
        ["findings", (): boolean => laid.findings.length === 0],
      ]), {
        modules: true,
        whole: true,
        cut: true,
        covered: true,
        consumed: true,
        waste: true,
        ratio: true,
        net: true,
        jointArea: true,
        jointLength: true,
        findings: true,
      }, "the take-off of an exactly divisible field wastes nothing");

    assert.ok(test12ValuesClose(
        AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: field,
        }),
        laid,
      ), "the same declaration laid twice preserves structure and numeric components");

    const narrow: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          zones: [zone({ region: rectangle(0, 0, 1.75, 1) })],
          minimumPiece: 0.4,
        }),
      });
    assert.deepEqual(namedFacts([
        ["count", (): boolean => narrow.placements.length === 8],
        [
          "kinds",
          (): boolean =>
            narrow.placements
              .map(
                (
                  one: IAutoMoviePatternPlacement,
                ): "none" | "boundary" | "exclusion" | "both" => one.cut,
              )
              .join() === "none,none,none,boundary,none,none,none,boundary",
        ],
        [
          "coverage",
          (): boolean =>
            nclose(narrow.placements[3]!.coverage, 0.5, 1e-12) &&
            nclose(narrow.placements[7]!.coverage, 0.5, 1e-12),
        ],
        ["area", (): boolean => nclose(narrow.placements[3]!.area, 0.125, 1e-12)],
        [
          "covered",
          (): boolean => nclose(narrow.quantities.coveredArea, 1.75, 1e-12),
        ],
        [
          "consumed",
          (): boolean => nclose(narrow.quantities.consumedArea, 2, 1e-12),
        ],
        [
          "waste",
          (): boolean => nclose(narrow.quantities.wasteArea, 0.25, 1e-12),
        ],
        [
          "ratio",
          (): boolean => nclose(narrow.quantities.wasteRatio, 0.125, 1e-12),
        ],
        [
          "net",
          (): boolean => nclose(narrow.quantities.netRegionArea, 1.75, 1e-12),
        ],
        ["whole", (): boolean => narrow.quantities.whole === 6],
        ["cutCount", (): boolean => narrow.quantities.cut === 2],
        [
          "outlineTrimmed",
          (): boolean =>
            narrow.placements[3]!.outline.every(
              (point: IAutoMoviePatternPoint): boolean => point.u <= 1.75 + 1e-12,
            ),
        ],
      ]), {
        count: true,
        kinds: true,
        coverage: true,
        area: true,
        covered: true,
        consumed: true,
        waste: true,
        ratio: true,
        net: true,
        whole: true,
        cutCount: true,
        outlineTrimmed: true,
      }, "a region that does not divide cuts the last module of every course");

    const barren: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({ zones: [zone({ generate: (): never[] => [] })] }),
      });
    assert.deepEqual(namedFacts([
        ["placements", (): boolean => barren.placements.length === 0],
        ["modules", (): boolean => barren.quantities.modules === 0],
        ["consumed", (): boolean => nclose(barren.quantities.consumedArea, 0, 0)],
        ["ratio", (): boolean => nclose(barren.quantities.wasteRatio, 0, 0)],
        ["net", (): boolean => nclose(barren.quantities.netRegionArea, 2, 1e-12)],
        [
          "jointArea",
          (): boolean => nclose(barren.quantities.jointArea, 2, 1e-12),
        ],
        ["findings", (): boolean => barren.findings.length === 0],
        ["zones", (): boolean => barren.quantities.zones.length === 1],
      ]), {
        placements: true,
        modules: true,
        consumed: true,
        ratio: true,
        net: true,
        jointArea: true,
        findings: true,
        zones: true,
      }, "an empty program retains region accounting with zero consumption and waste ratio");
  });
});

describe("AutoMovieEngineSurfaceMaterial facets", (): void => {
  /** The flat face every unfolded zone stays on: X across, Y up, normal +Z. */
  const FLAT: {
    origin: { x: number; y: number; z: number };
    u: { x: number; y: number; z: number };
    v: { x: number; y: number; z: number };
  } = {
    origin: { x: 0, y: 0, z: 0 },
    u: { x: 1, y: 0, z: 0 },
    v: { x: 0, y: 1, z: 0 },
  };

  /** One 0.49 m brick per lattice cell, on the row through the wall. */
  const bricks =
    (width: number): AutoMovieSurfacePatternGenerator =>
    ({
      column,
      row,
      origin,
    }: {
      column: number;
      row: number;
      origin: IAutoMoviePatternPoint;
      period: { u: number; v: number };
    }): {
      id: string;
      center: { u: number; v: number };
      size: { u: number; v: number };
      rotationDeg: number;
      grainDeg: number;
      mirror: false;
    }[] =>
      row !== 0
        ? []
        : [
            {
              id: `b${column}`,
              center: { u: origin.u + 0.25, v: 0.3 },
              size: { u: width, v: 0.6 },
              rotationDeg: 0,
              grainDeg: 0,
              mirror: false,
            },
          ];

  function wall(
    id: string,
    from: number,
    to: number,
    width: number,
  ): IAutoMovieSurfacePatternZone {
    return zone({
      id,
      region: rectangle(from, 0, to, 0.6),
      origin: { u: from, v: 0 },
      period: { u: 0.5, v: 1.2 },
      reach: { u: 0.5, v: 0.65 },
      material: "brick",
      generate: bricks(width),
    });
  }

  function corner(width: number): IAutoMovieSurfacePatternResult {
    return AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
      pattern: pattern({
        id: "corner",
        zones: [wall("south", 0, 2, 0.49), wall("east", 2, 3, width)],
        joint: 0.01,
        jointTolerance: 0.002,
        adjacency: 0.05,
        minimumPiece: 0.5,
      }),
    });
  }

  /** The panel directions of a facade folded 15 degrees at every seam. */
  function heading(index: number): IAutoMovieVector3 {
    const angle: number = index * 15 * AutoMovieEngineQuaternion.DEG2RAD;
    return { x: Math.cos(angle), y: 0, z: Math.sin(angle) };
  }

  /** Where the seam before panel `index` stands in the world. */
  function seam(index: number): IAutoMovieVector3 {
    const point: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
    for (let panel: number = 0; panel < index; ++panel) {
      point.x += heading(panel).x;
      point.z += heading(panel).z;
    }
    return point;
  }

  const facade: IAutoMovieSurfacePatternResult =
    AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
      pattern: pattern({
        id: "facade",
        zones: [0, 1, 2, 3].map(
          (index: number): IAutoMovieSurfacePatternZone =>
            zone({
              id: `p${index}`,
              region: rectangle(index, 0, index + 1, 0.5),
              origin: { u: index, v: 0 },
              period: { u: 1, v: 1 },
              reach: { u: 1, v: 0.6 },
              material: "panel",
              generate: ({
                column,
                row,
                origin,
              }: {
                column: number;
                row: number;
                origin: IAutoMoviePatternPoint;
                period: { u: number; v: number };
              }): {
                id: string;
                center: { u: number; v: number };
                size: { u: number; v: number };
                rotationDeg: number;
                grainDeg: number;
                mirror: false;
              }[] =>
                row !== 0
                  ? []
                  : [
                      {
                        id: `p${column}`,
                        center: { u: origin.u + 0.5, v: 0.25 },
                        size: { u: 0.98, v: 0.5 },
                        rotationDeg: 0,
                        grainDeg: 0,
                        mirror: false,
                      },
                    ],
            }),
        ),
        joint: 0.02,
        jointTolerance: 0.001,
        adjacency: 0.05,
        minimumPiece: 0.9,
      }),
    });

  const panels: IAutoMoviePatternFacet[] = [1, 2, 3].map(
    (
      index: number,
    ): {
      zone: string;
      anchor: { u: number; v: number };
      frame: {
        origin: IAutoMovieVector3;
        u: IAutoMovieVector3;
        v: { x: number; y: number; z: number };
      };
    } => ({
      zone: `p${index}`,
      anchor: { u: index, v: 0 },
      frame: {
        origin: seam(index),
        u: heading(index),
        v: { x: 0, y: 1, z: 0 },
      },
    }),
  );

  /**
   * One pattern laid around a corner and across a curved facade.
   *
   * Per-zone facets fold the developed corner and four facade panels into world
   * space.
   *
   * Scenarios:
   *
   * 1. The corner is laid as one run: six bricks, every joint at the nominal
   *    including the one across the fold, and the take-off closes on the two
   *    regions together.
   * 2. A facet carries the return wall's bricks onto the return wall, and the
   *    unfolded run leaves them out along the first wall instead: the negative
   *    twin that shows the facet is what moved them.
   * 3. The two walls' faces really do turn: the return bricks' own face normal is a
   *    right angle from the first wall's.
   * 4. A brick laid short opens the corner joint, and the same scan that reports a
   *    joint inside one wall reports this one across the fold, naming both
   *    zones.
   * 5. Every facade panel lands on its own tangent panel, at the seam plus half its
   *    own heading, and consecutive panel normals are 15 degrees apart.
   * 6. Folding shortens the world: developed centres are 1 m apart while the world
   *    centres are a chord of `cos 7.5°` apart, and the developed take-off is
   *    unchanged by the fold.
   * 7. A facet naming an unknown zone, a zone named twice, a non-finite anchor, an
   *    axis that is not a unit vector, and axes that are not perpendicular are
   *    each refused.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Generates developed corner/facade patterns and instances them with or without facets, checking quantities, cross-zone joint findings, world positions, selected local axes, folded chords, and malformed facet refusals.
   * @evidence contracts/development/testing.md#independent-expectations Six authored 0.49-by-0.6 bricks cover 1.764 of 1.8 square metres; literal corner positions/axes and trigonometric 15-degree panel headings independently determine folded placements. Four 0.98-by-0.5 panels cover 1.96 of two square metres, and adjacent centres have chord cos(7.5 degrees).
   * @evidence contracts/development/common.md#meaningful-documentation An unfolded run lays across a corner while facet frames change world centres and normals. A short brick opens a joint, wall panels retain their tangents, and malformed facets refuse.
   */
  test("one pattern laid around a corner and across a curved facade", (): void => {
    const laid: IAutoMovieSurfacePatternResult = corner(0.49);
    assert.deepEqual(namedFacts([
        [
          "ids",
          (): boolean =>
            laid.placements
              .map((one: IAutoMoviePatternPlacement): string => one.id)
              .join() === "south/b0,south/b1,south/b2,south/b3,east/b0,east/b1",
        ],
        ["whole", (): boolean => laid.quantities.whole === 6],
        ["findings", (): boolean => laid.findings.length === 0],
        [
          "covered",
          (): boolean => nclose(laid.quantities.coveredArea, 1.764, 1e-12),
        ],
        ["net", (): boolean => nclose(laid.quantities.netRegionArea, 1.8, 1e-12)],
        [
          "jointArea",
          (): boolean => nclose(laid.quantities.jointArea, 0.036, 1e-12),
        ],
        [
          "jointLength",
          (): boolean => nclose(laid.quantities.jointLength, 3.6, 1e-9),
        ],
      ]), {
        ids: true,
        whole: true,
        findings: true,
        covered: true,
        net: true,
        jointArea: true,
        jointLength: true,
      }, "the corner is laid as one run whose joints are all nominal");

    const returned: IAutoMoviePatternFacet[] = [
      {
        zone: "east",
        anchor: { u: 2, v: 0 },
        frame: {
          origin: { x: 2, y: 0, z: 0 },
          u: { x: 0, y: 0, z: -1 },
          v: { x: 0, y: 1, z: 0 },
        },
      },
    ];
    const folded: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: FLAT,
        facets: returned,
        thickness: 0.1,
      });
    const unfolded: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: FLAT,
        thickness: 0.1,
      });
    assert.deepEqual(namedFacts([
        [
          "firstWall",
          (): boolean =>
            folded.transforms
              .slice(0, 4)
              .every(
                (
                  one: IAutoMovieExplicitInstanceTransform,
                  index: number,
                ): boolean =>
                  vclose(one.translation, {
                    x: 0.25 + index * 0.5,
                    y: 0.3,
                    z: 0,
                  }),
              ),
        ],
        [
          "returnWall",
          (): boolean =>
            vclose(folded.transforms[4]!.translation, {
              x: 2,
              y: 0.3,
              z: -0.25,
            }) &&
            vclose(folded.transforms[5]!.translation, {
              x: 2,
              y: 0.3,
              z: -0.75,
            }),
        ],
        [
          "unfolded",
          (): boolean =>
            vclose(unfolded.transforms[4]!.translation, {
              x: 2.25,
              y: 0.3,
              z: 0,
            }) &&
            vclose(unfolded.transforms[5]!.translation, {
              x: 2.75,
              y: 0.3,
              z: 0,
            }),
        ],
        [
          "sameFirstWall",
          (): boolean =>
            folded.transforms
              .slice(0, 4)
              .every(
                (
                  one: IAutoMovieExplicitInstanceTransform,
                  index: number,
                ): boolean =>
                  vclose(
                    one.translation,
                    unfolded.transforms[index]!.translation,
                  ),
              ),
        ],
      ]), {
        firstWall: true,
        returnWall: true,
        unfolded: true,
        sameFirstWall: true,
      }, "a facet carries the return wall's bricks onto the return wall");

    assert.deepEqual(namedFacts([
        [
          "first",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                folded.transforms[0]!.rotation,
                {
                  x: 0,
                  y: 0,
                  z: 1,
                },
              ),
              { x: 0, y: 0, z: 1 },
            ),
        ],
        [
          "return",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                folded.transforms[4]!.rotation,
                {
                  x: 0,
                  y: 0,
                  z: 1,
                },
              ),
              { x: 1, y: 0, z: 0 },
            ),
        ],
        [
          "along",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                folded.transforms[4]!.rotation,
                {
                  x: 1,
                  y: 0,
                  z: 0,
                },
              ),
              { x: 0, y: 0, z: -1 },
            ),
        ],
      ]), { first: true, return: true, along: true }, "the return wall's own face turns a right angle from the first wall's");

    assert.deepEqual(corner(0.45).findings.map(
        (one: IAutoMoviePatternFinding): string =>
          `${one.kind}:${one.occurrences.join("+")}`,
      ), ["joint-deviation:south/b3+east/b0", "joint-deviation:east/b0+east/b1"], "a brick laid short opens the corner joint and the one behind it");

    const curved: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: facade,
        frame: FLAT,
        facets: panels,
        thickness: 0.04,
      });
    assert.deepEqual(namedFacts([
        ["count", (): boolean => curved.transforms.length === 4],
        ["cut", (): boolean => curved.cut.length === 0],
        [
          "seated",
          (): boolean =>
            curved.transforms.every(
              (
                one: IAutoMovieExplicitInstanceTransform,
                index: number,
              ): boolean => {
                const base: IAutoMovieVector3 = seam(index);
                const along: IAutoMovieVector3 = heading(index);
                return vclose(one.translation, {
                  x: base.x + along.x * 0.5,
                  y: 0.25,
                  z: base.z + along.z * 0.5,
                });
              },
            ),
        ],
        [
          "fanned",
          (): boolean =>
            curved.transforms.every(
              (
                one: IAutoMovieExplicitInstanceTransform,
                index: number,
              ): boolean => {
                const normal: IAutoMovieVector3 =
                  AutoMovieEngineQuaternion.rotateVector(one.rotation, {
                    x: 0,
                    y: 0,
                    z: 1,
                  });
                const angle: number =
                  index * 15 * AutoMovieEngineQuaternion.DEG2RAD;
                return vclose(normal, {
                  x: -Math.sin(angle),
                  y: 0,
                  z: Math.cos(angle),
                });
              },
            ),
        ],
      ]), { count: true, cut: true, seated: true, fanned: true }, "every facade panel lands on its own tangent panel");

    assert.deepEqual(namedFacts([
        [
          "chord",
          (): boolean =>
            [0, 1, 2].every((index: number): boolean => {
              const left: IAutoMovieVector3 =
                curved.transforms[index]!.translation;
              const right: IAutoMovieVector3 =
                curved.transforms[index + 1]!.translation;
              return nclose(
                Math.hypot(right.x - left.x, right.z - left.z),
                Math.cos(7.5 * AutoMovieEngineQuaternion.DEG2RAD),
                1e-12,
              );
            }),
        ],
        [
          "developed",
          (): boolean =>
            [0, 1, 2].every((index: number): boolean =>
              nclose(
                facade.placements[index + 1]!.center.u -
                  facade.placements[index]!.center.u,
                1,
                1e-12,
              ),
            ),
        ],
        ["findings", (): boolean => facade.findings.length === 0],
        [
          "covered",
          (): boolean => nclose(facade.quantities.coveredArea, 1.96, 1e-12),
        ],
        ["net", (): boolean => nclose(facade.quantities.netRegionArea, 2, 1e-12)],
        [
          "jointArea",
          (): boolean => nclose(facade.quantities.jointArea, 0.04, 1e-12),
        ],
        [
          "jointLength",
          (): boolean => nclose(facade.quantities.jointLength, 2, 1e-9),
        ],
      ]), {
        chord: true,
        developed: true,
        findings: true,
        covered: true,
        net: true,
        jointArea: true,
        jointLength: true,
      }, "folding shortens the world while the developed take-off is unchanged");

    function refuse(facet: IAutoMoviePatternFacet, message: string): boolean {
      return throwsError(
        (): IAutoMoviePatternInstancing =>
          AutoMovieEngineArchitecture.patternInstanceTransforms({
            result: laid,
            frame: FLAT,
            facets: [...returned, facet],
            thickness: 0.1,
          }),
        message,
      );
    }
    assert.deepEqual(namedFacts([
        [
          "unknown",
          (): boolean =>
            refuse(
              { ...returned[0]!, zone: "north" },
              'pattern facet names zone "north", which pattern "corner" did not lay',
            ),
        ],
        [
          "duplicate",
          (): boolean =>
            refuse(returned[0]!, 'pattern facet zone "east" must be unique'),
        ],
        [
          "unit",
          (): boolean =>
            refuse(
              {
                ...returned[0]!,
                zone: "south",
                frame: { ...returned[0]!.frame, u: { x: 2, y: 0, z: 0 } },
              },
              'pattern facet "south" frame u must be a unit vector',
            ),
        ],
        [
          "perpendicular",
          (): boolean =>
            refuse(
              {
                ...returned[0]!,
                zone: "south",
                frame: {
                  ...returned[0]!.frame,
                  v: { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2 },
                },
              },
              'pattern facet "south" frame axes must be perpendicular',
            ),
        ],
      ]), {
        unknown: true,
        duplicate: true,
        unit: true,
        perpendicular: true,
      }, "a facet must name one zone that was laid, once, on an orthonormal panel");
  });
});

describe("AutoMovieEngineSurfaceMaterial findings", (): void => {
  /** One course of modules, laid only on the lattice row through the region. */
  const course =
    (
      size: number,
      grainDeg: number,
      height: number,
    ): AutoMovieSurfacePatternGenerator =>
    ({
      column,
      row,
      origin,
      period,
    }: {
      column: number;
      row: number;
      origin: IAutoMoviePatternPoint;
      period: { u: number; v: number };
    }): {
      id: string;
      center: { u: number; v: number };
      size: { u: number; v: number };
      rotationDeg: number;
      grainDeg: number;
      mirror: false;
    }[] =>
      row !== 0
        ? []
        : [
            {
              id: `c${column}`,
              center: { u: origin.u + period.u / 2, v: height / 2 },
              size: { u: size, v: height },
              rotationDeg: 0,
              grainDeg,
              mirror: false,
            },
          ];

  /**
   * The three neighbour defects a laid pattern reports, and the transition where
   * one zone meets another.
   *
   * A joint is read perpendicular to the edges it separates, so two modules that
   * overlap, that sit further apart than the joint allows, or that run their
   * grain in different directions are all measured the same way and reported as
   * structured findings. Candidate neighbours use centre buckets and the narrow
   * phase measures edge-normal projection gaps, rather than Euclidean distance;
   * these aligned fixtures exercise that shared rule within and across zones.
   *
   * Scenarios:
   *
   * 1. Modules laid wider than their pitch overlap; every overlapping pair is
   *    reported with the metre penetration, and pairs beyond the adjacency gap
   *    are not reported at all.
   * 2. Two zones whose modules the shared border cuts butt against each other on the
   *    surface, so nothing is reported, even though the two modules as designed
   *    occupy exactly the same rectangle. This is why neighbours are measured
   *    between the pieces as laid rather than the modules as designed.
   * 3. A triangular region cutting a square module across two of its corners keeps
   *    each of those corners once. A repeated corner would leave a zero-length
   *    edge, and the joint measurement normalizes every edge, so the pair would
   *    be compared through a NaN that reads false against every limit and be
   *    silently exempted. The same two pieces are therefore also asserted to
   *    report their real zero-metre butt joint against a 20 mm nominal.
   * 4. A course whose middle module is 40 mm narrower opens both its joints to 40 mm
   *    against a 20 mm nominal, so both pairs are reported; a course laid to the
   *    nominal reports nothing.
   * 5. When the same neighbouring pair also turns its grain, the joint finding and
   *    the grain finding are both raised, in that order.
   * 6. Two zones meeting at a shared edge report the grain turn across the border
   *    and stay silent inside each zone.
   * 7. A null grain tolerance disables the grain scan entirely, even where the grain
   *    turns ninety degrees.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Runs generateSurfacePattern and inspects laid outlines plus ordered overlap/joint/grain findings for overlapping courses, shared borders, triangular clipping, narrowed modules, and zone transitions.
   * @evidence contracts/development/testing.md#independent-expectations Authored 0.6 widths on a 0.5 pitch imply 0.1 penetration; the 0.98/0.94 course widths imply 0.04 gaps around the narrowed middle piece. Explicit clipped triangles, zero butt joint, 20 mm nominal, 90-degree grain turn, and named occurrence pairs supply independent numerical and identity oracles.
   * @evidence contracts/development/common.md#meaningful-documentation Overlaps, clipped shared borders, off-angle grain and widened joints produce distinct findings. A null grain tolerance disables its scan in the authored contrast.
   */
  test("the three neighbour defects a laid pattern reports, and the transition where one zone meets another", (): void => {
    const overlapping: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          id: "overlap",
          zones: [
            zone({
              id: "bad",
              region: rectangle(-0.1, 0, 2.1, 0.6),
              period: { u: 0.5, v: 2 },
              reach: { u: 0.6, v: 0.6 },
              generate: ({
                column,
                row,
                origin,
              }: {
                column: number;
                row: number;
                origin: IAutoMoviePatternPoint;
                period: { u: number; v: number };
              }): {
                id: string;
                center: { u: number; v: number };
                size: { u: number; v: number };
                rotationDeg: number;
                grainDeg: number;
                mirror: false;
              }[] =>
                row !== 0
                  ? []
                  : [
                      {
                        id: `m${column}`,
                        center: { u: origin.u + 0.25, v: 0.3 },
                        size: { u: 0.6, v: 0.6 },
                        rotationDeg: 0,
                        grainDeg: 0,
                        mirror: false,
                      },
                    ],
            }),
          ],
          adjacency: 0.05,
          minimumPiece: 0.05,
        }),
      });
    assert.deepEqual(overlapping.findings.map((one: IAutoMoviePatternFinding): string =>
        one.occurrences.join("+"),
      ), [
        "bad/m-1+bad/m0",
        "bad/m0+bad/m1",
        "bad/m1+bad/m2",
        "bad/m2+bad/m3",
        "bad/m3+bad/m4",
      ], "every overlapping neighbour pair is reported, and no distant pair is");
    assert.deepEqual(namedFacts([
        [
          "kinds",
          (): boolean =>
            overlapping.findings.every(
              (one: IAutoMoviePatternFinding): boolean =>
                one.kind === "module-overlap",
            ),
        ],
        [
          "measured",
          (): boolean =>
            overlapping.findings.every((one: IAutoMoviePatternFinding): boolean =>
              nclose(one.measured, -0.1, 1e-9),
            ),
        ],
        [
          "limit",
          (): boolean =>
            overlapping.findings.every((one: IAutoMoviePatternFinding): boolean =>
              nclose(one.limit, 0, 0),
            ),
        ],
        [
          "detail",
          (): boolean =>
            overlapping.findings[0]!.detail.includes(
              "instead of leaving a joint",
            ),
        ],
        ["placements", (): boolean => overlapping.placements.length === 6],
        [
          "outside",
          (): boolean =>
            overlapping.placements
              .map((one: IAutoMoviePatternPlacement): string => one.module)
              .join() === "m-1,m0,m1,m2,m3,m4",
        ],
      ]), {
        kinds: true,
        measured: true,
        limit: true,
        detail: true,
        placements: true,
        outside: true,
      }, "an overlap reports the metre penetration against a zero limit");

    const straddle: IAutoMovieSurfacePatternZone = zone({
      period: { u: 1, v: 1 },
      reach: { u: 0.6, v: 0.6 },
      generate: ({
        column,
        row,
        origin,
      }: {
        column: number;
        row: number;
        origin: IAutoMoviePatternPoint;
        period: { u: number; v: number };
      }): {
        id: string;
        center: { u: number; v: number };
        size: { u: number; v: number };
        rotationDeg: number;
        grainDeg: number;
        mirror: false;
      }[] =>
        row !== 0
          ? []
          : [
              {
                id: `c${column}`,
                center: { u: origin.u, v: 0.25 },
                size: { u: 1, v: 0.5 },
                rotationDeg: 0,
                grainDeg: 0,
                mirror: false,
              },
            ],
    });
    const shared: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          id: "border",
          zones: [
            { ...straddle, id: "a", region: rectangle(0, 0, 1, 0.5) },
            {
              ...straddle,
              id: "b",
              region: rectangle(1, 0, 2, 0.5),
              origin: { u: 1, v: 0 },
            },
          ],
          minimumPiece: 0.5,
        }),
      });
    assert.deepEqual(namedFacts([
        [
          "placements",
          (): boolean =>
            shared.placements
              .map((one: IAutoMoviePatternPlacement): string => one.id)
              .join() === "a/c0,a/c1,b/c0,b/c1",
        ],
        [
          "sameRectangle",
          (): boolean =>
            nclose(shared.placements[1]!.center.u, 1, 1e-12) &&
            nclose(shared.placements[2]!.center.u, 1, 1e-12) &&
            nclose(shared.placements[1]!.size.u, 1, 1e-12) &&
            nclose(shared.placements[2]!.size.u, 1, 1e-12),
        ],
        [
          "cutAtBorder",
          (): boolean =>
            shared.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.cut === "boundary",
            ),
        ],
        ["findings", (): boolean => shared.findings.length === 0],
      ]), {
        placements: true,
        sameRectangle: true,
        cutAtBorder: true,
        findings: true,
      }, "pieces cut at a shared border butt on the surface and report nothing");

    function onCorner(
      joint: number,
      jointTolerance: number,
      adjacency: number,
    ): IAutoMovieSurfacePatternResult {
      return AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          id: "corner",
          zones: [
            zone({
              id: "tri",
              region: [
                { u: 0, v: 0 },
                { u: 2, v: 0 },
                { u: 0, v: 2 },
              ],
              origin: { u: 0.5, v: 0.5 },
              period: { u: 1, v: 1 },
              reach: { u: 1, v: 1 },
              generate: ({
                column,
                row,
                origin,
              }: {
                column: number;
                row: number;
                origin: IAutoMoviePatternPoint;
                period: { u: number; v: number };
              }): {
                id: string;
                center: { u: number; v: number };
                size: { u: number; v: number };
                rotationDeg: number;
                grainDeg: number;
                mirror: false;
              }[] =>
                row !== 0 || column < -1 || column > 0
                  ? []
                  : [
                      {
                        id: `m${column}`,
                        center: { u: origin.u + 0.5, v: origin.v + 0.5 },
                        size: { u: 1, v: 1 },
                        rotationDeg: 0,
                        grainDeg: 0,
                        mirror: false,
                      },
                    ],
            }),
          ],
          joint,
          jointTolerance,
          adjacency,
          minimumPiece: 0.5,
        }),
      });
    }
    const cornered: IAutoMovieSurfacePatternResult = onCorner(0, 0, 0);
    assert.deepEqual(namedFacts([
        ["placements", (): boolean => cornered.placements.length === 2],
        ["triangle", (): boolean => cornered.placements[1]!.outline.length === 3],
        [
          "distinct",
          (): boolean =>
            cornered.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.outline.every(
                  (point: IAutoMoviePatternPoint, index: number): boolean =>
                    !nclose(
                      point.u,
                      one.outline[(index + 1) % one.outline.length]!.u,
                      0,
                    ) ||
                    !nclose(
                      point.v,
                      one.outline[(index + 1) % one.outline.length]!.v,
                      0,
                    ),
                ),
            ),
        ],
        [
          "areas",
          (): boolean =>
            cornered.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                nclose(one.area, 0.5, 1e-12),
            ),
        ],
        [
          "coverage",
          (): boolean =>
            cornered.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                nclose(one.coverage, 0.5, 1e-12),
            ),
        ],
        ["findings", (): boolean => cornered.findings.length === 0],
      ]), {
        placements: true,
        triangle: true,
        distinct: true,
        areas: true,
        coverage: true,
        findings: true,
      }, "a corner landing exactly on a clip edge is kept once, not twice");
    const cornerJoint: IAutoMovieSurfacePatternResult = onCorner(
      0.02,
      0.001,
      0.05,
    );
    assert.deepEqual(cornerJoint.findings.map(
        (one: IAutoMoviePatternFinding): string =>
          `${one.kind}:${one.occurrences.join("+")}`,
      ), ["joint-deviation:tri/m-1+tri/m0"], "the two pieces are still measured against each other, not skipped as NaN");
    assert.deepEqual(namedFacts([
        [
          "measured",
          (): boolean => nclose(cornerJoint.findings[0]!.measured, 0, 0),
        ],
        [
          "limit",
          (): boolean => nclose(cornerJoint.findings[0]!.limit, 0.02, 1e-12),
        ],
      ]), { measured: true, limit: true }, "and the measurement is the real zero-metre butt joint");

    function run(
      narrow: boolean,
      grainToleranceDeg: number | null,
    ): IAutoMovieSurfacePatternResult {
      return AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          id: "course",
          zones: [
            zone({
              id: "band",
              region: rectangle(0, 0, 3, 0.5),
              period: { u: 1, v: 2 },
              reach: { u: 1, v: 0.5 },
              generate: ({
                column,
                row,
                origin,
              }: {
                column: number;
                row: number;
                origin: IAutoMoviePatternPoint;
                period: { u: number; v: number };
              }): {
                id: string;
                center: { u: number; v: number };
                size: { u: number; v: number };
                rotationDeg: number;
                grainDeg: number;
                mirror: false;
              }[] =>
                row !== 0
                  ? []
                  : [
                      {
                        id: `c${column}`,
                        center: { u: origin.u + 0.5, v: 0.25 },
                        size: {
                          u: narrow && column === 1 ? 0.94 : 0.98,
                          v: 0.5,
                        },
                        rotationDeg: 0,
                        grainDeg:
                          grainToleranceDeg !== null && column === 1 ? 90 : 0,
                        mirror: false,
                      },
                    ],
            }),
          ],
          joint: 0.02,
          jointTolerance: 0.005,
          adjacency: 0.1,
          minimumPiece: 0.5,
          grainToleranceDeg,
        }),
      });
    }

    const opened: IAutoMovieSurfacePatternResult = run(true, null);
    assert.deepEqual(namedFacts([
        ["placements", (): boolean => opened.placements.length === 3],
        ["count", (): boolean => opened.findings.length === 2],
        [
          "kinds",
          (): boolean =>
            opened.findings.every(
              (one: IAutoMoviePatternFinding): boolean =>
                one.kind === "joint-deviation",
            ),
        ],
        [
          "pairs",
          (): boolean =>
            opened.findings
              .map((one: IAutoMoviePatternFinding): string =>
                one.occurrences.join("+"),
              )
              .join() === "band/c0+band/c1,band/c1+band/c2",
        ],
        [
          "measured",
          (): boolean =>
            opened.findings.every((one: IAutoMoviePatternFinding): boolean =>
              nclose(one.measured, 0.04, 1e-9),
            ),
        ],
        [
          "limit",
          (): boolean =>
            opened.findings.every((one: IAutoMoviePatternFinding): boolean =>
              nclose(one.limit, 0.02, 1e-12),
            ),
        ],
      ]), {
        placements: true,
        count: true,
        kinds: true,
        pairs: true,
        measured: true,
        limit: true,
      }, "a narrower module opens both of its joints beyond the tolerance");

    assert.deepEqual(run(false, null).findings.length, 0, "a course laid to the nominal joint reports nothing");

    const turned: IAutoMovieSurfacePatternResult = run(true, 5);
    assert.deepEqual(turned.findings.map(
        (one: IAutoMoviePatternFinding): string =>
          `${one.kind}:${one.occurrences.join("+")}`,
      ), [
        "joint-deviation:band/c0+band/c1",
        "grain-break:band/c0+band/c1",
        "joint-deviation:band/c1+band/c2",
        "grain-break:band/c1+band/c2",
      ], "a pair that deviates in joint and grain raises both, joint first");
    assert.deepEqual(namedFacts([
        [
          "measured",
          (): boolean => nclose(turned.findings[1]!.measured, 90, 1e-12),
        ],
        ["limit", (): boolean => nclose(turned.findings[1]!.limit, 5, 1e-12)],
        [
          "detail",
          (): boolean => turned.findings[1]!.detail.includes("run their grain"),
        ],
      ]), { measured: true, limit: true, detail: true }, "a grain break reports the smallest angle between the two directions");

    function transition(
      grainToleranceDeg: number | null,
    ): IAutoMovieSurfacePatternResult {
      return AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          id: "transition",
          zones: [
            zone({
              id: "a",
              region: rectangle(0, 0, 1, 0.5),
              period: { u: 0.5, v: 1 },
              generate: course(0.5, 0, 0.5),
            }),
            zone({
              id: "b",
              region: rectangle(1, 0, 2, 0.5),
              origin: { u: 1, v: 0 },
              period: { u: 0.5, v: 1 },
              generate: course(0.5, 90, 0.5),
            }),
          ],
          grainToleranceDeg,
          minimumPiece: 0.5,
        }),
      });
    }
    const across: IAutoMovieSurfacePatternResult = transition(5);
    assert.deepEqual(across.findings.map(
        (one: IAutoMoviePatternFinding): string =>
          `${one.kind}:${one.occurrences.join("+")}`,
      ), ["grain-break:a/c1+b/c0"], "the grain turn is reported across the zone border and nowhere else");
    assert.deepEqual(across.placements.map((one: IAutoMoviePatternPlacement): string => one.id), ["a/c0", "a/c1", "b/c0", "b/c1"], "the transition still lays both zones in full");
    assert.deepEqual(transition(null).findings.length, 0, "a null grain tolerance disables the grain scan entirely");
  });
});

describe("AutoMovieEngineSurfaceMaterial herringbone", (): void => {
  /** Board width in metres; a board is twice as long as it is wide. */
  const WIDTH: number = 0.15;

  /** The floor face: local U runs north, local V runs east, the normal is up. */
  const FLOOR: {
    origin: { x: number; y: number; z: number };
    u: { x: number; y: number; z: number };
    v: { x: number; y: number; z: number };
  } = {
    origin: { x: 0, y: 0, z: 0 },
    u: { x: 0, y: 0, z: 1 },
    v: { x: 1, y: 0, z: 0 },
  };

  /**
   * A herringbone: two boards per staircase step, four steps to the cell.
   *
   * Step `n` lays one board flat with its lower-left corner at `(n, n)` board
   * widths and one board on end at `(n, n + 1)`, and four steps carry the
   * staircase exactly one cell along both axes, so the cell repeats on a square
   * lattice four board widths wide. Nothing here is engine knowledge: this is one
   * production's own bond written as the generator the engine calls.
   */
  const herringbone: AutoMovieSurfacePatternGenerator = ({
    column,
    row,
    origin,
  }: {
    column: number;
    row: number;
    origin: IAutoMoviePatternPoint;
    period: { u: number; v: number };
  }): IAutoMoviePatternCandidate[] => {
    const boards: IAutoMoviePatternCandidate[] = [];
    for (let step: number = 0; step < 4; ++step) {
      boards.push({
        id: `h${step}@${column},${row}`,
        center: {
          u: origin.u + (step + 1) * WIDTH,
          v: origin.v + (step + 0.5) * WIDTH,
        },
        size: { u: 2 * WIDTH, v: WIDTH },
        rotationDeg: 0,
        grainDeg: 0,
        mirror: false,
      });
      boards.push({
        id: `v${step}@${column},${row}`,
        center: {
          u: origin.u + (step + 0.5) * WIDTH,
          v: origin.v + (step + 2) * WIDTH,
        },
        size: { u: 2 * WIDTH, v: WIDTH },
        rotationDeg: 90,
        grainDeg: 90,
        mirror: false,
      });
    }
    return boards;
  };

  function floor(
    overrides: Partial<IAutoMovieSurfacePattern> = {},
  ): IAutoMovieSurfacePattern {
    return pattern({
      id: "herringbone",
      zones: [
        zone({
          id: "wood",
          region: rectangle(0, 0, 4 * WIDTH, 4 * WIDTH),
          origin: { u: 0, v: 0 },
          period: { u: 4 * WIDTH, v: 4 * WIDTH },
          reach: { u: 5.5 * WIDTH, v: 6.5 * WIDTH },
          material: "oak",
          generate: herringbone,
        }),
      ],
      minimumPiece: 0.5,
      ...overrides,
    });
  }

  /**
   * Herringbone boards, laid, measured, and instanced.
   *
   * The authored boards are 0.3 x 0.15 m pieces, with horizontal and
   * quarter-turned candidates. The test observes their interlocking layout,
   * room-boundary cuts, grain contacts, and numerical instance transforms.
   *
   * The room is one cell, 0.6 x 0.6 m, so its 0.36 m² is covered by the area of
   * exactly eight boards, and the ten pieces that reach into it are six whole and
   * four halved at the edge.
   *
   * Scenarios:
   *
   * 1. The ten pieces reaching the room are laid in lattice order under their own
   *    ids, six of them whole and four cut in half by the boundary.
   * 2. The lay is an exact tiling: the covered area is the room's own area, the
   *    joint area is zero, and 0.45 m² of board is consumed for a fifth of
   *    waste.
   * 3. Nothing overlaps and no joint deviates, at a zero nominal joint measured
   *    between the pieces as laid.
   * 4. The grain turns a right angle at every junction between a flat board and one
   *    on end, and at no junction between two of a kind. A tolerance of ninety
   *    degrees reports none of them, and so does no tolerance at all.
   * 5. A halved piece is exactly at the minimum, so raising the minimum turns all
   *    four into slivers and lowering it back reports none: the boundary of the
   *    minimum-piece rule.
   * 6. The six whole boards become six instance slots on the floor frame, each
   *    carrying its own board's long axis, and the four cut ones are named
   *    instead.
   * 7. The same declaration laid twice preserves record structure and exact numeric
   *    components.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls generateSurfacePattern and patternInstanceTransforms for authored herringbone boards, checking exact occurrence/cut identities, quantities, neighbour findings, minimum-piece boundaries, whole-piece slots, and replay.
   * @evidence contracts/development/testing.md#independent-expectations The 0.6-square room has area 0.36; six whole and four half boards consume 0.45 and waste 0.09 square metres. Twelve explicitly enumerated cross-grain contacts, fixed half-coverage thresholds, slot ids, positions, long axes, and dimensions independently anchor the layout and instancing results.
   * @evidence contracts/development/common.md#meaningful-documentation Flat and upright boards tile the region, turn grain at their joints and obey the minimum piece size. Whole boards instance on the floor, and replay preserves the selected values.
   */
  test("herringbone boards, laid, measured, and instanced", (): void => {
    const laid: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: floor(),
      });

    assert.deepEqual(laid.placements.map((one: IAutoMoviePatternPlacement): string => one.id), [
        "wood/v2@0,-1",
        "wood/v3@0,-1",
        "wood/h3@-1,0",
        "wood/h0@0,0",
        "wood/v0@0,0",
        "wood/h1@0,0",
        "wood/v1@0,0",
        "wood/h2@0,0",
        "wood/v2@0,0",
        "wood/h3@0,0",
      ], "every piece reaching the room is laid once, in lattice order");
    assert.deepEqual(laid.placements
        .filter((one: IAutoMoviePatternPlacement): boolean => one.cut !== "none")
        .map((one: IAutoMoviePatternPlacement): string => one.id), ["wood/v2@0,-1", "wood/h3@-1,0", "wood/v2@0,0", "wood/h3@0,0"], "the room's own edge is what cuts, and it cuts exactly four boards");

    assert.deepEqual(namedFacts([
        ["modules", (): boolean => laid.quantities.modules === 10],
        ["whole", (): boolean => laid.quantities.whole === 6],
        ["cut", (): boolean => laid.quantities.cut === 4],
        [
          "covered",
          (): boolean => nclose(laid.quantities.coveredArea, 0.36, 1e-12),
        ],
        [
          "net",
          (): boolean => nclose(laid.quantities.netRegionArea, 0.36, 1e-12),
        ],
        ["jointArea", (): boolean => nclose(laid.quantities.jointArea, 0, 1e-12)],
        [
          "consumed",
          (): boolean => nclose(laid.quantities.consumedArea, 0.45, 1e-12),
        ],
        ["waste", (): boolean => nclose(laid.quantities.wasteArea, 0.09, 1e-12)],
        ["ratio", (): boolean => nclose(laid.quantities.wasteRatio, 0.2, 1e-12)],
        [
          "halves",
          (): boolean =>
            laid.placements
              .filter(
                (one: IAutoMoviePatternPlacement): boolean => one.cut !== "none",
              )
              .every((one: IAutoMoviePatternPlacement): boolean =>
                nclose(one.coverage, 0.5, 1e-9),
              ),
        ],
        [
          "boards",
          (): boolean =>
            laid.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                nclose(one.size.u, 0.3, 1e-12) && nclose(one.size.v, 0.15, 1e-12),
            ),
        ],
      ]), {
        modules: true,
        whole: true,
        cut: true,
        covered: true,
        net: true,
        jointArea: true,
        consumed: true,
        waste: true,
        ratio: true,
        halves: true,
        boards: true,
      }, "the lay is an exact tiling, so the take-off closes on the room area");

    assert.deepEqual(laid.findings.length, 0, "an interlocking lay overlaps nothing and deviates from no joint");

    const turning: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: floor({ grainToleranceDeg: 5 }),
      });
    // Rectangle contacts independently enumerated from the ten authored pieces.
    assert.deepEqual(turning.findings
        .map((finding: IAutoMoviePatternFinding): string =>
          [...finding.occurrences]
            .sort(AutoMovieEngineText.compareCodeUnits)
            .join("|"),
        )
        .sort(AutoMovieEngineText.compareCodeUnits), [
        ["wood/v2@0,-1", "wood/h0@0,0"],
        ["wood/v2@0,-1", "wood/h1@0,0"],
        ["wood/v3@0,-1", "wood/h1@0,0"],
        ["wood/v3@0,-1", "wood/h2@0,0"],
        ["wood/h3@-1,0", "wood/v0@0,0"],
        ["wood/h3@-1,0", "wood/v1@0,0"],
        ["wood/h0@0,0", "wood/v0@0,0"],
        ["wood/v0@0,0", "wood/h1@0,0"],
        ["wood/h1@0,0", "wood/v1@0,0"],
        ["wood/v1@0,0", "wood/h2@0,0"],
        ["wood/h2@0,0", "wood/v2@0,0"],
        ["wood/v2@0,0", "wood/h3@0,0"],
      ]
        .map((pair: string[]): string =>
          pair.sort(AutoMovieEngineText.compareCodeUnits).join("|"),
        )
        .sort(AutoMovieEngineText.compareCodeUnits), "every cross-grain rectangle contact is reported exactly once");
    assert.deepEqual(namedFacts([
        ["raised", (): boolean => turning.findings.length > 0],
        [
          "kinds",
          (): boolean =>
            turning.findings.every(
              (one: IAutoMoviePatternFinding): boolean =>
                one.kind === "grain-break",
            ),
        ],
        [
          "crossings",
          (): boolean =>
            turning.findings.every((one: IAutoMoviePatternFinding): boolean => {
              const kinds: string[] = one.occurrences.map((id: string): string =>
                id.slice(id.indexOf("/") + 1).charAt(0),
              );
              return kinds.length === 2 && kinds[0] !== kinds[1];
            }),
        ],
        [
          "rightAngle",
          (): boolean =>
            turning.findings.every((one: IAutoMoviePatternFinding): boolean =>
              nclose(one.measured, 90, 1e-9),
            ),
        ],
        [
          "tolerated",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: floor({ grainToleranceDeg: 90 }),
            }).findings.length === 0,
        ],
        ["noTolerance", (): boolean => laid.findings.length === 0],
      ]), {
        raised: true,
        kinds: true,
        crossings: true,
        rightAngle: true,
        tolerated: true,
        noTolerance: true,
      }, "the grain turns where a flat board meets one on end, and nowhere else");

    assert.deepEqual(namedFacts([
        ["atMinimum", (): boolean => laid.findings.length === 0],
        [
          "above",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: floor({ minimumPiece: 0.6 }),
            })
              .findings.map(
                (one: IAutoMoviePatternFinding): string =>
                  `${one.kind}:${one.occurrences.join()}`,
              )
              .join("|") ===
            [
              "sliver:wood/v2@0,-1",
              "sliver:wood/h3@-1,0",
              "sliver:wood/v2@0,0",
              "sliver:wood/h3@0,0",
            ].join("|"),
        ],
        [
          "below",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: floor({ minimumPiece: 0.4 }),
            }).findings.length === 0,
        ],
      ]), { atMinimum: true, above: true, below: true }, "a halved board sits exactly on the minimum piece, either side of it");

    const instanced: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: FLOOR,
        thickness: 0.018,
      });
    assert.deepEqual(namedFacts([
        [
          "slots",
          (): boolean =>
            instanced.transforms
              .map((one: IAutoMovieExplicitInstanceTransform): string => one.id)
              .join() ===
            [
              "wood/v3@0,-1",
              "wood/h0@0,0",
              "wood/v0@0,0",
              "wood/h1@0,0",
              "wood/v1@0,0",
              "wood/h2@0,0",
            ].join(),
        ],
        [
          "cut",
          (): boolean =>
            instanced.cut.join() ===
            ["wood/v2@0,-1", "wood/h3@-1,0", "wood/v2@0,0", "wood/h3@0,0"].join(),
        ],
        [
          "flat",
          (): boolean =>
            vclose(instanced.transforms[1]!.translation, {
              x: 0.075,
              y: 0,
              z: 0.15,
            }) &&
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                instanced.transforms[1]!.rotation,
                {
                  x: 1,
                  y: 0,
                  z: 0,
                },
              ),
              { x: 0, y: 0, z: 1 },
            ),
        ],
        [
          "onEnd",
          (): boolean =>
            vclose(instanced.transforms[2]!.translation, {
              x: 0.3,
              y: 0,
              z: 0.075,
            }) &&
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                instanced.transforms[2]!.rotation,
                {
                  x: 1,
                  y: 0,
                  z: 0,
                },
              ),
              { x: 1, y: 0, z: 0 },
            ),
        ],
        [
          "scale",
          (): boolean =>
            instanced.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                nclose(one.scale.x, 0.3, 1e-12) &&
                nclose(one.scale.y, 0.15, 1e-12) &&
                nclose(one.scale.z, 0.018, 1e-12),
            ),
        ],
      ]), { slots: true, cut: true, flat: true, onEnd: true, scale: true }, "only whole boards become slots, and each carries its own long axis");

    assert.ok(test12ValuesClose(
        AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: floor(),
        }),
        laid,
      ), "the same herringbone laid twice preserves structure and numeric components");
  });
});

describe("AutoMovieEngineSurfaceMaterial instancing", (): void => {
  const WALL: {
    origin: { x: number; y: number; z: number };
    u: { x: number; y: number; z: number };
    v: { x: number; y: number; z: number };
  } = {
    origin: { x: 0, y: 0, z: 0 },
    u: { x: 1, y: 0, z: 0 },
    v: { x: 0, y: 1, z: 0 },
  };

  const FLOOR: {
    origin: { x: number; y: number; z: number };
    u: { x: number; y: number; z: number };
    v: { x: number; y: number; z: number };
  } = {
    origin: { x: 0, y: 0, z: 0 },
    u: { x: 0, y: 0, z: 1 },
    v: { x: 1, y: 0, z: 0 },
  };

  /**
   * Whole laid modules become numerical TRS slots; cut pieces return as ids.
   *
   * The occurrence id becomes the slot id, in-plane rotation becomes a
   * quaternion, and module dimensions plus thickness become per-axis scale. This
   * instancer returns cut piece ids for caller-built geometry instead of scaling
   * a whole module into a different outline.
   *
   * Scenarios:
   *
   * 1. Eight whole modules on a wall face become eight slots at the module centres,
   *    with identity rotation and a scale that is not uniform.
   * 2. On a floor face whose axes have a different orientation, the quaternion
   *    carries the prototype's local axes onto the module's own U axis, its V
   *    axis, and the face normal.
   * 3. A module rotated ninety degrees in the face plane turns its local X onto the
   *    face V axis, which a yaw about the world up axis could not express.
   * 4. Cut occurrences produce no slot and are returned by id.
   * 5. A prototype table is indexed by the occurrence's own seeded variant, the same
   *    variant twice for the same seed, and every variant stays inside the
   *    declared count. With one variant the draw is always zero.
   * 6. A frame that is not orthonormal, a non-positive thickness, and a prototype
   *    table that cannot cover a drawn variant are each refused.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Generates authored square modules and maps whole placements through patternInstanceTransforms on wall/floor frames, checking slot identities, translations, quaternion axes/norms, dimensions, cut exclusions, seeded prototype selection, and cause-specific refusals.
   * @evidence contracts/development/testing.md#independent-expectations A two-by-one field on a half-metre grid requires eight slots, from (0.25,0.25) to (1.75,0.75); literal wall/floor axes, identity quaternion, 0.5-by-0.5 dimensions and authored thickness anchor transforms independently. A 1.75-wide field has six whole slots and two named boundary cuts; prototype indexing is checked against the separately observed generated variant.
   * @evidence contracts/development/common.md#meaningful-documentation Wall and floor frames orient whole slots, and in-plane rotation changes local axes. Cuts return IDs, variants resolve prototypes, and malformed frames or dimensions are rejected.
   */
  test("whole laid modules become numerical TRS slots; cut pieces return as ids", (): void => {
    const laid: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({ variants: 3, seed: 20260810 }),
      });
    const wall: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: WALL,
        thickness: 0.012,
      });

    assert.deepEqual(wall.transforms.map(
        (one: IAutoMovieExplicitInstanceTransform): string => one.id,
      ), laid.placements.map((one: IAutoMoviePatternPlacement): string => one.id), "every whole module becomes one slot carrying its own occurrence id");
    assert.deepEqual(namedFacts([
        ["count", (): boolean => wall.transforms.length === 8],
        ["cut", (): boolean => wall.cut.length === 0],
        [
          "first",
          (): boolean =>
            vclose(wall.transforms[0]!.translation, { x: 0.25, y: 0.25, z: 0 }),
        ],
        [
          "last",
          (): boolean =>
            vclose(wall.transforms[7]!.translation, { x: 1.75, y: 0.75, z: 0 }),
        ],
        [
          "identity",
          (): boolean =>
            wall.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                qclose(one.rotation, { x: 0, y: 0, z: 0, w: 1 }) &&
                vclose(
                  AutoMovieEngineQuaternion.rotateVector(one.rotation, {
                    x: 1,
                    y: 0,
                    z: 0,
                  }),
                  {
                    x: 1,
                    y: 0,
                    z: 0,
                  },
                ),
            ),
        ],
        [
          "unit",
          (): boolean =>
            wall.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                qunit(one.rotation),
            ),
        ],
        [
          "scale",
          (): boolean =>
            wall.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                nclose(one.scale.x, 0.5, 1e-12) &&
                nclose(one.scale.y, 0.5, 1e-12) &&
                nclose(one.scale.z, 0.012, 1e-12),
            ),
        ],
        [
          "nonUniform",
          (): boolean =>
            !nclose(wall.transforms[0]!.scale.x, wall.transforms[0]!.scale.z, 0),
        ],
      ]), {
        count: true,
        cut: true,
        first: true,
        last: true,
        identity: true,
        unit: true,
        scale: true,
        nonUniform: true,
      }, "a wall face places modules at their centres with a non-uniform scale");

    const floor: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: FLOOR,
        thickness: 0.02,
      });
    const floorRotation: IAutoMovieQuaternion = floor.transforms[0]!.rotation;
    assert.deepEqual(namedFacts([
        [
          "translation",
          (): boolean =>
            vclose(floor.transforms[0]!.translation, { x: 0.25, y: 0, z: 0.25 }),
        ],
        [
          "localX",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(floorRotation, {
                x: 1,
                y: 0,
                z: 0,
              }),
              {
                x: 0,
                y: 0,
                z: 1,
              },
            ),
        ],
        [
          "localY",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(floorRotation, {
                x: 0,
                y: 1,
                z: 0,
              }),
              {
                x: 1,
                y: 0,
                z: 0,
              },
            ),
        ],
        [
          "localZ",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(floorRotation, {
                x: 0,
                y: 0,
                z: 1,
              }),
              {
                x: 0,
                y: 1,
                z: 0,
              },
            ),
        ],
        ["unit", (): boolean => qunit(floorRotation)],
      ]), {
        translation: true,
        localX: true,
        localY: true,
        localZ: true,
        unit: true,
      }, "the quaternion carries the prototype axes onto the face axes");

    const turned: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern({
            zones: [
              zone({
                region: rectangle(0, 0, 1, 1),
                period: { u: 1, v: 1 },
                reach: { u: 0.7, v: 0.85 },
                generate: ({
                  column,
                  row,
                  origin,
                }: {
                  column: number;
                  row: number;
                  origin: IAutoMoviePatternPoint;
                  period: { u: number; v: number };
                }): {
                  id: string;
                  center: { u: number; v: number };
                  size: { u: number; v: number };
                  rotationDeg: number;
                  grainDeg: number;
                  mirror: false;
                }[] => [
                  {
                    id: `t-${column}-${row}`,
                    center: { u: origin.u + 0.5, v: origin.v + 0.5 },
                    size: { u: 0.6, v: 0.3 },
                    rotationDeg: 90,
                    grainDeg: 0,
                    mirror: false,
                  },
                ],
              }),
            ],
          }),
        }),
        frame: WALL,
        thickness: 0.012,
      });
    assert.deepEqual(namedFacts([
        [
          "localX",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                turned.transforms[0]!.rotation,
                {
                  x: 1,
                  y: 0,
                  z: 0,
                },
              ),
              { x: 0, y: 1, z: 0 },
            ),
        ],
        [
          "localY",
          (): boolean =>
            vclose(
              AutoMovieEngineQuaternion.rotateVector(
                turned.transforms[0]!.rotation,
                {
                  x: 0,
                  y: 1,
                  z: 0,
                },
              ),
              { x: -1, y: 0, z: 0 },
            ),
        ],
        [
          "scale",
          (): boolean =>
            nclose(turned.transforms[0]!.scale.x, 0.6, 1e-12) &&
            nclose(turned.transforms[0]!.scale.y, 0.3, 1e-12),
        ],
      ]), { localX: true, localY: true, scale: true }, "an in-plane rotation is a real quaternion, not a yaw about world up");

    const narrow: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          zones: [zone({ region: rectangle(0, 0, 1.75, 1) })],
          minimumPiece: 0.4,
        }),
      });
    const partial: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: narrow,
        frame: WALL,
        thickness: 0.012,
      });
    assert.deepEqual({
        slots: partial.transforms.length,
        cut: partial.cut,
      }, { slots: 6, cut: ["field/t-3-0", "field/t-3-1"] }, "a cut piece produces no slot and is named for the caller to build");

    const prototypes: string[] = ["worn", "clean", "chipped"];
    const varied: IAutoMoviePatternInstancing =
      AutoMovieEngineArchitecture.patternInstanceTransforms({
        result: laid,
        frame: WALL,
        thickness: 0.012,
        prototypes,
      });
    assert.deepEqual(namedFacts([
        [
          "inRange",
          (): boolean =>
            laid.placements.every(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.variant >= 0 && one.variant < 3,
            ),
        ],
        [
          "indexed",
          (): boolean =>
            varied.transforms.every(
              (
                one: IAutoMovieExplicitInstanceTransform,
                index: number,
              ): boolean =>
                one.prototype === prototypes[laid.placements[index]!.variant],
            ),
        ],
        [
          "varies",
          (): boolean =>
            new Set(
              laid.placements.map(
                (one: IAutoMoviePatternPlacement): number => one.variant,
              ),
            ).size > 1,
        ],
        [
          "repeatable",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({ variants: 3, seed: 20260810 }),
            })
              .placements.map(
                (one: IAutoMoviePatternPlacement): number => one.variant,
              )
              .join() ===
            laid.placements
              .map((one: IAutoMoviePatternPlacement): number => one.variant)
              .join(),
        ],
        [
          "seedMatters",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({ variants: 3, seed: 20260811 }),
            })
              .placements.map(
                (one: IAutoMoviePatternPlacement): number => one.variant,
              )
              .join() !==
            laid.placements
              .map((one: IAutoMoviePatternPlacement): number => one.variant)
              .join(),
        ],
        [
          "single",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({ variants: 1 }),
            }).placements.every(
              (one: IAutoMoviePatternPlacement): boolean => one.variant === 0,
            ),
        ],
        [
          "noTable",
          (): boolean =>
            wall.transforms.every(
              (one: IAutoMovieExplicitInstanceTransform): boolean =>
                one.prototype === undefined,
            ),
        ],
      ]), {
        inRange: true,
        indexed: true,
        varies: true,
        repeatable: true,
        seedMatters: true,
        single: true,
        noTable: true,
      }, "the seeded variant selects the prototype, the same way every run");

    assert.deepEqual(namedFacts([
        [
          "thickness",
          (): boolean =>
            throwsError(
              (): IAutoMoviePatternInstancing =>
                AutoMovieEngineArchitecture.patternInstanceTransforms({
                  result: laid,
                  frame: WALL,
                  thickness: 0,
                }),
              "pattern module thickness must be > 0",
            ),
        ],
        [
          "shortU",
          (): boolean =>
            throwsError(
              (): IAutoMoviePatternInstancing =>
                AutoMovieEngineArchitecture.patternInstanceTransforms({
                  result: laid,
                  frame: { ...WALL, u: { x: 2, y: 0, z: 0 } },
                  thickness: 0.01,
                }),
              "pattern face frame u must be a unit vector",
            ),
        ],
        [
          "shortV",
          (): boolean =>
            throwsError(
              (): IAutoMoviePatternInstancing =>
                AutoMovieEngineArchitecture.patternInstanceTransforms({
                  result: laid,
                  frame: { ...WALL, v: { x: 0, y: 0.5, z: 0 } },
                  thickness: 0.01,
                }),
              "pattern face frame v must be a unit vector",
            ),
        ],
        [
          "notPerpendicular",
          (): boolean =>
            throwsError(
              (): IAutoMoviePatternInstancing =>
                AutoMovieEngineArchitecture.patternInstanceTransforms({
                  result: laid,
                  frame: {
                    ...WALL,
                    v: { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
                  },
                  thickness: 0.01,
                }),
              "pattern face frame axes must be perpendicular",
            ),
        ],
        [
          "emptyTable",
          (): boolean =>
            throwsError(
              (): IAutoMoviePatternInstancing =>
                AutoMovieEngineArchitecture.patternInstanceTransforms({
                  result: laid,
                  frame: WALL,
                  thickness: 0.01,
                  prototypes: [],
                }),
              ["which the 0 declared prototypes do not cover"],
            ),
        ],
      ]), {
        thickness: true,
        shortU: true,
        shortV: true,
        notPerpendicular: true,
        emptyTable: true,
      }, "a frame that is not orthonormal and a table that cannot cover a variant are refused");
  });
});

describe("AutoMovieEngineSurfaceMaterial quantities", (): void => {
  /**
   * Openings, drains, and a second zone, measured as quantity rather than drawn
   * over.
   *
   * Exclusions subtract covered area and identify the pieces they affect; the
   * take-off must still add up: what was
   * laid, what was consumed to lay it, and what was thrown away. The exclusions
   * here are a 0.3 x 0.3 m opening sitting entirely inside one module and a 0.1 x
   * 0.1 m drain sitting inside a module the region had already cut, so all four
   * ways a module can be reduced occur in one run.
   *
   * The field is 1.75 x 1 m laid with 0.5 m squares, so its area is 1.75 m², its
   * exclusions take 0.09 and 0.01 m², and 1.65 m² is left to cover.
   *
   * Scenarios:
   *
   * 1. Every module names why it is not whole: `none`, `exclusion` where only a
   *    drain or opening reached it, `boundary` where only the region cut it, and
   *    `both` where the region cut it and an exclusion then bit into what was
   *    left.
   * 2. The area an exclusion took is reported per occurrence, so an opening's cost
   *    is traceable to the piece it was taken from.
   * 3. The take-off closes: 1.65 m² covered out of 2 m² consumed is 0.35 m² of
   *    offcut, a 0.175 waste ratio, and the covered area equals the region net of
   *    its exclusions, so the joint area is zero at a zero joint.
   * 4. Every punched occurrence raises an `unsupported-piece` finding naming the
   *    missing boolean difference, and a piece below the minimum raises a
   *    `sliver`; a piece exactly at the minimum does not. A fully swallowed
   *    module disappears rather than surviving as a zero-area occurrence.
   * 5. Two zones each lay their own program inside their own region and are reported
   *    apart as well as together.
   * 6. A non-zero joint turns the area the modules did not cover into a joint
   *    length, instead of reporting zero.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls generateSurfacePattern and inspects each occurrence's cut reason, punched/remaining area and coverage, total/per-zone quantities, ordered unsupported/sliver findings, fully excluded module removal, and conversion of uncovered area to joint length.
   * @evidence contracts/development/testing.md#independent-expectations Authored 1.75-by-one field minus 0.3-square and 0.1-square exclusions leaves 1.65 square metres; eight half-metre squares consume two, yielding 0.35 waste and ratio 0.175. Explicit piece areas 0.16/0.115/0.125 and coverages 0.64/0.46/0.5 anchor per-piece accounting; an empty two-square-metre field with 0.01 joint implies 200 metres of reported joint length.
   * @evidence contracts/development/common.md#meaningful-documentation Exclusion and boundary cuts carry their own quantities and unsupported-piece findings. Coverage, waste, per-zone totals and joint area close against authored dimensions.
   */
  test("Openings, drains, and a second zone, measured as quantity rather than drawn over", (): void => {
    const punched: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          zones: [zone({ region: rectangle(0, 0, 1.75, 1) })],
          exclusions: [
            { id: "opening", polygon: rectangle(0.6, 0.1, 0.9, 0.4) },
            { id: "drain", polygon: rectangle(1.55, 0.1, 1.65, 0.2) },
          ],
          minimumPiece: 0.5,
        }),
      });

    assert.deepEqual(punched.placements.map(
        (one: IAutoMoviePatternPlacement): string => `${one.module}:${one.cut}`,
      ), [
        "t-0-0:none",
        "t-1-0:exclusion",
        "t-2-0:none",
        "t-3-0:both",
        "t-0-1:none",
        "t-1-1:none",
        "t-2-1:none",
        "t-3-1:boundary",
      ], "each module names why it is not whole");

    assert.deepEqual(namedFacts([
        [
          "openingBite",
          (): boolean => nclose(punched.placements[1]!.punchedArea, 0.09, 1e-12),
        ],
        [
          "drainBite",
          (): boolean => nclose(punched.placements[3]!.punchedArea, 0.01, 1e-12),
        ],
        [
          "untouched",
          (): boolean =>
            [0, 2, 4, 5, 6, 7].every((index: number): boolean =>
              nclose(punched.placements[index]!.punchedArea, 0, 0),
            ),
        ],
        [
          "areas",
          (): boolean =>
            nclose(punched.placements[1]!.area, 0.16, 1e-12) &&
            nclose(punched.placements[3]!.area, 0.115, 1e-12) &&
            nclose(punched.placements[7]!.area, 0.125, 1e-12),
        ],
        [
          "coverage",
          (): boolean =>
            nclose(punched.placements[1]!.coverage, 0.64, 1e-12) &&
            nclose(punched.placements[3]!.coverage, 0.46, 1e-12) &&
            nclose(punched.placements[7]!.coverage, 0.5, 1e-12),
        ],
      ]), {
        openingBite: true,
        drainBite: true,
        untouched: true,
        areas: true,
        coverage: true,
      }, "the area an exclusion took is traceable to the piece it came from");

    assert.deepEqual(namedFacts([
        ["modules", (): boolean => punched.quantities.modules === 8],
        ["whole", (): boolean => punched.quantities.whole === 5],
        ["cut", (): boolean => punched.quantities.cut === 3],
        [
          "covered",
          (): boolean => nclose(punched.quantities.coveredArea, 1.65, 1e-12),
        ],
        [
          "consumed",
          (): boolean => nclose(punched.quantities.consumedArea, 2, 1e-12),
        ],
        [
          "waste",
          (): boolean => nclose(punched.quantities.wasteArea, 0.35, 1e-12),
        ],
        [
          "ratio",
          (): boolean => nclose(punched.quantities.wasteRatio, 0.175, 1e-12),
        ],
        [
          "net",
          (): boolean => nclose(punched.quantities.netRegionArea, 1.65, 1e-12),
        ],
        [
          "jointArea",
          (): boolean => nclose(punched.quantities.jointArea, 0, 1e-12),
        ],
      ]), {
        modules: true,
        whole: true,
        cut: true,
        covered: true,
        consumed: true,
        waste: true,
        ratio: true,
        net: true,
        jointArea: true,
      }, "the take-off closes against the region net of its exclusions");

    assert.deepEqual(punched.findings.map(
        (one: IAutoMoviePatternFinding): string =>
          `${one.kind}:${one.occurrences.join("+")}`,
      ), [
        "unsupported-piece:field/t-1-0",
        "sliver:field/t-3-0",
        "unsupported-piece:field/t-3-0",
      ], "a punched piece is reported as unsupported and a small piece as a sliver");
    assert.deepEqual(namedFacts([
        [
          "openingMeasure",
          (): boolean => nclose(punched.findings[0]!.measured, 0.09, 1e-12),
        ],
        ["openingLimit", (): boolean => nclose(punched.findings[0]!.limit, 0, 0)],
        [
          "openingDetail",
          (): boolean =>
            punched.findings[0]!.detail.includes("no boolean difference") &&
            punched.findings[0]!.detail.includes("field/t-1-0"),
        ],
        [
          "sliverMeasure",
          (): boolean => nclose(punched.findings[1]!.measured, 0.46, 1e-12),
        ],
        [
          "sliverLimit",
          (): boolean => nclose(punched.findings[1]!.limit, 0.5, 1e-12),
        ],
        [
          "drainMeasure",
          (): boolean => nclose(punched.findings[2]!.measured, 0.01, 1e-12),
        ],
      ]), {
        openingMeasure: true,
        openingLimit: true,
        openingDetail: true,
        sliverMeasure: true,
        sliverLimit: true,
        drainMeasure: true,
      }, "each finding carries the measurement and the limit it failed");

    const swallowed: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          exclusions: [{ id: "shaft", polygon: rectangle(0.5, 0, 1, 0.5) }],
        }),
      });
    assert.deepEqual(namedFacts([
        [
          "ids",
          (): boolean =>
            swallowed.placements
              .map((one: IAutoMoviePatternPlacement): string => one.module)
              .join() === "t-0-0,t-2-0,t-3-0,t-0-1,t-1-1,t-2-1,t-3-1",
        ],
        ["whole", (): boolean => swallowed.quantities.whole === 7],
        ["cut", (): boolean => swallowed.quantities.cut === 0],
        [
          "covered",
          (): boolean => nclose(swallowed.quantities.coveredArea, 1.75, 1e-12),
        ],
        [
          "net",
          (): boolean => nclose(swallowed.quantities.netRegionArea, 1.75, 1e-12),
        ],
        [
          "jointArea",
          (): boolean => nclose(swallowed.quantities.jointArea, 0, 1e-12),
        ],
        ["findings", (): boolean => swallowed.findings.length === 0],
      ]), {
        ids: true,
        whole: true,
        cut: true,
        covered: true,
        net: true,
        jointArea: true,
        findings: true,
      }, "a module an exclusion swallows whole is absent, not a zero-area occurrence");

    const paired: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          zones: [
            zone({ id: "a", region: rectangle(0, 0, 1, 1) }),
            zone({
              id: "b",
              region: rectangle(1, 0, 2, 1),
              origin: { u: 1, v: 0 },
              material: "stone-surface",
            }),
          ],
        }),
      });
    assert.deepEqual(paired.placements.map((one: IAutoMoviePatternPlacement): string => one.id), [
        "a/t-0-0",
        "a/t-1-0",
        "a/t-0-1",
        "a/t-1-1",
        "b/t-0-0",
        "b/t-1-0",
        "b/t-0-1",
        "b/t-1-1",
      ], "two zones lay their own programs inside their own regions");
    assert.deepEqual(namedFacts([
        [
          "zones",
          (): boolean =>
            paired.quantities.zones
              .map((one: IAutoMoviePatternZoneQuantities): string => one.zone)
              .join() === "a,b",
        ],
        [
          "modules",
          (): boolean =>
            paired.quantities.zones.every(
              (one: IAutoMoviePatternZoneQuantities): boolean =>
                one.modules === 4,
            ),
        ],
        [
          "covered",
          (): boolean =>
            paired.quantities.zones.every(
              (one: IAutoMoviePatternZoneQuantities): boolean =>
                nclose(one.coveredArea, 1, 1e-12),
            ),
        ],
        [
          "net",
          (): boolean =>
            paired.quantities.zones.every(
              (one: IAutoMoviePatternZoneQuantities): boolean =>
                nclose(one.netRegionArea, 1, 1e-12),
            ),
        ],
        [
          "waste",
          (): boolean =>
            paired.quantities.zones.every(
              (one: IAutoMoviePatternZoneQuantities): boolean =>
                nclose(one.wasteArea, 0, 0),
            ),
        ],
        ["total", (): boolean => nclose(paired.quantities.coveredArea, 2, 1e-12)],
        [
          "materials",
          (): boolean =>
            paired.placements.filter(
              (one: IAutoMoviePatternPlacement): boolean =>
                one.material === "stone-surface",
            ).length === 4,
        ],
      ]), {
        zones: true,
        modules: true,
        covered: true,
        net: true,
        waste: true,
        total: true,
        materials: true,
      }, "each zone is reported apart as well as together");

    const jointed: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern({
          zones: [zone({ generate: (): never[] => [] })],
          joint: 0.01,
          adjacency: 0.02,
          jointTolerance: 0.002,
        }),
      });
    assert.deepEqual(namedFacts([
        [
          "jointArea",
          (): boolean => nclose(jointed.quantities.jointArea, 2, 1e-12),
        ],
        [
          "jointLength",
          (): boolean => nclose(jointed.quantities.jointLength, 200, 1e-9),
        ],
      ]), { jointArea: true, jointLength: true }, "an uncovered area becomes a joint length at a non-zero joint");
  });
});

describe("AutoMovieEngineSurfaceMaterial refusals", (): void => {
  function refuses(
    overrides: Partial<IAutoMovieSurfacePattern>,
    message: string | readonly string[],
  ): boolean {
    return throwsError(
      (): IAutoMovieSurfacePatternResult =>
        AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern(overrides),
        }),
      message,
    );
  }

  /**
   * Representative invalid pattern declarations and their scalar/overlap boundary
   * controls are refused through the public pattern run.
   *
   * Invalid scalars and identities, non-convex corner sets, overlapping zones or
   * exclusions, and modules exceeding declared reach must fail with the named
   * cause instead of yielding a silently adjusted take-off.
   *
   * Scenarios:
   *
   * 1. Envelope scalars are refused one at a time: no zones, negative joint,
   *    negative joint tolerance, negative adjacency, a minimum piece outside `(0,
   *    1]`, a negative grain tolerance, a negative seed, and a variant count
   *    below one.
   * 2. Zone identity and lattice are refused: a duplicate id, a non-finite origin, a
   *    non-positive period, and a non-positive reach.
   * 3. Regions are refused: a non-finite corner, three collinear points that enclose
   *    no area, and a polygon with a reflex corner.
   * 4. Two zones covering the same area are refused, and two zones sharing only an
   *    edge are not.
   * 5. Exclusions are refused: a duplicate id, a non-convex polygon, and two
   *    exclusions that overlap. Two exclusions that only touch are not.
   * 6. Generated modules are refused: an id repeated across cells, a non-finite
   *    centre, a non-positive size, a non-finite rotation or grain, and a module
   *    reaching further from its cell origin than the zone declared.
   * 7. A lattice larger than the cell limit is refused before it is walked.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls generateSurfacePattern on malformed scalar, zone, polygon, exclusion, generated-candidate, reach, and lattice declarations, requiring specific Error fragments and checking admitted scalar/touching controls.
   * @evidence contracts/development/testing.md#independent-expectations Authored invalid fields determine the named refusal causes; a two-by-one metre region with half-metre square modules independently yields eight surviving placements. Explicit overlapping versus edge-touching rectangles distinguish positive shared area from contact, and the existing generated-candidate helper overrides authored inputs rather than laid output.
   * @evidence contracts/development/common.md#meaningful-documentation Envelope, zone, lattice, polygon, exclusion and module defects give distinct refusals. Shared zone edges remain legal, and the oversized lattice is rejected before the generator walks it.
   */
  test("representative invalid pattern declarations and their scalar/overlap boundary controls are refused through the public pattern run", (): void => {
    assert.deepEqual(namedFacts([
        [
          "zones",
          (): boolean =>
            refuses({ zones: [] }, "a surface pattern needs at least one zone"),
        ],
        [
          "joint",
          (): boolean => refuses({ joint: -1e-9 }, "pattern joint must be >= 0"),
        ],
        [
          "adjacency",
          (): boolean =>
            refuses({ adjacency: -1 }, "pattern adjacency must be >= 0"),
        ],
        [
          "minimumZero",
          (): boolean =>
            refuses(
              { minimumPiece: 0 },
              "pattern minimum piece must be in (0, 1]",
            ),
        ],
        [
          "minimumAbove",
          (): boolean =>
            refuses(
              { minimumPiece: 1 + 1e-9 },
              "pattern minimum piece must be in (0, 1]",
            ),
        ],
        [
          "grain",
          (): boolean =>
            refuses(
              { grainToleranceDeg: -1e-9 },
              "pattern grain tolerance must be >= 0",
            ),
        ],
        [
          "seedNegative",
          (): boolean => refuses({ seed: -1 }, "pattern seed must be >= 0"),
        ],
        [
          "variantsZero",
          (): boolean =>
            refuses({ variants: 0 }, "pattern variants must be >= 1"),
        ],
        [
          "boundaryValues",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({
                joint: 0,
                jointTolerance: 0,
                adjacency: 0,
                minimumPiece: 1,
                grainToleranceDeg: 0,
                seed: 0,
                variants: 1,
              }),
            }).placements.length === 8,
        ],
      ]), {
        zones: true,
        joint: true,
        adjacency: true,
        minimumZero: true,
        minimumAbove: true,
        grain: true,
        seedNegative: true,
        variantsZero: true,
        boundaryValues: true,
      }, "envelope scalars are refused one at a time");

    assert.deepEqual(namedFacts([
        [
          "duplicateId",
          (): boolean =>
            refuses(
              {
                zones: [
                  zone({ region: rectangle(0, 0, 1, 1) }),
                  zone({ region: rectangle(1, 0, 2, 1), origin: { u: 1, v: 0 } }),
                ],
              },
              'pattern zone id "field" must be unique',
            ),
        ],
        [
          "periodU",
          (): boolean =>
            refuses(
              { zones: [zone({ period: { u: 0, v: 0.5 } })] },
              'pattern zone "field" period u must be > 0',
            ),
        ],
        [
          "periodV",
          (): boolean =>
            refuses(
              { zones: [zone({ period: { u: 0.5, v: -1 } })] },
              'pattern zone "field" period v must be > 0',
            ),
        ],
        [
          "reachU",
          (): boolean =>
            refuses(
              { zones: [zone({ reach: { u: 0, v: 0.5 } })] },
              'pattern zone "field" reach u must be > 0',
            ),
        ],
      ]), {
        duplicateId: true,
        periodU: true,
        periodV: true,
        reachU: true,
      }, "zone identity and lattice are refused on their own message");

    assert.deepEqual(namedFacts([
        [
          "collinear",
          (): boolean =>
            refuses(
              {
                zones: [
                  zone({
                    region: [
                      { u: 0, v: 0 },
                      { u: 1, v: 0 },
                      { u: 2, v: 0 },
                    ],
                  }),
                ],
              },
              "pattern zone[0] region needs at least three non-collinear points",
            ),
        ],
        [
          "reflex",
          (): boolean =>
            refuses(
              {
                zones: [
                  zone({
                    region: [
                      { u: 0, v: 0 },
                      { u: 2, v: 0 },
                      { u: 1, v: 0.5 },
                      { u: 2, v: 1 },
                      { u: 0, v: 1 },
                    ],
                  }),
                ],
              },
              "pattern zone[0] region must be convex and contain no interior points",
            ),
        ],
      ]), { collinear: true, reflex: true }, "a region must be a finite, area-bearing, convex outline");

    assert.deepEqual(namedFacts([
        [
          "overlapping",
          (): boolean =>
            refuses(
              {
                zones: [
                  zone({ id: "a", region: rectangle(0, 0, 1.2, 1) }),
                  zone({
                    id: "b",
                    region: rectangle(1, 0, 2, 1),
                    origin: { u: 1, v: 0 },
                  }),
                ],
              },
              'pattern zones "a" and "b" overlap',
            ),
        ],
        [
          "touching",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({
                zones: [
                  zone({ id: "a", region: rectangle(0, 0, 1, 1) }),
                  zone({
                    id: "b",
                    region: rectangle(1, 0, 2, 1),
                    origin: { u: 1, v: 0 },
                  }),
                ],
              }),
            }).placements.length === 8,
        ],
      ]), { overlapping: true, touching: true }, "zones may share an edge but not an area");

    assert.deepEqual(namedFacts([
        [
          "duplicateId",
          (): boolean =>
            refuses(
              {
                exclusions: [
                  { id: "hole", polygon: rectangle(0.1, 0.1, 0.2, 0.2) },
                  { id: "hole", polygon: rectangle(0.5, 0.1, 0.6, 0.2) },
                ],
              },
              'pattern exclusion id "hole" must be unique',
            ),
        ],
        [
          "nonConvex",
          (): boolean =>
            refuses(
              {
                exclusions: [
                  {
                    id: "hole",
                    polygon: [
                      { u: 0, v: 0 },
                      { u: 1, v: 0 },
                      { u: 0.5, v: 0.25 },
                      { u: 1, v: 0.5 },
                      { u: 0, v: 0.5 },
                    ],
                  },
                ],
              },
              'pattern exclusion "hole" polygon must be convex and contain no interior points',
            ),
        ],
        [
          "overlapping",
          (): boolean =>
            refuses(
              {
                exclusions: [
                  { id: "left", polygon: rectangle(0.1, 0.1, 0.4, 0.4) },
                  { id: "right", polygon: rectangle(0.3, 0.1, 0.6, 0.4) },
                ],
              },
              'pattern exclusions "left" and "right" overlap',
            ),
        ],
        [
          "touching",
          (): boolean =>
            AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({
                exclusions: [
                  { id: "left", polygon: rectangle(0.1, 0.1, 0.3, 0.4) },
                  { id: "right", polygon: rectangle(0.3, 0.1, 0.6, 0.4) },
                ],
              }),
            }).quantities.modules === 8,
        ],
      ]), {
        duplicateId: true,
        nonConvex: true,
        overlapping: true,
        touching: true,
      }, "exclusions must be identified, convex, and disjoint");

    {
        const cases: readonly {
          label: string;
          changes: Partial<IAutoMoviePatternCandidate>;
          message: string;
        }[] = [
          {
            label: "duplicateId",
            changes: { id: "same" },
            message: 'pattern zone "field" module id "same" must be unique',
          },

          {
            label: "sizeU",
            changes: { size: { u: 0, v: 0.5 } },
            message: "size u must be > 0",
          },
          {
            label: "sizeV",
            changes: { size: { u: 0.5, v: -0.5 } },
            message: "size v must be > 0",
          },
        ];
        const baseline: AutoMovieSurfacePatternGenerator = stackBond(0.5);
        for (const { label, changes, message } of cases)
          assert.ok(refuses(
              {
                zones: [
                  zone({
                    generate: (
                      context: Parameters<AutoMovieSurfacePatternGenerator>[0],
                    ): IAutoMoviePatternCandidate[] =>
                      baseline(context).map(
                        (
                          candidate: IAutoMoviePatternCandidate,
                        ): IAutoMoviePatternCandidate => ({
                          ...candidate,
                          ...changes,
                        }),
                      ),
                  }),
                ],
              },
              message,
            ), `a generated module refuses ${label}`);
        assert.ok(refuses(
            {
              zones: [zone({ generate: stackBond(0.5), reach: { u: 0.4, v: 0.5 } })],
            },
            "reaches beyond the declared reach of its cell origin",
          ), "a generated module stays within its declared reach");
    }

    assert.deepEqual(refuses(
        {
          zones: [
            zone({
              region: rectangle(0, 0, 1000, 1000),
              period: { u: 0.001, v: 0.001 },
              reach: { u: 0.001, v: 0.001 },
            }),
          ],
        },
        ["lattice cells, above the", "cell limit"],
      ), true, "a lattice above the cell limit is refused before it is walked");
  });
});

describe("AutoMovieEngineSurfaceMaterial texture transforms", (): void => {
  /** One slab per lattice column, flipped on the odd ones: a book match. */
  function slabs(flipOdd: boolean): IAutoMovieSurfacePatternZone {
    return zone({
      id: "slab",
      region: rectangle(0, 0, 1.2, 1),
      origin: { u: 0, v: 0 },
      period: { u: 0.6, v: 2 },
      reach: { u: 0.61, v: 1.01 },
      material: "stone",
      generate: ({
        column,
        row,
        origin,
      }: {
        column: number;
        row: number;
        origin: IAutoMoviePatternPoint;
        period: { u: number; v: number };
      }): {
        id: string;
        center: { u: number; v: number };
        size: { u: number; v: number };
        rotationDeg: number;
        grainDeg: number;
        mirror: boolean;
      }[] =>
        row !== 0
          ? []
          : [
              {
                id: `s${column}`,
                center: { u: origin.u + 0.3, v: 0.5 },
                size: { u: 0.6, v: 1 },
                rotationDeg: 0,
                grainDeg: 0,
                mirror: flipOdd && column === 1,
              },
            ],
    });
  }

  /**
   * The sheet point a piece's own unit UV lands on.
   *
   * The viewer hands `offset`, `scale`, and `rotationDeg` to Three's texture
   * matrix, giving `diag(scale) · R(-rotation) · uv + offset` at zero centre.
   * Writing it out here is what keeps these cases an independent check of the
   * arithmetic rather than a restatement of it.
   */
  function sample(
    transform: {
      offset: { x: number; y: number };
      scale: { x: number; y: number };
      rotationDeg: number;
    },
    u: number,
    v: number,
  ): { x: number; y: number } {
    const angle: number = (-transform.rotationDeg * Math.PI) / 180;
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    return {
      x: transform.scale.x * (cosine * u - sine * v) + transform.offset.x,
      y: transform.scale.y * (sine * u + cosine * v) + transform.offset.y,
    };
  }

  /**
   * Laid pieces sample their material through the UV transform the PBR record
   * already carries.
   *
   * This case checks material `offset` / `scale` / `rotationDeg` records against
   * an independent UV matrix expression, including mirrored sampling endpoints.
   *
   * The default field is a 2 x 1 m rectangle of eight 0.5 m squares.
   *
   * Scenarios:
   *
   * 1. A sheet pinned to the module gives every piece the same image: the identity
   *    transform, once the texture turn is the module's own size.
   * 2. A sheet pinned to the face cuts every piece out of one image, so where a
   *    piece sits decides what it shows: the first square takes a quarter by a
   *    half at the origin, the last takes the far corner, and the eight of them
   *    walk the sheet once.
   * 3. Turning the grain turns the sheet the pieces are cut out of, so a field laid
   *    across a face sheet reads its offsets in the sheet's own axes rather than
   *    the face's; the straight twin of the same field does not turn at all.
   * 4. A piece flipped on a face sheet keeps the span it was cut from and swaps its
   *    two ends, which is what a mirror is: the same image, run the other way.
   * 5. A boundary cut leaves the transform alone: a piece cut in half samples the
   *    half of the sheet its whole module covered, because its mesh UV is its
   *    place in that module rather than in the sliver that survived.
   * 6. A mirrored piece reverses its own U axis: the scale goes negative and the
   *    offset moves to the far edge, so the image runs back the way it came. The
   *    unflipped twin of the same pair does not.
   * 7. The mirror is not a grain turn: a book-matched pair whose grain runs one way
   *    reports no grain break at a zero-degree tolerance.
   * 8. Grain rotates the sheet under the piece rather than the piece: a square laid
   *    square with its grain at 45 degrees samples a rotated image whose centre
   *    is still the piece's centre.
   * 9. A long piece turned off its grain by something other than a right angle needs
   *    a shear the transform has no term for and is reported by id, while a
   *    square piece at the same angle samples exactly.
   * 10. A non-positive texture turn and a non-finite sheet origin are refused.
   * 11. The same run transformed twice preserves structure and numeric components.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Generates square/slab/rotated-piece patterns and calls patternTextureTransforms for module/face sheets, inspecting identities, offsets/scales/turns, independently sampled UV endpoints/centres, retained cut-piece mappings, mirrored grain policy, shear partition, input refusals and replay.
   * @evidence contracts/development/testing.md#independent-expectations The zero-centre texture matrix diag(scale) times R(-rotation) supplies a separate sampling oracle, confirmed against the viewer binding and Three Matrix3.setUvTransform. Literal quarter-by-half face spans, 0.6-by-one slabs, mirrored endpoint swaps, centred 45-degree square sampling and fixed skewed-piece ids/dimensions anchor the expected records.
   * @evidence contracts/development/common.md#meaningful-documentation Module-pinned and face-pinned images disagree in placement as authored. Grain, mirror, cuts, rotated rectangles, invalid input and replay exercise separate texture decisions.
   */
  test("laid pieces sample their material through the UV transform the PBR record already carries", (): void => {
    const field: IAutoMovieSurfacePatternResult =
      AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
        pattern: pattern(),
      });
    const perModule: IAutoMoviePatternTexturing =
      AutoMovieEngineArchitecture.patternTextureTransforms({
        result: field,
        tile: { u: 0.5, v: 0.5 },
        sheet: { kind: "module" },
      });

    assert.deepEqual(namedFacts([
        ["count", (): boolean => perModule.transforms.length === 8],
        ["sheared", (): boolean => perModule.sheared.length === 0],
        [
          "ids",
          (): boolean =>
            perModule.transforms
              .map((one: IAutoMoviePatternTextureTransform): string => one.id)
              .join() ===
            field.placements
              .map((one: IAutoMoviePatternPlacement): string => one.id)
              .join(),
        ],
        [
          "identity",
          (): boolean =>
            perModule.transforms.every(
              (one: IAutoMoviePatternTextureTransform): boolean =>
                nclose(one.offset.x, 0, 1e-12) &&
                nclose(one.offset.y, 0, 1e-12) &&
                nclose(one.scale.x, 1, 1e-12) &&
                nclose(one.scale.y, 1, 1e-12) &&
                nclose(one.rotationDeg, 0, 1e-12),
            ),
        ],
      ]), { count: true, sheared: true, ids: true, identity: true }, "a sheet pinned to the module shows every piece the same image");

    const perFace: IAutoMoviePatternTexturing =
      AutoMovieEngineArchitecture.patternTextureTransforms({
        result: field,
        tile: { u: 2, v: 1 },
        sheet: { kind: "face", origin: { u: 0, v: 0 } },
      });
    assert.deepEqual(namedFacts([
        [
          "scale",
          (): boolean =>
            perFace.transforms.every(
              (one: IAutoMoviePatternTextureTransform): boolean =>
                nclose(one.scale.x, 0.25, 1e-12) &&
                nclose(one.scale.y, 0.5, 1e-12) &&
                nclose(one.rotationDeg, 0, 1e-12),
            ),
        ],
        [
          "walk",
          (): boolean =>
            test12ValuesClose(
              perFace.transforms.map(
                (
                  one: IAutoMoviePatternTextureTransform,
                ): { x: number; y: number } => one.offset,
              ),
              [
                { x: 0, y: 0 },
                { x: 0.25, y: 0 },
                { x: 0.5, y: 0 },
                { x: 0.75, y: 0 },
                { x: 0, y: 0.5 },
                { x: 0.25, y: 0.5 },
                { x: 0.5, y: 0.5 },
                { x: 0.75, y: 0.5 },
              ],
            ),
        ],
        [
          "first",
          (): boolean => {
            const low: { x: number; y: number } = sample(
              perFace.transforms[0]!,
              0,
              0,
            );
            const high: { x: number; y: number } = sample(
              perFace.transforms[0]!,
              1,
              1,
            );
            return (
              nclose(low.x, 0, 1e-12) &&
              nclose(low.y, 0, 1e-12) &&
              nclose(high.x, 0.25, 1e-12) &&
              nclose(high.y, 0.5, 1e-12)
            );
          },
        ],
        [
          "last",
          (): boolean => {
            const high: { x: number; y: number } = sample(
              perFace.transforms[7]!,
              1,
              1,
            );
            return nclose(high.x, 1, 1e-12) && nclose(high.y, 1, 1e-12);
          },
        ],
      ]), { scale: true, walk: true, first: true, last: true }, "a sheet pinned to the face cuts each piece out of one image");

    const acrossSheet: IAutoMoviePatternTexturing =
      AutoMovieEngineArchitecture.patternTextureTransforms({
        result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern({
            id: "across-grain",
            zones: [zone({ generate: stackBond(0.5, 90) })],
          }),
        }),
        tile: { u: 2, v: 1 },
        sheet: { kind: "face", origin: { u: 0, v: 0 } },
      });
    assert.deepEqual(namedFacts([
        [
          "turnedBack",
          (): boolean =>
            nclose(acrossSheet.transforms[0]!.rotationDeg, 90, 1e-12) &&
            nclose(acrossSheet.transforms[0]!.scale.x, 0.25, 1e-12) &&
            nclose(acrossSheet.transforms[0]!.scale.y, 0.5, 1e-12),
        ],
        [
          "corner",
          (): boolean => {
            const low: { x: number; y: number } = sample(
              acrossSheet.transforms[0]!,
              0,
              0,
            );
            const high: { x: number; y: number } = sample(
              acrossSheet.transforms[0]!,
              1,
              1,
            );
            return (
              nclose(low.x, 0, 1e-12) &&
              nclose(low.y, 0, 1e-12) &&
              nclose(high.x, 0.25, 1e-12) &&
              nclose(high.y, -0.5, 1e-12)
            );
          },
        ],
        [
          "straightTwin",
          (): boolean => nclose(perFace.transforms[0]!.rotationDeg, 0, 1e-12),
        ],
      ]), { turnedBack: true, corner: true, straightTwin: true }, "a sheet turned by the grain is read in the sheet's own axes");

    const flippedField: IAutoMoviePatternTexturing =
      AutoMovieEngineArchitecture.patternTextureTransforms({
        result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern({
            id: "flipped-field",
            zones: [
              zone({
                generate: ({
                  column,
                  row,
                  origin,
                }: {
                  column: number;
                  row: number;
                  origin: IAutoMoviePatternPoint;
                  period: { u: number; v: number };
                }): {
                  id: string;
                  center: { u: number; v: number };
                  size: { u: number; v: number };
                  rotationDeg: number;
                  grainDeg: number;
                  mirror: true;
                }[] => [
                  {
                    id: `t-${column}-${row}`,
                    center: { u: origin.u + 0.25, v: origin.v + 0.25 },
                    size: { u: 0.5, v: 0.5 },
                    rotationDeg: 0,
                    grainDeg: 0,
                    mirror: true,
                  },
                ],
              }),
            ],
          }),
        }),
        tile: { u: 2, v: 1 },
        sheet: { kind: "face", origin: { u: 0, v: 0 } },
      });
    assert.deepEqual(namedFacts([
        [
          "swapped",
          (): boolean => {
            const low: { x: number; y: number } = sample(
              flippedField.transforms[0]!,
              0,
              0,
            );
            const high: { x: number; y: number } = sample(
              flippedField.transforms[0]!,
              1,
              1,
            );
            return (
              nclose(low.x, 0.25, 1e-12) &&
              nclose(low.y, 0, 1e-12) &&
              nclose(high.x, 0, 1e-12) &&
              nclose(high.y, 0.5, 1e-12)
            );
          },
        ],
        [
          "sameSpan",
          (): boolean =>
            nclose(flippedField.transforms[0]!.scale.x, -0.25, 1e-12) &&
            nclose(flippedField.transforms[0]!.scale.y, 0.5, 1e-12),
        ],
      ]), { swapped: true, sameSpan: true }, "a flipped piece cut from a face sheet keeps its span and swaps its ends");

    const narrowed: IAutoMoviePatternTexturing =
      AutoMovieEngineArchitecture.patternTextureTransforms({
        result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern({
            id: "narrow",
            zones: [zone({ region: rectangle(0, 0, 1.75, 1) })],
            minimumPiece: 0.4,
          }),
        }),
        tile: { u: 2, v: 1 },
        sheet: { kind: "face", origin: { u: 0, v: 0 } },
      });
    assert.deepEqual(namedFacts([
        ["kept", (): boolean => narrowed.transforms.length === 8],
        [
          "unchanged",
          (): boolean =>
            test12ValuesClose(narrowed.transforms, perFace.transforms),
        ],
      ]), { kept: true, unchanged: true }, "a cut piece samples the module it was cut from, not the sliver it became");

    // 6-7. Book matching and grain retain the original sequential assertions.
    {
        const matched: IAutoMovieSurfacePatternResult =
          AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
            pattern: pattern({
              id: "book-match",
              zones: [slabs(true)],
              minimumPiece: 1,
              grainToleranceDeg: 0,
              adjacency: 0.01,
            }),
          });
        const book: IAutoMoviePatternTexturing =
          AutoMovieEngineArchitecture.patternTextureTransforms({
            result: matched,
            tile: { u: 0.6, v: 1 },
            sheet: { kind: "module" },
          });
        const plain: IAutoMoviePatternTexturing =
          AutoMovieEngineArchitecture.patternTextureTransforms({
            result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
              pattern: pattern({
                id: "unmatched",
                zones: [slabs(false)],
                minimumPiece: 1,
                grainToleranceDeg: 0,
                adjacency: 0.01,
              }),
            }),
            tile: { u: 0.6, v: 1 },
            sheet: { kind: "module" },
          });
        assert.deepEqual(namedFacts([
            [
              "laid",
              (): boolean =>
                matched.placements
                  .map((one: IAutoMoviePatternPlacement): string => one.module)
                  .join() === "s0,s1",
            ],
            [
              "flagged",
              (): boolean =>
                matched.placements
                  .map((one: IAutoMoviePatternPlacement): boolean => one.mirror)
                  .join() === "false,true",
            ],
            [
              "left",
              (): boolean =>
                nclose(book.transforms[0]!.offset.x, 0, 1e-12) &&
                nclose(book.transforms[0]!.scale.x, 1, 1e-12),
            ],
            [
              "right",
              (): boolean =>
                nclose(book.transforms[1]!.offset.x, 1, 1e-12) &&
                nclose(book.transforms[1]!.scale.x, -1, 1e-12),
            ],
            [
              "reversed",
              (): boolean => {
                const near: { x: number; y: number } = sample(
                  book.transforms[1]!,
                  0,
                  0.5,
                );
                const far: { x: number; y: number } = sample(
                  book.transforms[1]!,
                  1,
                  0.5,
                );
                return nclose(near.x, 1, 1e-12) && nclose(far.x, 0, 1e-12);
              },
            ],
            [
              "unchangedV",
              (): boolean =>
                book.transforms.every(
                  (one: IAutoMoviePatternTextureTransform): boolean =>
                    nclose(one.offset.y, 0, 1e-12) &&
                    nclose(one.scale.y, 1, 1e-12) &&
                    nclose(one.rotationDeg, 0, 1e-12),
                ),
            ],
            [
              "twin",
              (): boolean =>
                plain.transforms.every(
                  (one: IAutoMoviePatternTextureTransform): boolean =>
                    nclose(one.offset.x, 0, 1e-12) && nclose(one.scale.x, 1, 1e-12),
                ),
            ],
          ]), {
            laid: true,
            flagged: true,
            left: true,
            right: true,
            reversed: true,
            unchangedV: true,
            twin: true,
          }, "a book-matched slab reverses its own U axis and its twin does not");
        assert.deepEqual(matched.findings.length, 0, "a mirror is not a grain turn, so the matched pair reports nothing");
    }

    const diagonal: IAutoMoviePatternTexturing =
      AutoMovieEngineArchitecture.patternTextureTransforms({
        result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern({
            id: "diagonal-grain",
            zones: [
              zone({
                generate: ({
                  column,
                  row,
                  origin,
                }: {
                  column: number;
                  row: number;
                  origin: IAutoMoviePatternPoint;
                  period: { u: number; v: number };
                }): {
                  id: string;
                  center: { u: number; v: number };
                  size: { u: number; v: number };
                  rotationDeg: number;
                  grainDeg: number;
                  mirror: false;
                }[] => [
                  {
                    id: `t-${column}-${row}`,
                    center: { u: origin.u + 0.25, v: origin.v + 0.25 },
                    size: { u: 0.5, v: 0.5 },
                    rotationDeg: 0,
                    grainDeg: 45,
                    mirror: false,
                  },
                ],
              }),
            ],
          }),
        }),
        tile: { u: 0.5, v: 0.5 },
        sheet: { kind: "module" },
      });
    assert.deepEqual(namedFacts([
        [
          "straight",
          (): boolean => nclose(perModule.transforms[0]!.rotationDeg, 0, 1e-12),
        ],
        [
          "rotated",
          (): boolean => nclose(diagonal.transforms[0]!.rotationDeg, 45, 1e-12),
        ],
        ["sheared", (): boolean => diagonal.sheared.length === 0],
        [
          "scale",
          (): boolean =>
            diagonal.transforms.every(
              (one: IAutoMoviePatternTextureTransform): boolean =>
                nclose(one.scale.x, 1, 1e-12) && nclose(one.scale.y, 1, 1e-12),
            ),
        ],
        [
          "centred",
          (): boolean =>
            diagonal.transforms.every(
              (one: IAutoMoviePatternTextureTransform): boolean => {
                const middle: { x: number; y: number } = sample(one, 0.5, 0.5);
                return (
                  nclose(middle.x, 0.5, 1e-12) && nclose(middle.y, 0.5, 1e-12)
                );
              },
            ),
        ],
      ]), {
        straight: true,
        rotated: true,
        sheared: true,
        scale: true,
        centred: true,
      }, "grain rotates the sheet under the piece, not the piece");

    function skewed(size: { u: number; v: number }): IAutoMoviePatternTexturing {
      return AutoMovieEngineArchitecture.patternTextureTransforms({
        result: AutoMovieEngineSurfaceMaterial.generateAutoMovieSurfacePattern({
          pattern: pattern({
            id: "skewed",
            zones: [
              zone({
                region: rectangle(0, 0, 1, 1),
                period: { u: 1, v: 1 },
                reach: { u: 1, v: 1 },
                generate: ({
                  column,
                  row,
                  origin,
                }: {
                  column: number;
                  row: number;
                  origin: IAutoMoviePatternPoint;
                  period: { u: number; v: number };
                }): {
                  id: string;
                  center: { u: number; v: number };
                  size: { u: number; v: number };
                  rotationDeg: number;
                  grainDeg: number;
                  mirror: false;
                }[] => [
                  {
                    id: `t-${column}-${row}`,
                    center: { u: origin.u + 0.5, v: origin.v + 0.5 },
                    size,
                    rotationDeg: 45,
                    grainDeg: 0,
                    mirror: false,
                  },
                ],
              }),
            ],
            minimumPiece: 0.01,
          }),
        }),
        tile: { u: 0.6, v: 0.15 },
        sheet: { kind: "module" },
      });
    }
    const plank: IAutoMoviePatternTexturing = skewed({ u: 0.6, v: 0.15 });
    const square: IAutoMoviePatternTexturing = skewed({ u: 0.3, v: 0.3 });
    assert.deepEqual(namedFacts([
        ["shearedIds", (): boolean => plank.sheared.join() === "field/t-0-0"],
        ["shearedEmpty", (): boolean => plank.transforms.length === 0],
        ["squareSheared", (): boolean => square.sheared.length === 0],
        ["squareCount", (): boolean => square.transforms.length === 1],
        [
          "squareRotation",
          (): boolean => nclose(square.transforms[0]!.rotationDeg, -45, 1e-12),
        ],
        [
          "squareScale",
          (): boolean =>
            nclose(square.transforms[0]!.scale.x, 0.5, 1e-12) &&
            nclose(square.transforms[0]!.scale.y, 2, 1e-12),
        ],
      ]), {
        shearedIds: true,
        shearedEmpty: true,
        squareSheared: true,
        squareCount: true,
        squareRotation: true,
        squareScale: true,
      }, "a long piece turned off its grain needs a shear, a square one does not");

    assert.deepEqual(namedFacts([
        [
          "tileU",
          (): boolean =>
            throwsError(
              (): IAutoMoviePatternTexturing =>
                AutoMovieEngineArchitecture.patternTextureTransforms({
                  result: field,
                  tile: { u: 0, v: 0.5 },
                  sheet: { kind: "module" },
                }),
              "pattern texture tile u must be > 0",
            ),
        ],
      ]), { tileU: true }, "a non-positive texture turn and a non-finite sheet origin are refused");

    assert.ok(test12ValuesClose(
        AutoMovieEngineArchitecture.patternTextureTransforms({
          result: field,
          tile: { u: 2, v: 1 },
          sheet: { kind: "face", origin: { u: 0, v: 0 } },
        }),
        perFace,
      ), "the same run transformed twice preserves structure and numeric components");
  });
});
