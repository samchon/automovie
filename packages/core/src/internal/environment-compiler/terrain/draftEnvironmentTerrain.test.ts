import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPathPoint,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieError,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreSpace } from "../../../space/AutoMovieCoreSpace";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";
import { TERRAIN_CELL_LIMIT } from "./TERRAIN_CELL_LIMIT";
import { TERRAIN_PLANT_LIMIT } from "./TERRAIN_PLANT_LIMIT";

describe("draftEnvironmentTerrain", (): void => {
  it("levels the ground beneath an entry and stands others on it", (): void => {
    // The hill climbs by 0.1 along +X, so 1.5 m above the origin at x 15.
    const place = compile([
      {
        id: "land",
        content: terrain({
          relief: { type: "plane", height: 1, risePerX: 0.1 },
          pads: [
            {
              id: "yard",
              area: { type: "outline", outline: box(10, 10, 10, 10) },
              height: { type: "local", height: 2.2 },
              grade: GRADE,
            },
          ],
          amenities: [
            { id: "gate", at: { x: 30, z: 5 }, heading: 90 },
            { id: "rim", at: { x: 9.5, z: 15 } },
            { id: "slope", at: { x: 7, z: 15 } },
          ],
        }),
        place: { offset: { x: 100, y: 10, z: 50 } },
      },
      { id: "hut", content: MASS, place: { on: "land/pads/yard" } },
    ]);
    assert.ok(vclose(at(place, "land/pads/yard"), { x: 115, y: 12.2, z: 65 }));
    assert.ok(vclose(at(place, "hut"), at(place, "land/pads/yard")));
    assert.ok(vclose(at(place, "land/amenities/gate"), { x: 130, y: 14, z: 55 }));
    assert.ok(
      qclose(place.anchors["land/amenities/gate"]!.rotation, {
        x: 0,
        y: Math.SQRT1_2,
        z: 0,
        w: Math.SQRT1_2,
      }),
    );
    // Within the metre of margin the yard's level holds.
    assert.ok(nclose(at(place, "land/amenities/rim").y, 12.2));
    // Two metres beyond it a fill of 0.5 has fallen by 1 m, under the relief.
    assert.ok(nclose(at(place, "land/amenities/slope").y, 11.7));
  });

  it("keeps the inner half of a shoulder level, half a path's width on a path that states none", (): void => {
    const place = compile([
      {
        id: "land",
        content: terrain({
          relief: { type: "plane", height: 1, risePerX: 0.1 },
          pads: [
            {
              id: "yard",
              area: { type: "outline", outline: box(10, 10, 10, 10) },
              height: { type: "local", height: 2.2 },
              grade: { shoulder: 2, cut: 0.5, fill: 0.5 },
            },
          ],
          paths: [
            {
              id: "way",
              points: [
                { type: "local", x: 28, z: 25, height: 5 },
                { type: "local", x: 38, z: 25, height: 5 },
              ],
              width: 2,
              grade: { cut: 0.5, fill: 0.5 },
            },
          ],
          amenities: [
            { id: "rim", at: { x: 9.1, z: 15 } },
            { id: "slope", at: { x: 7, z: 15 } },
            // The path's half width of 1 m and half its 1 m shoulder hold its level.
            { id: "verge", at: { x: 33, z: 26.45 } },
            { id: "bank", at: { x: 33, z: 27.5 } },
          ],
        }),
      },
    ]);
    assert.ok(nclose(at(place, "land/amenities/rim").y, 2.2));
    assert.ok(nclose(at(place, "land/amenities/slope").y, 1.7));
    // A metre past it a fill of 0.5 has fallen by 0.5 m, over the relief's 4.3.
    assert.ok(nclose(at(place, "land/amenities/verge").y, 5));
    assert.ok(nclose(at(place, "land/amenities/bank").y, 4.5));
  });

  it("publishes one exact rule and draws it within the tolerance", (): void => {
    const place = compile([
      {
        id: "land",
        content: terrain({
          relief: {
            type: "noise",
            height: 3,
            amplitude: 2,
            wavelength: 15,
            octaves: 2,
            roughness: 0.5,
          },
          paths: [
            {
              id: "way",
              points: [
                { type: "local", x: 2, z: 5 },
                { type: "local", x: 20, z: 12 },
                { type: "local", x: 38, z: 10 },
              ],
              width: 2,
              grade: GRADE,
              finish: { color: "#777777", material: "asphalt" },
            },
          ],
          water: [
            {
              id: "pond",
              outline: box(8, 20, 10, 8),
              height: 1,
              grade: GRADE,
              finish: { color: "#2030ff" },
            },
          ],
          holes: [{ id: "pit", outline: box(28, 20, 5, 5) }],
        }),
        place: { offset: { x: -7, y: 4, z: 3 } },
      },
    ]);
    const { space, set } = place.stage;
    assert.deepEqual(
      set.map(({ node }): string => node),
      ["yard/land/ground", "yard/land/paths/way", "yard/land/water/pond"],
    );
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(space!);
    for (const { node, model, position } of set.slice(0, 2)) {
      const mesh = meshOf(place, model);
      for (let i: number = 0; i < mesh.indices.length; i += 3) {
        // Corners and the middle of every triangle lie on the support.
        const corners: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
          const v: number = mesh.indices[i + k]! * 3;
          return {
            x: mesh.positions[v]! + position.x,
            y: mesh.positions[v + 1]! + position.y,
            z: mesh.positions[v + 2]! + position.z,
          };
        });
        const middle: IAutoMovieVector3 = {
          x: (corners[0]!.x + corners[1]!.x + corners[2]!.x) / 3,
          y: (corners[0]!.y + corners[1]!.y + corners[2]!.y) / 3,
          z: (corners[0]!.z + corners[1]!.z + corners[2]!.z) / 3,
        };
        const height: number | null = heightAt(middle.x, middle.z);
        assert.ok(height !== null, `${node} is drawn where nobody can stand`);
        assert.ok(Math.abs(height - middle.y) <= 0.05 + 1e-9);
      }
    }
    // Nobody stands in the pit, and the pond bears nobody.
    assert.equal(heightAt(-7 + 30, 3 + 22), null);
    assert.ok(!space!.walkable.includes("yard/land/water/pond"));
    assert.ok(
      space!.walkable.some((id) => id.startsWith("yard/land/paths/way/")),
    );
    const [way] = place.runtime.world.routes;
    assert.equal(way!.id, "yard/land/paths/way");
    assert.equal(way!.allowedFormationWidth, 2);
    assert.deepEqual(way!.waypoints[1], { x: 13, z: 15 });
    const start = place.anchors["land/paths/way/start"]!;
    assert.ok(vclose(start.translation, { x: -5, y: start.translation.y, z: 8 }));
    assert.ok(nclose(Math.atan2(18, 7), 2 * Math.atan2(start.rotation.y, start.rotation.w)));
  });

  it("leads a path into the open floor of a building and no further", (): void => {
    const yard = (end: number): IAutoMovieEnvironmentEntry[] => [
      { id: "hut", content: MASS, place: { offset: { x: 20, y: 0, z: 20 } } },
      {
        id: "land",
        content: terrain({
          pads: [
            {
              id: "floor",
              area: { type: "entry", entry: "hut" },
              grade: GRADE,
              open: true,
            },
          ],
          paths: [
            {
              id: "way",
              points: [
                { type: "local", x: 20, z: 5 },
                { type: "local", x: 20, z: end },
              ],
              width: 1,
              grade: GRADE,
            },
          ],
          regions: [
            { id: "lawn", outline: box(10, 10, 20, 20), finish: PAINT },
          ],
        }),
      },
    ];
    const place = compile(yard(18.1));
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    assert.equal(heightAt(21, 20), null);
    assert.ok(nclose(heightAt(13, 13)!, 0));
    const errors = refuse(yard(25));
    assert.deepEqual(
      errors.map(({ path, value }): unknown => [path, value]),
      [["entries.land.content.paths.way", "pads.floor"]],
    );
  });

  it("names both sides of a difference in height and its size", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          pads: [
            {
              id: "high",
              area: { type: "outline", outline: box(5, 5, 5, 5) },
              height: { type: "local", height: 3 },
              grade: { cut: 0.5, fill: 0.5 },
            },
            {
              id: "low",
              area: { type: "outline", outline: box(12, 5, 5, 5) },
              grade: { cut: 0.5, fill: 0.5 },
            },
          ],
        }),
      },
    ]);
    // Two metres apart a slope of 0.5 falls by 1 of the 3 metres.
    assert.equal(errors.length, 1);
    assert.equal(errors[0]!.path, "entries.land.content.pads.high");
    assert.ok(nclose(errors[0]!.value as number, 2));
    assert.match(errors[0]!.reason, /pads\.high and pads\.low/);
  });

  it("refuses a way that cannot be walked, leg by leg", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          paths: [
            {
              id: "way",
              points: [
                { type: "local", x: 2, z: 5 },
                { type: "local", x: 12, z: 5, height: 4 },
                { type: "local", x: 12, z: 6, height: 4 },
                { type: "local", x: 30, z: 6, height: 4 },
              ],
              width: 2,
              maximumSlope: 0.1,
              grade: { margin: 1, cut: 1, fill: 1 },
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }): string => path),
      [
        "entries.land.content.paths.way.points.1",
        "entries.land.content.paths.way.points.2",
      ],
    );
    // The bend's landing takes half the width and the margin off the leg.
    assert.ok(nclose(errors[0]!.value as number, 4 / 8));
    assert.ok(nclose(errors[1]!.value as number, 4));
  });

  it("plants apart on the finished ground and off what is kept", (): void => {
    const content: IAutoMovieEnvironmentTerrain = terrain({
      relief: { type: "plane", risePerX: 0.2 },
      pads: [
        {
          id: "yard",
          area: { type: "outline", outline: box(15, 10, 10, 10) },
          height: { type: "local", height: 4 },
          grade: GRADE,
        },
      ],
      plantings: [
        {
          id: "woods/north",
          area: { type: "disk", center: { x: 20, z: 15 }, radius: 14 },
          spacing: 1.5,
          species: [
            // Trunks 1 m and 0.4 m wide as they stand.
            { id: "oak", model: MODEL, weight: 3, trunk: 0.5, scale: 2 },
            { id: "fir", model: MODEL, trunk: 0.4 },
          ],
        },
      ],
    });
    const plants = (
      place: IAutoMovieCompiledEnvironment,
    ): readonly IAutoMovieExplicitInstanceTransform[] => {
      const [set] = place.runtime.world.instanceSets;
      assert.ok(set!.layout.kind === "explicit");
      assert.equal(set!.count, set!.layout.transforms.length);
      return set!.layout.transforms;
    };
    const place = compile([{ id: "land", content }]);
    const all = plants(place);
    // Its tints multiply each part's colours, so a bark and a leaf keep theirs.
    assert.equal(place.runtime.world.instanceSets[0]!.variation.tint, true);
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    all.forEach(({ translation: { x, y, z }, scale, prototype }, i): void => {
      assert.ok(nclose(heightAt(x, z)!, y));
      assert.ok(Math.hypot(x - 20, z - 15) <= 14);
      const stem: number = prototype === "oak" ? 0.5 : 0.2;
      assert.equal(scale.x, prototype === "oak" ? 2 : 1);
      assert.ok(
        Math.hypot(
          Math.max(15 - x, 0, x - 25),
          Math.max(10 - z, 0, z - 20),
        ) > stem,
      );
      for (const { translation } of all.slice(i + 1))
        assert.ok(Math.hypot(translation.x - x, translation.z - z) >= 1.5);
    });
    assert.deepEqual(
      place.runtime.models
        .map(({ id }): string => id)
        .filter((id): boolean => id.includes("woods")),
      ["yard/land/woods/north/oak", "yard/land/woods/north/fir"],
    );
    for (const id of ["ground", "paths/way", "woods//north"])
      assert.deepEqual(
        refuse([
          {
            id: "land",
            content: {
              ...content,
              plantings: [{ ...content.plantings![0]!, id }],
            },
          },
        ]).map(({ path }): string => path),
        [`entries.land.content.plantings.${id}`],
      );

    const counted = (count: number): IAutoMovieEnvironmentEntry[] => [
      {
        id: "land",
        content: {
          ...content,
          plantings: [{ ...content.plantings![0]!, count }],
        },
      },
    ];
    assert.deepEqual(plants(compile(counted(7))), all.slice(0, 7));

    // With no spacing the plants stand at least the widest trunk apart.
    const close = plants(
      compile([
        {
          id: "land",
          content: {
            ...content,
            plantings: [{ ...content.plantings![0]!, spacing: undefined }],
          },
        },
      ]),
    );
    assert.ok(close.length > all.length);
    close.forEach(({ translation: { x, z } }, i): void => {
      for (const { translation } of close.slice(i + 1))
        assert.ok(Math.hypot(translation.x - x, translation.z - z) >= 1);
    });
    const [error] = refuse(counted(all.length + 1));
    assert.equal(error!.path, "entries.land.content.plantings.woods/north.count");
    assert.ok("feasible" in error!);
    assert.deepEqual(error.feasible, {
      kind: "range",
      minimum: 1,
      maximum: all.length,
      unit: "",
      whole: true,
    });
  });

  it("keeps default spacing at the widest trunk with scale, width, trunk variation and lean", (): void => {
    const gap = (planting: IAutoMovieEnvironmentPlanting): number => {
      const place = compile([
        { id: "land", content: terrain({ plantings: [planting] }) },
      ]);
      const [set] = place.runtime.world.instanceSets;
      assert.ok(set!.layout.kind === "explicit");
      const points = set!.layout.transforms.map(
        ({ translation }) => translation,
      );
      let least: number = Number.POSITIVE_INFINITY;
      points.forEach(({ x, z }, i): void => {
        for (const { x: otherX, z: otherZ } of points.slice(i + 1))
          least = Math.min(least, Math.hypot(otherX - x, otherZ - z));
      });
      return least;
    };
    const area = {
      type: "disk" as const,
      center: { x: 20, z: 15 },
      radius: 8,
    };
    assert.ok(
      gap({
        id: "woods",
        area,
        variation: 0.5,
        lean: { toward: 0, most: 60 },
        species: [
          {
            id: "oak",
            model: MODEL,
            trunk: 0.5,
            scale: 2,
            width: { least: 1, most: 1.5 },
          },
          {
            id: "fir",
            model: MODEL,
            trunk: 0.4,
            trunks: { least: 0.2, most: 1.2 },
          },
        ],
      }) >=
        (0.5 * 2 * 1.5) / Math.cos((60 * Math.PI) / 180) - 1e-9,
    );
    assert.ok(
      gap({
        id: "grove",
        area,
        variation: 0.5,
        species: [
          {
            id: "fir",
            model: MODEL,
            trunk: 0.4,
            trunks: { least: 0.2, most: 1.2 },
          },
        ],
      }) >=
        0.4 * (1 + 0.5 * (1.2 / 0.4 - 1)) - 1e-9,
    );
  });

  it("turns, sizes, tints and leans each plant without moving one", (): void => {
    const woods = (
      vary: Partial<IAutoMovieEnvironmentPlanting>,
      species: Partial<IAutoMovieEnvironmentSpecies> = {},
      seed?: number,
    ): readonly IAutoMovieExplicitInstanceTransform[] => {
      const place = compile(
        [
          {
            id: "land",
            content: terrain({
              pads: [
                {
                  id: "yard",
                  area: { type: "outline", outline: box(15, 10, 10, 10) },
                  height: { type: "local", height: 0 },
                  grade: GRADE,
                },
              ],
              plantings: [
                {
                  id: "woods",
                  area: { type: "disk", center: { x: 20, z: 15 }, radius: 14 },
                  spacing: 1.5,
                  species: [
                    { id: "oak", model: MODEL, weight: 3, trunk: 1, ...species },
                    { id: "fir", model: MODEL, trunk: 0.4, ...species },
                  ],
                  ...vary,
                },
              ],
            }),
          },
        ],
        seed,
      );
      const [set] = place.runtime.world.instanceSets;
      assert.ok(set!.layout.kind === "explicit");
      return set!.layout.transforms;
    };
    const where = (one: IAutoMovieExplicitInstanceTransform) => ({
      id: one.id,
      translation: one.translation,
      prototype: one.prototype,
    });

    // Turning is on by default and moves nothing; off, each stands as before.
    const turned = woods({});
    const still = woods({}, { turn: false });
    assert.deepEqual(turned.map(where), still.map(where));
    for (const { rotation, scale, palette } of still) {
      assert.deepEqual(rotation, { x: 0, y: 0, z: 0, w: 1 });
      assert.deepEqual(scale, { x: 1, y: 1, z: 1 });
      assert.equal(palette, undefined);
    }
    const quadrants: Set<number> = new Set(
      turned.map(({ rotation }): number => {
        assert.ok(nclose(rotation.x, 0) && nclose(rotation.z, 0));
        const yaw: number = 2 * Math.atan2(rotation.y, rotation.w);
        return Math.floor((yaw + 4 * Math.PI) / (Math.PI / 2)) % 4;
      }),
    );
    assert.equal(turned.length > 40, true);
    assert.equal(quadrants.size, 4);

    // Sizes, tints and a shared lean stay in their ranges; a narrower stem
    // keeps every place that stood, at its own point.
    const lean = { toward: 90, most: 6, spread: 20 };
    const tints = ["#f4f8f0", "#ffffff", "#eef2e6"];
    const varied = woods(
      { lean },
      {
        height: { least: 0.8, most: 1.2 },
        width: { least: 0.7, most: 0.9 },
        tints,
      },
    );
    const before = new Map(still.map((one) => [one.id, where(one)]));
    for (const one of still)
      assert.ok(varied.some(({ id }): boolean => id === one.id));
    for (const one of varied) {
      const known = before.get(one.id);
      if (known !== undefined) assert.deepEqual(where(one), known);
      const { scale, rotation, palette, translation: { x, z } } = one;
      assert.ok(scale.y >= 0.8 && scale.y <= 1.2);
      assert.ok(scale.x >= 0.7 && scale.x <= 0.9);
      assert.equal(scale.x, scale.z);
      assert.ok(tints.includes(palette!));
      const up: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
      const tilt: number = (Math.acos(Math.min(1, up.y)) * 180) / Math.PI;
      assert.ok(tilt <= lean.most + 1e-9);
      if (tilt > 1e-6) {
        const heading: number = (Math.atan2(up.x, up.z) * 180) / Math.PI;
        assert.ok(Math.abs(heading - lean.toward) <= lean.spread + 1e-9);
      }
      // The stem's widest reach on the ground keeps off the yard.
      const stem: number =
        ((one.prototype === "oak" ? 0.5 : 0.2) * scale.x) /
        Math.cos((tilt * Math.PI) / 180);
      assert.ok(
        Math.hypot(Math.max(15 - x, 0, x - 25), Math.max(10 - z, 0, z - 20)) >
          stem - 1e-9,
      );
    }
    assert.deepEqual(
      woods({ lean }, { height: { least: 0.8, most: 1.2 }, tints }),
      woods({ lean }, { height: { least: 0.8, most: 1.2 }, tints }),
    );
    assert.notDeepEqual(
      woods({ lean }, { tints }).map(({ rotation }) => rotation),
      woods({ lean }, { tints }, 7).map(({ rotation }) => rotation),
    );

    assert.deepEqual(
      refuse([
        {
          id: "land",
          content: terrain({
            plantings: [
              {
                id: "woods",
                area: { type: "disk", center: { x: 20, z: 15 }, radius: 14 },
                spacing: 1.5,
                lean: { toward: 0, most: 90 },
                species: [
                  {
                    id: "oak",
                    model: MODEL,
                    trunk: 1,
                    height: { least: 1.2, most: 0.8 },
                    tints: ["white"],
                  },
                ],
              },
            ],
          }),
        },
      ]).map(({ path }): string => path),
      [
        "entries.land.content.plantings.woods.species.oak.height.most",
        "entries.land.content.plantings.woods.species.oak.tints.0",
        "entries.land.content.plantings.woods.lean.most",
      ],
    );
  });

  it("draws heights and trunks in metres, narrowed toward the model's by the variation", (): void => {
    // The model stands 10 m with a trunk of 0.4 m; the bands are 6-18 m and 0.2-0.8 m.
    const woods = (
      variation?: number,
      species: Partial<IAutoMovieEnvironmentSpecies> = {},
    ): readonly IAutoMovieExplicitInstanceTransform[] => {
      const place = compile([
        {
          id: "land",
          content: terrain({
            plantings: [
              {
                id: "woods",
                area: box(1, 1, 38, 28),
                spacing: 2,
                ...(variation === undefined ? {} : { variation }),
                species: [
                  {
                    id: "oak",
                    model: MODEL,
                    trunk: 0.4,
                    stature: 10,
                    heights: { least: 6, most: 18 },
                    trunks: { least: 0.2, most: 0.8 },
                    ...species,
                  },
                ],
              },
            ],
          }),
        },
      ]);
      const [set] = place.runtime.world.instanceSets;
      assert.ok(set!.layout.kind === "explicit");
      return set!.layout.transforms;
    };
    const full = woods();
    assert.ok(full.length > 50);
    for (const { scale } of full) {
      assert.ok(10 * scale.y >= 6 - 1e-9 && 10 * scale.y <= 18 + 1e-9);
      assert.ok(0.4 * scale.x >= 0.2 - 1e-9 && 0.4 * scale.x <= 0.8 + 1e-9);
    }
    // The draws reach both ends of the band.
    assert.ok(Math.min(...full.map(({ scale }) => 10 * scale.y)) < 7);
    assert.ok(Math.max(...full.map(({ scale }) => 10 * scale.y)) > 17);
    // At half the variation the band narrows halfway toward the model's own.
    for (const { scale } of woods(0.5)) {
      assert.ok(10 * scale.y >= 8 - 1e-9 && 10 * scale.y <= 14 + 1e-9);
      assert.ok(0.4 * scale.x >= 0.3 - 1e-9 && 0.4 * scale.x <= 0.6 + 1e-9);
    }
    for (const { scale } of woods(0)) assert.deepEqual(scale, { x: 1, y: 1, z: 1 });
    assert.deepEqual(
      refuse([
        {
          id: "land",
          content: terrain({
            plantings: [
              {
                id: "woods",
                area: box(1, 1, 38, 28),
                spacing: 2,
                variation: 2,
                species: [
                  {
                    id: "oak",
                    model: MODEL,
                    trunk: 0.4,
                    height: { least: 0.9, most: 1.1 },
                    heights: { least: 6, most: 18 },
                  },
                  // Metres of height with no stature to read them against.
                  {
                    id: "fir",
                    model: MODEL,
                    trunk: 0.4,
                    heights: { least: 6, most: 18 },
                  },
                  // A stature that nothing is read against.
                  { id: "ash", model: MODEL, trunk: 0.4, stature: 10 },
                ],
              },
            ],
          }),
        },
      ]).map(({ path }): string => path),
      [
        "entries.land.content.plantings.woods.variation",
        "entries.land.content.plantings.woods.species.oak.heights",
        "entries.land.content.plantings.woods.species.fir.heights",
        "entries.land.content.plantings.woods.species.ash.stature",
      ],
    );
  });

  it("gives a weighted form its share and keeps the plants a count leaves", (): void => {
    // A young form is a species of its own, a quarter of the weight here.
    const woods = (count?: number): readonly IAutoMovieExplicitInstanceTransform[] => {
      const place = compile([
        {
          id: "land",
          content: terrain({
            plantings: [
              {
                id: "woods",
                area: box(1, 1, 38, 28),
                spacing: 0.8,
                lean: { toward: 0, most: 4, spread: 30 },
                ...(count === undefined ? {} : { count }),
                species: [
                  {
                    id: "old",
                    model: MODEL,
                    weight: 3,
                    trunk: 0.1,
                    height: { least: 0.8, most: 1.2 },
                    width: { least: 0.9, most: 1.1 },
                    tints: ["#f4f8f0", "#ffffff"],
                  },
                  { id: "young", model: MODEL, weight: 1, trunk: 0.1 },
                ],
              },
            ],
          }),
        },
      ]);
      const [set] = place.runtime.world.instanceSets;
      assert.ok(set!.layout.kind === "explicit");
      return set!.layout.transforms;
    };
    const all = woods();
    const n: number = all.length;
    assert.ok(n >= 1000, `${n} plants`);
    // Equal stems keep the clearance from favouring either form, so each plant
    // is young with chance 1/4: the share lies within four standard deviations
    // of the binomial, sqrt(p (1 - p) / n), about 0.055 at n = 1000.
    const share: number =
      all.filter(({ prototype }): boolean => prototype === "young").length / n;
    assert.ok(
      Math.abs(share - 0.25) <= 4 * Math.sqrt((0.25 * 0.75) / n),
      `young share ${share} of ${n}`,
    );
    // A smaller count keeps the first plants of the seeded order as they were,
    // turn, size, tint and lean included.
    for (const count of [1, 100, n - 1])
      assert.deepEqual(woods(count), all.slice(0, count));
  });

  it("levels a pad at an anchor's height and under an anchor's frame", (): void => {
    const place = compile([
      {
        id: "block",
        content: MASS,
        place: { offset: { x: 20, y: 5, z: 15 } },
      },
      {
        id: "land",
        content: terrain({
          pads: [
            {
              id: "high",
              area: { type: "outline", outline: box(10, 10, 4, 4) },
              height: { type: "anchor", anchor: "block" },
              grade: GRADE,
            },
            {
              id: "raised",
              area: {
                type: "outline",
                outline: box(-2, -2, 4, 4),
                on: "block",
              },
              grade: GRADE,
            },
          ],
        }),
      },
    ]);
    assert.ok(
      vclose(at(place, "land/pads/high"), { x: 12, y: 5, z: 12 }),
    );
    assert.ok(
      vclose(at(place, "land/pads/raised"), { x: 20, y: 5, z: 15 }),
    );
  });

  it("keeps a graded path within its grade and continuous across its shoulder", (): void => {
    const place = compile([
      {
        id: "land",
        content: terrain({
          relief: { type: "plane", risePerX: 0.1 },
          paths: [
            {
              id: "way",
              points: [
                { type: "local", x: 8, z: 15, height: 1 },
                { type: "local", x: 32, z: 15, height: 5 },
              ],
              width: 2,
              maximumSlope: 0.2,
              grade: { cut: 0.5, fill: 0.5 },
            },
          ],
        }),
        place: { offset: { x: 0, y: 2, z: 0 } },
      },
    ]);
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    const step: number = 0.5;
    let last: number | null = null;
    for (let x: number = 8; x <= 32; x += step) {
      const height: number | null = heightAt(x, 15);
      assert.ok(height !== null);
      if (last !== null)
        assert.ok(
          Math.abs(height - last) / step <= 0.2 + 1e-9,
          `${height} after ${last}`,
        );
      last = height;
    }
    for (const x of [10, 20, 30]) {
      const edge: number = heightAt(x, 15 + 1.5)!;
      const middle: number = heightAt(x, 15)!;
      assert.ok(nclose(edge, middle, 1e-9));
      assert.ok(nclose(heightAt(x, 15 - 1.5)!, middle, 1e-9));
      // No step at the edge: the height changes continuously into the verge.
      assert.ok(nclose(heightAt(x, 15 + 1.5 + 1e-4)!, edge, 1e-3));
      assert.ok(nclose(heightAt(x, 15 - 1.5 - 1e-4)!, edge, 1e-3));
    }
  });

  it("lets crossing paths share one height and refuses two that disagree", (): void => {
    const land = (second: number): IAutoMovieEnvironmentEntry[] => [
      {
        id: "land",
        content: terrain({
          paths: [
            {
              id: "a",
              points: [
                { type: "local", x: 5, z: 15, height: 0 },
                { type: "local", x: 35, z: 15, height: 0 },
              ],
              width: 2,
              grade: { cut: 0.5, fill: 0.5 },
            },
            {
              id: "b",
              points: [
                { type: "local", x: 20, z: 5, height: second },
                { type: "local", x: 20, z: 25, height: second },
              ],
              width: 2,
              grade: { cut: 0.5, fill: 0.5 },
            },
          ],
        }),
      },
    ];
    compile(land(0));
    const errors = refuse(land(2));
    assert.equal(errors.length, 1);
    assert.match(errors[0]!.reason, /paths\.a and paths\.b/);
    assert.ok((errors[0]!.value as number) > 0);
  });

  it("runs a path through another entry's anchor and its own point", (): void => {
    const place = compile([
      {
        id: "base",
        content: MASS,
        place: { offset: { x: 30, y: 2, z: 15 } },
      },
      {
        id: "land",
        content: terrain({
          paths: [
            {
              id: "way",
              points: [
                { type: "anchor", anchor: "base" },
                { type: "local", x: 25, z: 15, height: 2 },
              ],
              width: 2,
              grade: { cut: 0.5, fill: 0.5 },
            },
          ],
        }),
      },
    ]);
    assert.ok(
      vclose(at(place, "land/paths/way/start"), { x: 30, y: 2, z: 15 }),
    );
    assert.ok(
      vclose(at(place, "land/paths/way/end"), { x: 25, y: 2, z: 15 }),
    );
  });

  it("publishes the ground inside a hole of a water as an island", (): void => {
    const outline = {
      type: "polygon" as const,
      vertices: [
        { x: 5, z: 5 },
        { x: 15, z: 5 },
        { x: 15, z: 15 },
        { x: 5, z: 15 },
      ],
      holes: [
        [
          { x: 8, z: 8 },
          { x: 12, z: 8 },
          { x: 12, z: 12 },
          { x: 8, z: 12 },
        ],
      ],
    };
    const place = compile([
      {
        id: "land",
        content: terrain({
          water: [
            {
              id: "pond",
              outline,
              height: 0,
              grade: GRADE,
              finish: PAINT,
            },
          ],
        }),
      },
    ]);
    const space = place.stage.space!;
    assert.ok(space.walkable.includes("yard/land/ground/islands/0"));
    const water = space.surfaces.find(
      ({ id }) => id === "yard/land/water/pond",
    )!;
    assert.equal(water.holes?.length, 1);
    assert.ok(place.stage.set.some(({ node }) => node === "yard/land/ground"));
  });

  it("refuses a planting with no species or a bad stem once, by cause", (): void => {
    const errors = (species: readonly IAutoMovieEnvironmentSpecies[]): string[] =>
      refuse([
        {
          id: "land",
          content: terrain({
            plantings: [
              {
                id: "woods",
                area: box(1, 1, 38, 28),
                species,
              },
            ],
          }),
        },
      ]).map(({ path }): string => path.slice("entries.land.content.".length));
    assert.deepEqual(errors([]), ["plantings.woods.species"]);
    assert.deepEqual(
      errors([{ id: "oak", model: MODEL, trunk: Number.NaN }]),
      ["plantings.woods.species.oak.trunk"],
    );
  });

  it("refuses a drawing tolerance that takes too many triangles", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          width: 20,
          depth: 20,
          relief: {
            type: "noise",
            amplitude: 2,
            wavelength: 15,
            octaves: 2,
            roughness: 0.5,
          },
          tolerance: 1e-9,
        }),
      },
    ]);
    assert.equal(errors.length, 1);
    assert.equal(errors[0]!.path, "entries.land.content.tolerance");
    assert.equal(errors[0]!.value, 1e-9);
  });

  it("refuses areas that leave no ground around them", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          holes: [
            { id: "edge", outline: box(0, 5, 3, 3) },
            { id: "one", outline: box(10, 5, 3, 3) },
            { id: "two", outline: box(13, 5, 3, 3) },
          ],
          regions: [
            { id: "lawn", outline: box(9, 4, 2, 3), finish: PAINT },
            { id: "bed", outline: box(10, 4, 9, 9), finish: PAINT },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }): unknown => [
        path.slice("entries.land.content.".length),
        value,
      ]),
      [
        ["holes.edge", { x: 0, z: 5 }],
        ["holes.one", "holes.two"],
        ["regions.lawn", "regions.bed"],
        ["regions.lawn", "holes.one"],
        ["regions.bed", "holes.one"],
      ],
    );
  });

  it("refuses a pad with holes", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          pads: [
            {
              id: "yard",
              area: {
                type: "outline",
                outline: {
                  type: "polygon",
                  vertices: [
                    { x: 5, z: 5 },
                    { x: 15, z: 5 },
                    { x: 15, z: 15 },
                    { x: 5, z: 15 },
                  ],
                  holes: [
                    [
                      { x: 8, z: 8 },
                      { x: 12, z: 8 },
                      { x: 12, z: 12 },
                      { x: 8, z: 12 },
                    ],
                  ],
                },
              },
              grade: GRADE,
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.land.content.pads.yard.area.outline.holes"],
    );
    assert.match(errors[0]!.reason, /a pad has no holes/);
  });

  it("levels the ground under a building's footprint", (): void => {
    const house: IAutoMovieEnvironmentBuilding = {
      type: "building",
      wallThickness: 0.2,
      slabThickness: 0.1,
      finish: { color: "#c0c0c0" },
      levels: [
        {
          id: "ground",
          height: 2.5,
          rooms: [{ id: "hall", outline: box(10, 10, 4, 3) }],
        },
      ],
    };
    const place = compile([
      { id: "house", content: house },
      {
        id: "land",
        content: terrain({
          pads: [
            {
              id: "yard",
              area: { type: "entry", entry: "house" },
              grade: GRADE,
              open: true,
            },
          ],
        }),
      },
    ]);
    assert.ok(
      vclose(at(place, "land/pads/yard"), { x: 12, y: 0, z: 11.5 }),
    );
    const land = {
      id: "land",
      surfaces: place.stage.space!.surfaces.filter(({ id }) =>
        id.startsWith("yard/land/"),
      ),
      walkable: place.stage.space!.walkable.filter((id) =>
        id.startsWith("yard/land/"),
      ),
    };
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(land);
    assert.equal(heightAt(12, 11.5), null);
    assert.ok(nclose(heightAt(5, 5)!, 0, 1e-9));
  });

  it("names a terrain anchor that no entry gives", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          pads: [
            {
              id: "p",
              area: {
                type: "outline",
                outline: box(2, 2, 2, 2),
                on: "ghost",
              },
              grade: GRADE,
            },
            {
              id: "q",
              area: { type: "outline", outline: box(6, 2, 2, 2) },
              height: { type: "anchor", anchor: "ghost" },
              grade: GRADE,
            },
          ],
          paths: [
            {
              id: "way",
              points: [
                { type: "anchor", anchor: "ghost" },
                { type: "local", x: 20, z: 10, height: 0 },
              ],
              width: 1,
              grade: GRADE,
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [
        ["entries.land.content.pads.p.area.on", "ghost"],
        ["entries.land.content.pads.q.height.anchor", "ghost"],
        ["entries.land.content.paths.way.points.0", "ghost"],
      ],
    );
  });

  it("refuses a planting whose search needs too many cells", (): void => {
    const spacing: number = 0.04;
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          plantings: [
            {
              id: "woods",
              area: box(1, 1, 38, 28),
              spacing,
              species: [{ id: "oak", model: MODEL, trunk: 0.1 }],
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.land.content.plantings.woods.spacing", spacing]],
    );
    assert.match(
      errors[0]!.reason,
      new RegExp(`more than ${TERRAIN_CELL_LIMIT}`),
    );
  });

  it("refuses unknown terrain branch types together", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          relief: {
            type: "slope",
          } as unknown as IAutoMovieEnvironmentTerrain["relief"],
          pads: [
            {
              id: "p",
              area: { type: "triangle" } as unknown as IAutoMovieEnvironmentPad["area"],
              grade: GRADE,
            },
            {
              id: "q",
              area: { type: "outline", outline: box(6, 2, 2, 2) },
              height: {
                type: "elevation",
                height: 2,
              } as unknown as NonNullable<IAutoMovieEnvironmentPad["height"]>,
              grade: GRADE,
            },
          ],
          paths: [
            {
              id: "way",
              points: [
                {
                  type: "world",
                  x: 0,
                  z: 0,
                } as unknown as IAutoMovieEnvironmentPathPoint,
                { type: "local", x: 20, z: 10, height: 0 },
              ],
              width: 1,
              grade: GRADE,
            },
          ],
          plantings: [
            {
              id: "woods",
              area: { type: "patch" } as unknown as IAutoMovieEnvironmentPlanting["area"],
              species: [{ id: "oak", model: MODEL, trunk: 0.1 }],
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [
        path.slice("entries.land.content.".length),
        value,
      ]),
      [
        ["relief.type", "slope"],
        ["pads.p.area.type", "triangle"],
        ["pads.q.height.type", "elevation"],
        ["paths.way.points.0.type", "world"],
        ["plantings.woods.area.type", "patch"],
      ],
    );
  });

  it("refuses non-finite and non-positive terrain fields in declaration order", (): void => {
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          width: Number.NaN,
          depth: 0,
          tolerance: Number.POSITIVE_INFINITY,
          relief: {
            type: "plane",
            height: Number.NaN,
            risePerX: Number.POSITIVE_INFINITY,
            risePerZ: Number.NEGATIVE_INFINITY,
          },
          pads: [
            {
              id: "pad",
              area: { type: "outline", outline: box(2, 2, 2, 2) },
              height: { type: "local", height: Number.NaN },
              grade: { margin: -1, shoulder: Number.NaN, cut: 0, fill: -2 },
            },
          ],
          paths: [
            {
              id: "way",
              points: [
                {
                  type: "local",
                  x: Number.NaN,
                  z: 0,
                  height: Number.POSITIVE_INFINITY,
                },
                { type: "local", x: 20, z: 10, height: 0 },
              ],
              width: 0,
              maximumSlope: -1,
              grade: { cut: 0.5, fill: 0.5 },
            },
          ],
          water: [
            {
              id: "pond",
              outline: box(5, 5, 2, 2),
              height: Number.NaN,
              grade: { cut: 0.5, fill: 0.5 },
              finish: PAINT,
            },
          ],
          amenities: [
            {
              id: "gate",
              at: { x: Number.NaN, z: 0 },
              heading: Number.POSITIVE_INFINITY,
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path.slice("entries.land.content.".length)),
      [
        "width",
        "depth",
        "tolerance",
        "relief.height",
        "relief.risePerX",
        "relief.risePerZ",
        "pads.pad.grade.margin",
        "pads.pad.grade.shoulder",
        "pads.pad.grade.cut",
        "pads.pad.grade.fill",
        "pads.pad.height.height",
        "paths.way.width",
        "paths.way.maximumSlope",
        "paths.way.points.0.x",
        "paths.way.points.0.height",
        "water.pond.height",
        "amenities.gate.at.x",
        "amenities.gate.heading",
      ],
    );
    assert.ok(
      Number.isNaN(
        Number(errors.find(({ path }) => path.endsWith("width"))!.value),
      ),
    );
  });

  it("keeps ground inside a region's hole", (): void => {
    const outline = {
      type: "polygon" as const,
      vertices: [
        { x: 5, z: 5 },
        { x: 15, z: 5 },
        { x: 15, z: 15 },
        { x: 5, z: 15 },
      ],
      holes: [
        [
          { x: 8, z: 8 },
          { x: 12, z: 8 },
          { x: 12, z: 12 },
          { x: 8, z: 12 },
        ],
      ],
    };
    const place = compile([
      {
        id: "land",
        content: terrain({
          regions: [{ id: "lawn", outline, finish: PAINT }],
        }),
      },
    ]);
    const space = place.stage.space!;
    const lawn = space.surfaces.find(
      ({ id }) => id === "yard/land/regions/lawn",
    )!;
    assert.equal(lawn.holes?.length, 1);
    assert.ok(space.walkable.includes("yard/land/regions/lawn"));
    assert.ok(space.walkable.includes("yard/land/ground"));
    const heightAt = AutoMovieCoreSpace.prepareHeightAt({
      id: "lawn",
      surfaces: [lawn],
      walkable: [lawn.id],
    });
    assert.equal(heightAt(10, 10), null);
    assert.ok(nclose(heightAt(6, 6)!, 0, 1e-9));
  });

  it("refuses a path that crosses a hole and a turned terrain frame", (): void => {
    const crossing = refuse([
      {
        id: "land",
        content: terrain({
          holes: [{ id: "pit", outline: box(18, 13, 4, 4) }],
          paths: [
            {
              id: "way",
              points: [
                { type: "local", x: 10, z: 15, height: 0 },
                { type: "local", x: 30, z: 15, height: 0 },
              ],
              width: 1,
              grade: GRADE,
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      crossing.map(({ path, value }) => [path, value]),
      [["entries.land.content.paths.way", "holes.pit"]],
    );
    const turned = refuse([
      {
        id: "land",
        content: terrain({}),
        place: {
          turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        },
      },
    ]);
    assert.deepEqual(
      turned.map(({ path }) => path),
      ["entries.land.content.frame"],
    );
    assert.match(turned[0]!.reason, /turned/);
  });

  it("refuses a planting count above the plant limit", (): void => {
    const count: number = TERRAIN_PLANT_LIMIT + 1;
    const errors = refuse([
      {
        id: "land",
        content: terrain({
          plantings: [
            {
              id: "woods",
              area: box(1, 1, 38, 28),
              spacing: 2,
              count,
              species: [{ id: "oak", model: MODEL, trunk: 0.1 }],
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.land.content.plantings.woods.count", count]],
    );
    assert.deepEqual(
      "feasible" in errors[0]! && errors[0]!.feasible,
      {
        kind: "range",
        minimum: 1,
        maximum: TERRAIN_PLANT_LIMIT,
        unit: "",
        whole: true,
      },
    );
  });
});

const GRADE: IAutoMovieEnvironmentGrade = { margin: 1, cut: 0.5, fill: 0.5 };

const PAINT = { color: "#40a040" };

const MASS: IAutoMovieEnvironmentMass = {
  type: "mass",
  outline: box(-2, -2, 4, 4),
  height: 3,
  finish: { color: "#808080" },
};

const MODEL = {
  type: "compiled",
  model: {
    id: "tree",
    name: "tree",
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  } satisfies IAutoMovieModel,
} as const;

function box(
  x: number,
  z: number,
  width: number,
  depth: number,
): { type: "rectangle"; x: number; z: number; width: number; depth: number } {
  return { type: "rectangle", x, z, width, depth };
}

function terrain(
  rest: Partial<IAutoMovieEnvironmentTerrain>,
): IAutoMovieEnvironmentTerrain {
  return {
    type: "terrain",
    width: 40,
    depth: 30,
    relief: { type: "plane" },
    finish: { color: "#806040" },
    tolerance: 0.05,
    ...rest,
  };
}

function at(
  place: IAutoMovieCompiledEnvironment,
  anchor: string,
): IAutoMovieVector3 {
  return place.anchors[anchor]!.translation;
}

function meshOf(
  place: IAutoMovieCompiledEnvironment,
  id: string,
): { positions: number[]; indices: number[] } {
  const model = place.runtime.models.find((one): boolean => one.id === id)!;
  const { geometry } = model.parts[0]!;
  assert.ok(geometry.type === "mesh" && geometry.mesh.indices !== null);
  return { positions: geometry.mesh.positions, indices: geometry.mesh.indices };
}

function compile(
  entries: IAutoMovieEnvironmentEntry[],
  seed?: number,
): IAutoMovieCompiledEnvironment {
  const result = compileEnvironment(
    { id: "yard", entries, ...(seed === undefined ? {} : { seed }) },
    createEnvironmentMemory(),
  );
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function refuse(
  entries: IAutoMovieEnvironmentEntry[],
): readonly IAutoMovieError[] {
  const result = compileEnvironment(
    { id: "yard", entries },
    createEnvironmentMemory(),
  );
  assert.ok(!result.success);
  return result.errors;
}
