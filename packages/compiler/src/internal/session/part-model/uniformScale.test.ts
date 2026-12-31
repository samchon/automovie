import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, saloonModel, saloonRooms } from "../../test/saloonRooms";
import { createBlockRig } from "../../test/trial/createBlockRig";
import type { IPartModelSource } from "./IPartModelSource";
import { bindPartSpace } from "./bindPartSpace";
import { bindPartTree } from "./bindPartTree";
import { resolveOccurrenceScale } from "./resolveOccurrenceScale";

const ORIGIN_FRAME = { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const };
const PORT = { frame: ORIGIN_FRAME, accepts: "both" as const };

function densityBoxModel(
  id: string,
  size: number = 1,
  densityKgM3: number = 1000,
  scale?: number,
): IAutoMoviePartModel {
  const leaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: size, height: size, depth: size },
      weight: { type: "density", kgPerM3: densityKgM3 },
    },
    ports: {
      base: { frame: { xyz: [0, -size / 2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      middle: PORT,
    },
    sites: {
      middle: { frame: ORIGIN_FRAME, surface: { type: "point" } },
    },
  };
  return {
    type: "part-model",
    id,
    root: {
      part: leaf,
      ...(scale !== undefined ? { scale } : {}),
    },
  };
}

describe("Uniform scale (#8814) Compiler contract and public controls", (): void => {
  test("bindPartTree validates scale, folds reference scale into given.scale without double-scaling, preserves raw fallback, inline and copies", (): void => {
    const baseBox = densityBoxModel("box", 1).root;
    const models: IPartModelSource = {
      resolve: (id) => (id === "box" ? baseBox : null),
      outline: () => ({ cyclic: false, draws: false }),
    };

    const assembly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "inlineOk",
      uses: {
        inlineOk: { ...baseBox, scale: 1 / 87 },
        refScaled: {
          part: { type: "reference", target: "part-model", id: "box" },
          scale: 20,
        },
        refMissing: {
          part: { type: "reference", target: "part-model", id: "missing" },
          scale: 2,
        },
        copiedInline: {
          ...baseBox,
          scale: 0.5,
          copies: [{ key: "a", frame: ORIGIN_FRAME }, { key: "b", frame: ORIGIN_FRAME }],
        },
        badZero: { ...baseBox, scale: 0 },
        badNeg: { ...baseBox, scale: -2 },
        badNaN: { ...baseBox, scale: Number.NaN },
        badInf: { ...baseBox, scale: Number.POSITIVE_INFINITY },
      },
      joins: {},
    };

    const bound = bindPartTree("root", { part: assembly }, models);
    assert.deepEqual(
      bound.errors.map((e) => [e.kind, e.segments]),
      [
        ["range", ["root", "part", "uses", "badZero", "scale"]],
        ["range", ["root", "part", "uses", "badNeg", "scale"]],
        ["range", ["root", "part", "uses", "badNaN", "scale"]],
        ["range", ["root", "part", "uses", "badInf", "scale"]],
      ],
    );
    assert.ok(bound.root.part.type === "assembly");
    // Valid inline scale preserved; invalid scales stripped so siblings remain intact.
    assert.equal(bound.root.part.uses.inlineOk?.scale, 1 / 87);
    assert.equal(bound.root.part.uses.badZero?.scale, undefined);
    // Resolved reference folds scale into `referenceAt.given.scale` and strips node `scale`.
    assert.equal(bound.root.part.uses.refScaled?.scale, undefined);
    assert.equal(bound.referenceAt(["root", "refScaled"])?.given?.scale, 20);
    // Missing/unresolved reference preserves raw fallback scale.
    assert.equal(bound.root.part.uses.refMissing?.scale, 2);
    // Keyed copies preserve scale on both the copy container and each bound copy.
    assert.equal(bound.root.part.uses.copiedInline?.scale, 0.5);
    assert.equal(bound.copyAt(["root", "copiedInline[a]"])?.scale, 0.5);
    assert.equal(bound.copyAt(["root", "copiedInline[b]"])?.scale, 0.5);

    // Multiplying `given.scale` with `root.scale` normalizes `1` to `undefined`.
    const nested = bindPartTree(
      "nested",
      { ...baseBox, scale: 0.5 },
      models,
      { values: {}, units: {}, scale: 4 },
    );
    assert.deepEqual(nested.errors, []);
    assert.equal(nested.root.scale, 2);

    const canceled = bindPartTree(
      "canceled",
      { ...baseBox, scale: 0.5 },
      models,
      { values: {}, units: {}, scale: 2 },
    );
    assert.deepEqual(canceled.errors, []);
    assert.equal(canceled.root.scale, undefined);
  });

  test("bindPartSpace forwards space quantities into use bindings, preserves stripped scaleAt(path), and isolates shared spaces at 1/87 and 20", (): void => {
    const baseBox = densityBoxModel("box", 1).root;
    const models: IPartModelSource = {
      resolve: (id) => (id === "box" ? baseBox : null),
      outline: () => ({ cyclic: false, draws: false }),
    };

    const sharedHouse: IAutoMoviePartSpace = {
      type: "space",
      id: "house",
      draw: {
        family: "house",
        units: { span: "m" },
        fixed: { span: 3 },
      },
      places: [
        {
          name: "refBox",
          frame: ORIGIN_FRAME,
          use: {
            part: { type: "reference", target: "part-model", id: "box" },
            bindings: { w: { dimension: "span" } },
          },
        },
        {
          name: "explicitWin",
          frame: ORIGIN_FRAME,
          use: {
            part: { type: "reference", target: "part-model", id: "box" },
            values: { span: 0.75 },
          },
        },
      ],
    };

    const parent: IAutoMoviePartSpace = {
      type: "space",
      id: "world",
      places: [],
      children: [
        { name: "mini", scale: 1 / 87, frame: ORIGIN_FRAME, space: sharedHouse },
        { name: "giant", scale: 20, frame: { xyz: [10, 0, 0], xyzw: [0, 0, 0, 1] }, space: sharedHouse },
      ],
    };

    const bound = bindPartSpace(parent, models);
    assert.deepEqual(bound.errors, []);
    // Stripped occurrence scale preserved through `scaleAt(path)` and `referenceAt(path).given.scale`.
    assert.ok(Math.abs((bound.scaleAt(["mini", "refBox"]) ?? 0) - 1 / 87) < 1e-12);
    assert.equal(bound.scaleAt(["giant", "refBox"]), 20);
    assert.ok(
      Math.abs(
        (bound.referenceAt([JSON.stringify(["mini", "refBox"])])?.given?.scale ?? 0) - 1 / 87,
      ) < 1e-12,
    );
    assert.equal(
      bound.referenceAt([JSON.stringify(["giant", "refBox"])])?.given?.scale,
      20,
    );
    // Space quantity `span = 3` reaches `use.bindings.w` while explicit `use.values.span = 0.75` wins.
    assert.equal(
      bound.referenceAt([JSON.stringify(["mini", "refBox"])])?.given?.values.w,
      3,
    );
    assert.equal(
      bound.referenceAt([JSON.stringify(["mini", "explicitWin"])])?.given?.values.span,
      0.75,
    );
    // Pure declaration helper matches accumulated scale.
    assert.ok(Math.abs((resolveOccurrenceScale(parent, ["mini", "refBox"])?.scale ?? 0) - 1 / 87) < 1e-12);
    assert.equal(resolveOccurrenceScale(parent, ["giant", "refBox"])?.scale, 20);
    assert.equal(resolveOccurrenceScale(parent, ["giant", "refBox"])?.referenceId, "box");
  });

  test.each([8, 16] as const)(
    "shares one partModel.compile per distinct (id, scope, scale) across %i identical scaled uses and matches analytic s, s^3, s^5 laws with scale edit/undo (#8814)",
    (count): void => {
      const runs: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") runs.push(name);
        },
      });
      using fresh = new AutoMovieCompiler({ capacity: 0 });

      const base = densityBoxModel("cube1m", 1, 1000);
      const makeRow = (scale: number): IAutoMoviePartModel => ({
        type: "part-model",
        id: "scaledRow",
        root: {
          part: {
            type: "assembly",
            base: "item0",
            uses: Object.fromEntries(
              Array.from({ length: count }, (_, i): readonly [string, IAutoMoviePartUse] => [
                `item${i}`,
                { part: { type: "reference", target: "part-model", id: "cube1m" }, scale },
              ]),
            ),
            joins: Object.fromEntries(
              Array.from({ length: count - 1 }, (_, i) => [
                `j${i}`,
                {
                  type: "fixed" as const,
                  from: { use: `item${i}`, name: "middle" },
                  to: { use: `item${i + 1}`, name: "middle" },
                },
              ]),
            ),
          },
        },
      });

      const miniSingle = densityBoxModel("cubeMini", 1, 1000, 1 / 87);
      const giantSingle = densityBoxModel("cubeGiant", 1, 1000, 20);
      assert.ok(compiler.parts.replace([base, miniSingle, giantSingle, makeRow(1 / 87)]).success);
      assert.ok(fresh.parts.replace([base, miniSingle, giantSingle, makeRow(1 / 87)]).success);

      // Verify exact analytic length (s), mass (s^3), and inertia (s^5) on 1 m³ 1000 kg/m³ cube.
      for (const [id, s] of [
        ["cube1m", 1],
        ["cubeMini", 1 / 87],
        ["cubeGiant", 20],
      ] as const) {
        const ext = compiler.model.product({ target: "part-model", id }, { type: "restExtent" });
        const props = compiler.model.product({ target: "part-model", id }, { type: "properties" });
        assert.ok(ext.success && props.success && props.value !== null);
        const spanX: number = ext.value.max.x - ext.value.min.x;
        assert.ok(Math.abs(spanX - s) <= 1e-9 * Math.max(1, s), `spanX ${spanX} vs ${s}`);
        const expectedMass: number = 1000 * s * s * s;
        assert.ok(
          Math.abs(props.value.mass - expectedMass) <= 1e-6 * expectedMass,
          `mass ${props.value.mass} vs ${expectedMass}`,
        );
        const expectedInertia: number = (expectedMass * s * s) / 6;
        assert.ok(
          Math.abs(props.value.inertia.xx - expectedInertia) <= 1e-5 * expectedInertia,
          `inertia.xx ${props.value.inertia.xx} vs ${expectedInertia}`,
        );
        assert.ok(
          Math.abs(props.value.inertia.yy - expectedInertia) <= 1e-5 * expectedInertia,
          `inertia.yy ${props.value.inertia.yy} vs ${expectedInertia}`,
        );
        assert.ok(
          Math.abs(props.value.inertia.zz - expectedInertia) <= 1e-5 * expectedInertia,
          `inertia.zz ${props.value.inertia.zz} vs ${expectedInertia}`,
        );
      }

      // N / 2N identical scaled references share ONE `partModel.compile` for `cube1m` at `1/87`.
      runs.length = 0;
      const rowMini = compiler.model.product(
        { target: "part-model", id: "scaledRow" },
        { type: "restExtent" },
      );
      assert.ok(rowMini.success);
      // 1 compile for `scaledRow` + 1 shared compile for `cube1m` at scale `1/87`.
      assert.equal(runs.filter((n) => n === "partModel.compile").length, 2);

      // Scale-only edit (`1/87 -> 20 -> 1/87` undo) matches fresh `capacity: 0` identically.
      assert.ok(compiler.parts.update(makeRow(20)).success);
      assert.ok(fresh.parts.update(makeRow(20)).success);
      const rowGiant = compiler.model.product(
        { target: "part-model", id: "scaledRow" },
        { type: "restExtent" },
      );
      assert.ok(rowGiant.success);
      assert.deepEqual(
        rowGiant,
        fresh.model.product({ target: "part-model", id: "scaledRow" }, { type: "restExtent" }),
      );

      runs.length = 0;
      assert.ok(compiler.parts.update(makeRow(1 / 87)).success);
      assert.ok(fresh.parts.update(makeRow(1 / 87)).success);
      const rowUndone = compiler.model.product(
        { target: "part-model", id: "scaledRow" },
        { type: "restExtent" },
      );
      assert.ok(rowUndone.success);
      assert.deepEqual(rowUndone, rowMini);
      assert.deepEqual(
        rowUndone,
        fresh.model.product({ target: "part-model", id: "scaledRow" }, { type: "restExtent" }),
      );
    },
  );

  test("disambiguates the same part-model reference at scale 1 and 2 inside one environment entry across reorder and undo (#8814)", (): void => {
    using compiler = new AutoMovieCompiler();
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    const crate = densityBoxModel("crate", 0.5, 500);
    assert.ok(compiler.parts.replace([crate]).success);
    assert.ok(fresh.parts.replace([crate]).success);

    const makeEnv = (reordered: boolean): IAutoMovieEnvironmentDeclaration => {
      const unitPiece = {
        id: "unit",
        model: {
          part: { type: "reference" as const, target: "part-model" as const, id: "crate" },
          scale: 1,
        },
        relation: { type: "at" as const, at: { x: -2, z: 0 } },
      };
      const doublePiece = {
        id: "double",
        model: {
          part: { type: "reference" as const, target: "part-model" as const, id: "crate" },
          scale: 2,
        },
        relation: { type: "at" as const, at: { x: 2, z: 0 } },
      };
      return {
        type: "environment",
        id: "scaled-pieces-env",
        entries: [
          {
            type: "place",
            id: "hall",
            content: {
              type: "furnishing",
              room: { type: "size", width: 12, depth: 12 },
              pieces: reordered ? [doublePiece, unitPiece] : [unitPiece, doublePiece],
            },
          },
        ],
      };
    };

    const first = compiler.environment.compile(makeEnv(false));
    assert.ok(first.success, JSON.stringify(first.success ? null : first.errors));
    assert.deepEqual(first, fresh.environment.compile(makeEnv(false)));

    const reordered = compiler.environment.compile(makeEnv(true));
    assert.ok(reordered.success, JSON.stringify(reordered.success ? null : reordered.errors));
    assert.deepEqual(reordered, fresh.environment.compile(makeEnv(true)));

    const undone = compiler.environment.compile(makeEnv(false));
    assert.ok(undone.success);
    assert.deepEqual(undone, first);
  });

  test("scales replacement rigs in parts.scene, rejects mismatched raw rigs, and proves miniature (1/87) and giant (20) clearance without relaxing gap (#8814)", (): void => {
    using compiler = new AutoMovieCompiler();
    const crate1m = densityBoxModel("crate1m", 0.2, 500);
    const door = saloonModel();
    assert.ok(compiler.parts.replace([door, crate1m]).success);

    // 1. Replacement mismatch: a fixed inline rig cannot silently replace a scaled occurrence.
    const scaledSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "mini-parent",
      places: [],
      children: [
        {
          name: "scaled",
          scale: 2,
          frame: { xyz: [5, 0, 0], xyzw: [0, 0, 0, 1] },
          space: {
            type: "space",
            id: "deck-host",
            places: [
              {
                name: "deck",
                frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
                use: { part: { type: "reference", target: "part-model", id: "crate1m" } },
              },
            ],
          },
        },
      ],
    };

    const badReplace = compiler.parts.scene({
      space: scaledSpace,
      bodies: [
        {
          id: "deckBody",
          fixed: true,
          rig: createBlockRig({ id: "raw", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
          replaces: { path: ["scaled", "deck"], iterations: [] },
        },
        {
          id: "viewer",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "crate1m" },
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      ],
      bindings: [],
      attachments: [],
      statements: [],
      seconds: 1,
      body: "viewer",
      request: { ports: ["middle"], controls: [] },
    });
    assert.equal(badReplace.success, false);
    assert.ok(
      badReplace.errors.some(
        (e) => e.kind === "conflict" && e.segments.join(".") === "bodies.0.replaces",
      ),
      JSON.stringify(badReplace.errors),
    );

    // 2. Part-model replacement in 2x child space inherits scale while preserving parent translation (5 + 2*1 = 7).
    const goodReplace = compiler.parts.scene({
      space: scaledSpace,
      bodies: [
        {
          id: "deckBody",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "crate1m" },
          replaces: { path: ["scaled", "deck"], iterations: [] },
        },
      ],
      bindings: [],
      attachments: [],
      statements: [],
      seconds: 1,
      body: "deckBody",
      request: { ports: ["middle"], controls: [] },
    });
    assert.ok(goodReplace.success, JSON.stringify(goodReplace.success ? null : goodReplace.errors));
    try {
      const w = goodReplace.value.world("deckBody", 0);
      assert.ok(w.success);
      assert.ok(Math.abs(w.value.frame.xyz[0] - 7) < 1e-9);
    } finally {
      goodReplace.value.close();
    }

    // 3. Miniature (1/87) and giant (20) opening clearance: closed saloon leaves sit at
    //    x_plan in [3.98*s, 4.02*s], y in [0.4*s, 1.6*s], z in [1.55*s, 2.45*s].
    //    A 0.2*s cube centered at (4.12*s + g, 1*s, 2*s) stays 0.35*s clear of jambs and
    //    faces the closed leaves at exact separation g = 0.001*s along +X:
    //    clears g/2, blocks 2*g with a witness, fixed 0.001 m blocks miniature and clears giant,
    //    and distinguishes exact touch (0 m separation) from positive separation g.
    for (const s of [1 / 87, 20] as const) {
      const g: number = 0.001 * s;
      const baseSaloon = saloonRooms();
      const openingPath: readonly [string, ...string[]] = ["s", "r0", ...SALOON];
      const probeFrameX = (sep: number): number => 4.12 * s + sep;
      const makeClearanceScene = (sep: number): IAutoMoviePartScene => ({
        space: {
          type: "space",
          id: `scaled-saloon-${s}-${sep}`,
          places: [],
          children: [
            {
              name: "s",
              scale: s,
              frame: ORIGIN_FRAME,
              space: {
                ...baseSaloon,
                places: [
                  ...baseSaloon.places,
                  {
                    name: "probeOcc",
                    frame: { xyz: [4.12 + sep / s, 1, 2], xyzw: [0, 0, 0, 1] },
                    use: { part: { type: "reference", target: "part-model", id: "crate1m" } },
                  },
                ],
              },
            },
          ],
        },
        bodies: [
          {
            id: "door",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "saloon" },
            replaces: { path: openingPath, iterations: [] },
          },
          {
            id: "probe",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "crate1m" },
            replaces: { path: ["s", "probeOcc"], iterations: [] },
            start: {
              in: { type: "world" },
              place: {
                position: { x: probeFrameX(sep), y: s, z: 2 * s },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          } satisfies IAutoMovieStagingBody,
        ],
        bindings: [],
        attachments: [],
        statements: [],
        seconds: 1,
        body: "door",
        request: { ports: ["leftTip", "rightTip"], controls: ["left", "right"] },
      });

      const played = compiler.parts.scene(makeClearanceScene(g));
      assert.ok(played.success, JSON.stringify(played.success ? null : played.errors));
      try {
        const halfGap = played.value.clearance({
          path: openingPath,
          bodies: ["probe"],
          from: 0,
          to: 1,
          gap: g / 2,
        });
        assert.ok(halfGap.success, `expected clear at g/2 (${g / 2}) for scale=${s}: ${JSON.stringify(halfGap)}`);
        assert.equal(halfGap.value.type, "clear");

        const doubleGap = played.value.clearance({
          path: openingPath,
          bodies: ["probe"],
          from: 0,
          to: 1,
          gap: 2 * g,
        });
        assert.ok(doubleGap.success);
        assert.equal(doubleGap.value.type, "blocked");
        assert.ok(doubleGap.value.gapUpperBound < 2 * g);

        const world1mm = played.value.clearance({
          path: openingPath,
          bodies: ["probe"],
          from: 0,
          to: 1,
          gap: 0.001,
        });
        assert.ok(world1mm.success);
        if (s < 1) {
          assert.equal(world1mm.value.type, "blocked");
        } else {
          assert.equal(world1mm.value.type, "clear");
        }
      } finally {
        played.value.close();
      }

      // Exact touch (0 m separation) blocks `g / 2` with a near-zero witness.
      const touching = compiler.parts.scene(makeClearanceScene(0));
      assert.ok(touching.success, JSON.stringify(touching.success ? null : touching.errors));
      try {
        const touchedGap = touching.value.clearance({
          path: openingPath,
          bodies: ["probe"],
          from: 0,
          to: 1,
          gap: g / 2,
        });
        assert.ok(touchedGap.success);
        assert.equal(touchedGap.value.type, "blocked");
        assert.ok(touchedGap.value.gapUpperBound <= 1e-6 * Math.max(1, s));
      } finally {
        touching.value.close();
      }
    }
  });

  test.each([20, 1 / 87])("scales layout slot bounds with the receiver at %d", (scale) => {
    using compiler = new AutoMovieCompiler();
    const base = densityBoxModel("box", 1);
    assert.ok(compiler.parts.replace([base]).success);
    const check = (factor: number, expression: boolean) => {
      const layout: IAutoMoviePartSpace.Layout = {
        type: "environment", id: "shelf",
        entries: [1, factor].map((size, i) => ({
          type: "place", id: i ? "changed" : "fixed",
          place: { offset: { x: 4 * i, y: 0, z: 0 } },
          content: {
            type: "object",
            model: {
              part: { type: "reference", target: "part-model", id: "box" }, scale: size,
              slot: { demand: { maxSize: { x: expression ? { dimension: "width" } : 1.01 } } },
            },
          },
        })),
      };
      const result = compiler.environment.compile({
        type: "environment", id: "gallery", entries: [],
        space: { type: "space", id: "floor", places: [], children: [{
          name: "shelf", scale, frame: ORIGIN_FRAME,
          space: {
            type: "space", id: "inside", places: [], layout,
            draw: { family: "unit", units: { width: "m" }, fixed: { width: 1.01 } },
          },
        }] },
      });
      assert.ok(result.value, JSON.stringify(result.success ? [] : result.errors));
      const widths = result.value.placements.map(({ bounds }) => bounds!.max.x - bounds!.min.x);
      assert.equal(widths.length, 2);
      for (const [index, width] of widths.entries())
        assert.ok(Math.abs(width - scale * (index ? factor : 1)) < 1e-9, JSON.stringify(widths));
      assert.equal(result.success, factor <= 1.01, JSON.stringify(result.success ? [] : result.errors));
      if (!result.success) {
        assert.equal(result.errors.length, 1);
        assert.ok(result.errors[0]!.segments.includes("changed") && result.errors[0]!.segments.at(-1) === "x");
      }
      return widths;
    };
    for (const expression of [false, true]) {
      const before = check(1, expression);
      check(1.5, expression);
      assert.deepEqual(check(1, expression), before);
    }
  });

  test("deduplicates invalid child.scale findings while keeping sibling spaces intact, scales slot maxSize bounds, and scales nested fills by s^3 (#8814)", (): void => {
    using compiler = new AutoMovieCompiler();
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    const box1m = densityBoxModel("box1m", 1, 1000);
    const box15m = densityBoxModel("box15m", 1.5, 1000);

    // 1. Nested fill model scaled at 1 vs 2: fill mass scales by s^3 (8x) and caches independently.
    const makeTank = (id: string, scale?: number): IAutoMoviePartModel => ({
      type: "part-model",
      id,
      root: {
        ...(scale !== undefined ? { scale } : {}),
        part: {
          type: "assembly",
          base: "shell",
          uses: {
            shell: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 1, height: 1, depth: 1 },
                  weight: { type: "measured", kg: 2 },
                },
                ports: { base: PORT },
              },
            },
          },
          joins: {},
          rig: {
            channels: [{ id: "level", range: { least: 0, most: 1 }, unit: "share", rest: 0.5 }],
          },
          outputs: [
            {
              channel: "level",
              factor: 1,
              to: {
                type: "fill",
                part: "shell",
                share: 0.5,
                density: 1000,
              },
            },
          ],
        },
      },
    });
    const tank1 = makeTank("tank1", 1);
    const tank2 = makeTank("tank2", 2);
    assert.ok(compiler.parts.replace([box1m, box15m, tank1, tank2]).success);
    assert.ok(fresh.parts.replace([box1m, box15m, tank1, tank2]).success);

    const fills1 = compiler.model.product({ target: "part-model", id: "tank1" }, { type: "fills" });
    const fills2 = compiler.model.product({ target: "part-model", id: "tank2" }, { type: "fills" });
    assert.ok(fills1.success && fills2.success);
    assert.equal(fills1.value.length, 1);
    assert.equal(fills2.value.length, 1);
    const m1 = fills1.value[0]!.rows.at(-1)!.mass.mass;
    const m2 = fills2.value[0]!.rows.at(-1)!.mass.mass;
    assert.ok(Math.abs(m2 / m1 - 8) <= 1e-4, `expected 8x fill mass ratio, got ${m2} / ${m1}`);
    assert.deepEqual(fills2, fresh.model.product({ target: "part-model", id: "tank2" }, { type: "fills" }));

    // 2. Scaled slot.demand.maxSize inside 20x and 1/87 child spaces admits 1m box and rejects 1.5m box.
    for (const s of [1 / 87, 20] as const) {
      const slotSpace = (modelId: string): IAutoMoviePartSpace => ({
        type: "space",
        id: `slot-space-${s}-${modelId}`,
        places: [],
        children: [
          {
            name: "scaledRoom",
            scale: s,
            frame: ORIGIN_FRAME,
            space: {
              type: "space",
              id: "inner",
              places: [
                {
                  name: "bay",
                  frame: ORIGIN_FRAME,
                  use: {
                    part: { type: "reference", target: "part-model", id: modelId },
                    slot: { demand: { maxSize: { x: 1.01, y: 1.01, z: 1.01 } } },
                  },
                },
              ],
            },
          },
        ],
      });
      const fitEnv: IAutoMovieEnvironmentDeclaration = {
        type: "environment",
        id: `slot-fit-${s}`,
        entries: [],
        space: slotSpace("box1m"),
      };
      const overEnv: IAutoMovieEnvironmentDeclaration = {
        type: "environment",
        id: `slot-over-${s}`,
        entries: [],
        space: slotSpace("box15m"),
      };
      const fitRes = compiler.environment.compile(fitEnv);
      assert.ok(fitRes.success, JSON.stringify(fitRes.success ? null : fitRes.errors));
      const overRes = compiler.environment.compile(overEnv);
      assert.equal(overRes.success, false);
      assert.ok(
        overRes.errors.some((e) => e.kind === "range"),
        JSON.stringify(overRes.errors),
      );
    }

    // 3. Invalid child.scale emits ONE deduplicated range finding at children.0.scale while sibling survives.
    const invalidChildEnv: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "invalid-child-scale-env",
      entries: [],
      space: {
        type: "space",
        id: "mixed-scale-root",
        places: [],
        children: [
          {
            name: "broken",
            scale: 0,
            frame: ORIGIN_FRAME,
            space: {
              type: "space",
              id: "broken-inner",
              places: [
                {
                  name: "item",
                  frame: ORIGIN_FRAME,
                  use: { part: { type: "reference", target: "part-model", id: "box1m" } },
                },
              ],
            },
          },
          {
            name: "validSibling",
            scale: 2,
            frame: { xyz: [5, 0, 0], xyzw: [0, 0, 0, 1] },
            space: {
              type: "space",
              id: "ok-inner",
              places: [
                {
                  name: "deck",
                  frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
                  use: { part: { type: "reference", target: "part-model", id: "box1m" } },
                },
              ],
            },
          },
        ],
      },
    };
    const mixedRes = compiler.environment.compile(invalidChildEnv);
    assert.equal(mixedRes.success, false);
    const scaleErrors = mixedRes.errors.filter(
      (e) => e.kind === "range" || (e.causes ?? []).some((c) => c.kind === "range"),
    );
    assert.equal(scaleErrors.length, 1, JSON.stringify(mixedRes.errors));
  });
});
