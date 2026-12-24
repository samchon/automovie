import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieCompiledShotSource, IAutoMovieFormationSlotMotion } from "@automovie/interface";
import { describe, test } from "vitest";

import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { isMeasurementRefusal } from "../internal/test/engine/geometry/isMeasurementRefusal";
import { GEOMETRY_FORMATION_TEST_LOOKING_AWAY as LOOKING_AWAY } from "../internal/test/population/GEOMETRY_FORMATION_TEST_LOOKING_AWAY";
import { GEOMETRY_FORMATION_TEST_WORLD as WORLD } from "../internal/test/population/GEOMETRY_FORMATION_TEST_WORLD";
import { geometryFormationTestCompiledShot as compiledShot } from "../internal/test/population/geometryFormationTestCompiledShot";
import { geometryFormationTestContract as contract } from "../internal/test/population/geometryFormationTestContract";
import { geometryFormationTestGroundAt as groundAt } from "../internal/test/population/geometryFormationTestGroundAt";
import { geometryFormationTestMeasure as query } from "../internal/test/population/geometryFormationTestMeasure";
import { geometryFormationTestRemoveSlotFive as removeSlotFive } from "../internal/test/population/geometryFormationTestRemoveSlotFive";
import { geometryFormationTestUnit as unit } from "../internal/test/population/geometryFormationTestUnit";

describe("AutoMovieGeometryPopulationRuntime formation geometry queries", (): void => {
  /**
   * Without a level of detail a member in view belongs to none, so the counts by
   * level are missing and one warning says so. The ground, the banner and what
   * is out of view are measured as ever, from in front and from behind.
   */
  test("a unit without a level of detail is measured but for the count by level", (): void => {
    const runtime: ReturnType<typeof AutoMovieGeometryPopulationRuntime.materializeCompiledFormation> = {
      ...AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([[unit().model, 0.5]]),
        formation: unit(),
        surfaces: WORLD.surfaces,
      }),
      lod: [],
    };
    for (const behind of [false, true]) {
      const result: ReturnType<typeof query> = query({
        compiled: new Map([
          ["march", compiledShot({ id: "march", runtime, ...(behind ? { cameraRotation: LOOKING_AWAY } : {}) })],
        ]),
      });
      assert.ok(result.success && result.value.kind === "measurement");
      assert.deepEqual(
        result.warnings?.map(({ path, severity }) => [path, severity]),
        [['$input.compiled["march"].formations["unit"].lod', "warning"]],
      );
      const { values } = result.value;
      assert.deepEqual(Object.keys(values).filter((key: string): boolean => key.startsWith("visible:")), []);
      assert.deepEqual(
        [values.representativeSlots, values.groundViolations, values.culled, values.heroVisible],
        behind ? [6, 0, 5, 0] : [6, 0, 0, 1],
      );
    }
  });
  function measure(...args: Parameters<typeof query>): Record<string, number | string | boolean> {
    const result: ReturnType<typeof query> = query(...args);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.equal(result.value.kind, "measurement");
    return result.value.values;
  }

  /**
   * A formation query reads a unit where its compiled runtime places it, and
   * checks every present member against the ground under it.
   *
   * This pins the defect the query carried while it lived in the production
   * oracle: a member was placed from the formation design, which
   * has no terrain, so every member stood at its anchor's height and a unit
   * standing correctly on a rise was reported off its ground. The expected heights
   * come from the rise itself, `(z + 10) / 2`: the front rank at z = 0 stands on
   * 5 m and the rear rank at z = 3 on 6.5 m. All six members are measured, slot 5
   * in the rear rank among them.
   *
   * Scenarios:
   *
   * 1. The unit staged on its ground compiles its rear rank at 6.5 m and reports no
   *    ground violation. Placed from the design instead, slot 5 would stand at 5 m
   *    under ground at 6.5 m and be reported.
   * 2. The same unit staged one metre above its ground reports all six
   *    members and the metre, one staged over ground nobody may stand on reports
   *    all six for walkability alone, and a member the shot has removed is not
   *    measured. A shared cue prepares once for its two members and removes both
   *    only at its exact endpoint.
   * 3. The unit's counts, extent, centroid, heading, identity motion, route
   *    clearance and digest are reported; from in front its five anonymous members
   *    are drawn near and its banner is visible, and from behind all five are
   *    culled, the banner is not visible and no member has a size in pixels.
   * 4. A world without routes has no clearance to report, a missing world neither
   *    that nor ground under any of the six members, a shot
   *    without the banner's node counts no visible hero, and a second
   *    participating shot whose banner performs a root offset is selectable by
   *    name at an asked time.
   * 5. A missing formation, a unit in several shots without a named one, a unit no
   *    current shot fully materializes, a shot the
   *    unit is not in, a time outside the shot, a missing camera, and a missing
   *    production frame format each refuse.
   */
  test("A formation query reads a unit where its compiled runtime places it, and checks every present member against the ground under it", (): void => {
    const grounded: ReturnType<typeof AutoMovieGeometryPopulationRuntime.materializeCompiledFormation> =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([[unit().model, 0.5]]),
        formation: unit(),
        surfaces: WORLD.surfaces,
      });
    const march: Map<string, IAutoMovieCompiledShotSource> = new Map([
      ["march", compiledShot({ id: "march", runtime: grounded })],
    ]);
    const onGround: ReturnType<typeof measure> = measure({ compiled: march });

    assert.deepEqual(namedFacts([
        [
          "frontRankHeight",
          (): boolean => nclose(grounded.bounds.min.y, groundAt(0), 1e-12),
        ],
        [
          "rearRankHeight",
          (): boolean => nclose(grounded.bounds.max.y, groundAt(3), 1e-12),
        ],
        ["representatives", (): boolean => onGround.representativeSlots === 6],
        ["noViolation", (): boolean => onGround.groundViolations === 0],
      ]), {
        frontRankHeight: true,
        rearRankHeight: true,
        representatives: true,
        noViolation: true,
      }, "a unit on its rise stands on it and reports no ground violation");

    const raisedDesign: ReturnType<typeof unit> = unit({
      anchor: { x: 0, y: groundAt(0) + 1, z: 0 },
    });
    const raised: ReturnType<typeof AutoMovieGeometryPopulationRuntime.materializeCompiledFormation> =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([[raisedDesign.model, 0.5]]),
        formation: raisedDesign,
        surfaces: WORLD.surfaces,
      });
    const boggedDesign: ReturnType<typeof unit> = unit({
      anchor: { x: 100, y: 0, z: 0 },
    });
    const bogged: ReturnType<typeof AutoMovieGeometryPopulationRuntime.materializeCompiledFormation> =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([[boggedDesign.model, 0.5]]),
        formation: boggedDesign,
        surfaces: WORLD.surfaces,
      });
    assert.deepEqual(namedFacts([
        [
          "raised",
          (): boolean => {
            const values: ReturnType<typeof measure> = measure({
              compiled: new Map([
                ["march", compiledShot({ id: "march", runtime: raised })],
              ]),
              design: raisedDesign,
            });
            return (
              values.groundViolations === 6 &&
              nclose(values.largestGroundGap as number, 1, 1e-12)
            );
          },
        ],
        [
          "raisedWithinTolerance",
          (): boolean =>
            [0.5, 1.5].map((tolerance: number) =>
              measure({
                compiled: new Map([
                  ["march", compiledShot({ id: "march", runtime: raised })],
                ]),
                design: raisedDesign,
                tolerance,
              }).groundViolations,
            ).join() === "6,0",
        ],
        [
          "notWalkable",
          (): boolean =>
            measure({
              compiled: new Map([
                ["march", compiledShot({ id: "march", runtime: bogged })],
              ]),
              design: boggedDesign,
            }).groundViolations === 6,
        ],
        [
          "removedNotMeasured",
          (): boolean =>
            measure({
              compiled: new Map([
                [
                  "march",
                  compiledShot({
                    id: "march",
                    runtime: raised,
                    slotMotions: [removeSlotFive],
                  }),
                ],
              ]),
              design: raisedDesign,
            }).groundViolations === 5,
        ],
      ]), { raised: true, raisedWithinTolerance: true, notWalkable: true, removedNotMeasured: true }, "a unit off its ground is reported and a removed member is not");

    let slotsRead: number = 0;
    let sharedEasingRead: number = 0;
    let unselectedEasingRead: number = 0;
    const shared: IAutoMovieFormationSlotMotion = {
      ...removeSlotFive,
      id: "remove-front-rank",
      start: 1,
      end: 2,
      from: { ...removeSlotFive.from, present: true },
      get slots(): number[] {
        ++slotsRead;
        return [0, 2];
      },
      get easing(): IAutoMovieFormationSlotMotion["easing"] {
        ++sharedEasingRead;
        return "linear";
      },
    };
    const unselected: IAutoMovieFormationSlotMotion = {
      ...removeSlotFive,
      id: "remove-other-front-member",
      slots: [1],
      get easing(): IAutoMovieFormationSlotMotion["easing"] {
        ++unselectedEasingRead;
        return "easeIn";
      },
    };
    const withShared: Map<string, IAutoMovieCompiledShotSource> = new Map([
      [
        "march",
        compiledShot({
          id: "march",
          runtime: raised,
          slotMotions: [shared, unselected],
        }),
      ],
    ]);
    const queries = [2, 0, 1.5, 2.5].map((time) => {
      slotsRead = 0;
      sharedEasingRead = 0;
      unselectedEasingRead = 0;
      const { groundViolations } = measure({
        compiled: withShared,
        design: raisedDesign,
        time,
      });
      return [groundViolations, slotsRead, sharedEasingRead, unselectedEasingRead];
    });
    assert.deepEqual(queries, [
        [3, 1, 1, 1],
        [5, 1, 1, 1],
        [5, 1, 1, 1],
        [3, 1, 1, 1],
      ], "every cue prepares once for the members it moves");

    const fromBehind: ReturnType<typeof measure> = measure({
      compiled: new Map([
        [
          "march",
          compiledShot({
            id: "march",
            runtime: grounded,
            cameraRotation: LOOKING_AWAY,
          }),
        ],
      ]),
    });
    assert.deepEqual(namedFacts([
        [
          "counts",
          (): boolean =>
            onGround.designCount === 6 &&
            onGround.materializedCount === 6 &&
            onGround.anonymousCount === 5 &&
            onGround.heroCount === 1,
        ],
        [
          "chunks",
          (): boolean =>
            onGround.chunkCount === 1 && onGround.participatingShots === 1,
        ],
        [
          "extent",
          (): boolean =>
            nclose(onGround.width as number, 4, 0) &&
            nclose(onGround.depth as number, 3, 0),
        ],
        [
          "centroid",
          (): boolean =>
            nclose(onGround.centroidX as number, 0, 1e-12) &&
            nclose(
              onGround.centroidY as number,
              (3 * groundAt(0) + 3 * groundAt(3)) / 6,
              1e-9,
            ) &&
            nclose(onGround.centroidZ as number, 1.5, 1e-12),
        ],
        [
          "identityMotion",
          (): boolean =>
            nclose(onGround.sampledTime as number, 0, 0) &&
            nclose(onGround.motionOffsetX as number, 0, 0) &&
            nclose(onGround.motionOffsetY as number, 0, 0) &&
            nclose(onGround.motionOffsetZ as number, 0, 0) &&
            nclose(onGround.motionFacingOffsetDeg as number, 0, 0) &&
            nclose(onGround.lateralSpacingScale as number, 1, 0) &&
            nclose(onGround.depthSpacingScale as number, 1, 0) &&
            nclose(onGround.facingDeg as number, 0, 0),
        ],
        [
          "routeClearance",
          (): boolean => nclose(onGround.routeClearance as number, 10 - 4, 0),
        ],
        [
          "identity",
          (): boolean =>
            onGround.compiledDigest === grounded.digest &&
            onGround.state === "compiled",
        ],
        [
          "distance",
          (): boolean =>
            nclose(
              onGround.nearestDistance as number,
              onGround.farthestDistance as number,
              0,
            ) &&
            nclose(
              onGround.nearestDistance as number,
              Math.hypot(0, 5.75 - 6, 1.5 - 20),
              1e-9,
            ),
        ],
        [
          "drawnNear",
          (): boolean =>
            onGround["visible:full"] === 5 &&
            onGround.culled === 0 &&
            // A member 1 m across, 18.5 m ahead of 60 degrees over 100 rows.
            [onGround.minimumProjectedPixels, onGround.maximumProjectedPixels].every(
              (pixels): boolean => nclose(pixels as number, (100 * Math.sqrt(3)) / 37, 1e-9),
            ),
        ],
        ["bannerVisible", (): boolean => onGround.heroVisible === 1],
        [
          "culledFromBehind",
          (): boolean =>
            fromBehind.culled === 5 &&
            fromBehind["visible:full"] === 0 &&
            fromBehind.heroVisible === 0 &&
            "minimumProjectedPixels" in fromBehind === false &&
            "maximumProjectedPixels" in fromBehind === false,
        ],
      ]), {
        counts: true,
        chunks: true,
        extent: true,
        centroid: true,
        identityMotion: true,
        routeClearance: true,
        identity: true,
        distance: true,
        drawnNear: true,
        bannerVisible: true,
        culledFromBehind: true,
      }, "a formation query reports the unit's compiled measure and resolution");

    const parade: ReturnType<typeof compiledShot> = compiledShot({
      id: "parade",
      runtime: grounded,
      banner: "performed",
    });
    const twoShots: ReturnType<typeof measure> = measure({
      compiled: new Map([
        ["march", compiledShot({ id: "march", runtime: grounded })],
        ["parade", parade],
      ]),
      contracts: new Map([
        ["march", contract(true)],
        ["parade", contract(true)],
      ]),
      shot: "parade",
      time: 1,
    });
    assert.deepEqual(namedFacts([
        [
          "noRoutes",
          (): boolean => {
            const values: ReturnType<typeof measure> = measure({
              compiled: march,
              world: { ...WORLD, routes: [] },
            });
            return values.routeCount === 0 && "routeClearance" in values === false;
          },
        ],
        [
          "noWorld",
          (): boolean => {
            const measured: ReturnType<typeof measure> = measure({
              compiled: march,
              world: null,
            });
            return (
              measured.routeCount === 0 &&
              "routeClearance" in measured === false &&
              "largestGroundGap" in measured === false &&
              measured.groundViolations === 6
            );
          },
        ],
        [
          "noBannerNode",
          (): boolean =>
            measure({
              compiled: new Map([
                [
                  "march",
                  compiledShot({
                    id: "march",
                    runtime: grounded,
                    banner: "absent",
                  }),
                ],
              ]),
            }).heroVisible === 0,
        ],
        [
          "twoParticipating",
          (): boolean =>
            twoShots.participatingShots === 2 &&
            nclose(twoShots.sampledTime as number, 1, 0),
        ],
        ["performedBanner", (): boolean => twoShots.heroVisible === 1],
      ]), {
        noRoutes: true,
        noWorld: true,
        noBannerNode: true,
        twoParticipating: true,
        performedBanner: true,
      }, "a formation query follows the world, the banner node and the named shot");

    const unmaterialized: string =
      'Formation "unit" is not fully materialized in every current participating shot';
    const other: ReturnType<typeof AutoMovieGeometryPopulationRuntime.materializeCompiledFormation> =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([[unit().model, 0.5]]),
        formation: unit({ seed: 2 }),
        surfaces: WORLD.surfaces,
      });
    assert.deepEqual(namedFacts([
        [
          "missing",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: march, formation: "ghost" }),
              "$input.request.formation",
              'Formation "ghost" does not exist',
            ),
        ],
        [
          "noParticipant",
          (): boolean =>
            isMeasurementRefusal(
              query({
                compiled: march,
                contracts: new Map([["elsewhere", contract(false)]]),
              }),
              "$input.request.formation",
              unmaterialized,
            ),
        ],
        [
          "severalShots",
          (): boolean =>
            isMeasurementRefusal(
              query({
                compiled: new Map([
                  ["march", compiledShot({ id: "march", runtime: grounded })],
                  ["parade", parade],
                ]),
                contracts: new Map([
                  ["march", contract(true)],
                  ["parade", contract(true)],
                ]),
              }),
              "$input.request.shot",
              'Formation "unit" appears in several shots (march, parade)',
            ),
        ],
        [
          "noRuntime",
          (): boolean =>
            isMeasurementRefusal(
              query({
                compiled: new Map([
                  ["march", compiledShot({ id: "march", runtime: null })],
                ]),
              }),
              "$input.request.formation",
              unmaterialized,
            ),
        ],
        [
          "noCompiledShot",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: new Map() }),
              "$input.request.formation",
              unmaterialized,
            ),
        ],
        [
          "digestsDisagree",
          (): boolean =>
            isMeasurementRefusal(
              query({
                compiled: new Map([
                  ["march", compiledShot({ id: "march", runtime: grounded })],
                  ["parade", compiledShot({ id: "parade", runtime: other })],
                ]),
                contracts: new Map([
                  ["march", contract(true)],
                  ["parade", contract(true)],
                ]),
              }),
              "$input.request.formation",
              unmaterialized,
            ),
        ],
        [
          "countDisagrees",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: march, design: unit({ count: 7 }) }),
              "$input.request.formation",
              unmaterialized,
            ),
        ],
        [
          "noChunks",
          (): boolean =>
            isMeasurementRefusal(
              query({
                compiled: new Map([
                  [
                    "march",
                    compiledShot({
                      id: "march",
                      runtime: { ...grounded, chunks: [] },
                    }),
                  ],
                ]),
              }),
              "$input.request.formation",
              unmaterialized,
            ),
        ],
        [
          "notParticipating",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: march, shot: "elsewhere" }),
              "$input.request.shot",
              'Shot "elsewhere" does not participate in formation "unit". Select one of march.',
            ),
        ],
        [
          "late",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: march, time: 5 }),
              "$input.request.time",
              'Formation sample time 5 is outside current shot "march"',
            ),
        ],
        [
          "early",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: march, time: -1 }),
              "$input.request.time",
              'Formation sample time -1 is outside current shot "march"',
            ),
        ],
        [
          "noCamera",
          (): boolean =>
            isMeasurementRefusal(
              query({
                compiled: new Map([
                  [
                    "march",
                    compiledShot({
                      id: "march",
                      runtime: grounded,
                      cameraId: "gone",
                    }),
                  ],
                ]),
              }),
              "$input.request.shot",
              'Shot "march" has no current compiled camera "gone"',
            ),
        ],
        [
          "noProduction",
          (): boolean =>
            isMeasurementRefusal(
              query({ compiled: march, production: null }),
              "$input.design.production",
              "Formation measurement requires current production frame format. Restore production design and compile.",
            ),
        ],
      ]), {
        missing: true,
        noParticipant: true,
        severalShots: true,
        noRuntime: true,
        noCompiledShot: true,
        digestsDisagree: true,
        countDisagrees: true,
        noChunks: true,
        notParticipating: true,
        late: true,
        early: true,
        noCamera: true,
        noProduction: true,
      }, "a formation query refuses what no current shot answers");
  });
});
