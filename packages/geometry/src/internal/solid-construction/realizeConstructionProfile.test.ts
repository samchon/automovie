import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionTrim,
  IAutoMovieConstructionView,
} from "@automovie/interface";

import { AutoMovieGeometryConstruction } from "../../geometry/construction/AutoMovieGeometryConstruction";
import { AutoMovieGeometryViewLoft } from "../../geometry/loft/AutoMovieGeometryViewLoft";
import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import type { IRealizationProfiler } from "./IRealizationProfiler";
import { createRealizationProfiler } from "./createRealizationProfiler";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieViewLoft } from "../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";

const partConstructionViews = AutoMovieGeometrySolidConstructionOperations.partConstructionViews;

describe("realizeConstruction opt-in profiling", (): void => {
  /** Sum exclusive milliseconds across every entry of a phase or family map. */
  function sumExclusive(
    entries: readonly { readonly exclusiveMs: number }[],
  ): number {
    let total: number = 0;
    for (const entry of entries) total += entry.exclusiveMs;
    return total;
  }

  /** Build a cylinder merge or diff node using identical synthetic primitives. */
  function joinTree(
    kind: "merge" | "diff",
    name: string,
  ): IAutoMovieConstructionJoin {
    const beam: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "beam",
      {
        origin: { x: -0.1, y: 0, z: 0 },
        u: { x: 0, y: 0, z: 1 },
        v: { x: 0, y: 1, z: 0 },
      },
      0.03,
      0.2,
    );
    const post: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "post",
      {
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 0, y: 1, z: 0 },
        v: { x: 1, y: 0, z: 0 },
      },
      0.015,
      0.08,
    );
    const root: IAutoMovieConstructionJoin = ConstructionShapes.join(
      kind,
      name,
      beam,
      post,
      {
        partFace: "post",
        hostFace: "beam",
        part: { station: 0.031, phase: Math.PI / 2 },
        host: { station: 0.115, phase: 0.01 },
      },
      {
        part: { type: "chord", value: 0.005 },
        host: { type: "chord", value: 0.005 },
      },
    ) as IAutoMovieConstructionJoin;
    root.fair = 0.004;
    return root;
  }

  /** Build a cylinder with one elliptical trim hole. */
  function trimTree(): IAutoMovieConstruction {
    const beam: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "beam",
      {
        origin: { x: -0.1, y: 0, z: 0 },
        u: { x: 0, y: 0, z: 1 },
        v: { x: 0, y: 1, z: 0 },
      },
      0.03,
      0.2,
    );
    const r: number = 0.03;
    const count: number = 8;
    const landmarks: IAutoMovieConstructionTrim["landmarks"] = Array.from(
      { length: count },
      (_: unknown, k: number): IAutoMovieConstructionTrim["landmarks"][number] => {
        const a: number = (2 * Math.PI * k) / count;
        const station: number = 0.1 + 0.01 * Math.cos(a);
        const phase: number = 0.25 * Math.sin(a);
        return {
          x: -0.1 + station,
          y: r * Math.sin(phase),
          z: r * Math.cos(phase),
        };
      },
    );
    const guesses: IAutoMovieConstructionTrim["guesses"] = Array.from(
      { length: count },
      (_: unknown, k: number): IAutoMovieConstructionTrim["guesses"][number] => {
        const a: number = (2 * Math.PI * k) / count;
        return {
          station: 0.1 + 0.01 * Math.cos(a),
          phase: 0.25 * Math.sin(a),
        };
      },
    );
    const root: IAutoMovieConstructionTrim = {
      type: "trim",
      name: "cut.hole",
      host: beam,
      face: "beam",
      landmarks,
      guesses,
    };
    return { name: "trimmed", root };
  }

  test("stack profiler subtracts nested children without double counting even when throwing", (): void => {
    let clock: number = 100;
    const profile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const profiler: IRealizationProfiler = createRealizationProfiler(
      profile,
      (): number => clock,
    );

    profiler.measure("outer", "body", "construction", (): void => {
      clock += 3;
      profiler.measure("merge.normals", "blend.a", "merge", (): void => {
        clock += 2;
        profiler.measure("merge.normals.rail", "blend.a", "merge", (): void => {
          clock += 7;
        });
        clock += 1;
        profiler.measure("merge.normals.ribbons", "blend.a", "merge", (): void => {
          clock += 4;
        });
      });
      clock += 5;
      assert.throws((): void => {
        profiler.measure("failing", "blend.b", "diff", (): void => {
          clock += 6;
          throw new Error("boom");
        });
      }, /boom/u);
      clock += 2;
    });

    assert.equal(profile.totalMs, 30);
    assert.equal(profile.phases["outer"]!.exclusiveMs, 10);
    assert.equal(profile.phases["merge.normals"]!.exclusiveMs, 3);
    assert.equal(profile.phases["merge.normals.rail"]!.exclusiveMs, 7);
    assert.equal(profile.phases["merge.normals.ribbons"]!.exclusiveMs, 4);
    assert.equal(profile.phases["failing"]!.exclusiveMs, 6);
    assert.equal(
      sumExclusive(Object.values(profile.phases)),
      profile.totalMs,
    );
    assert.equal(
      sumExclusive(Object.values(profile.families)),
      profile.totalMs,
    );
    assert.equal(profile.families["blend.a"]!.exclusiveMs, 14);
    assert.equal(profile.families["blend.b"]!.exclusiveMs, 6);
    assert.equal(profile.families["body"]!.exclusiveMs, 10);
  });

  test("preserves bit-identical realization output and separates merge, normals, grid, mesh and fairing", (): void => {
    const root: IAutoMovieConstructionJoin = joinTree("merge", "blend.post");
    const construction: IAutoMovieConstruction = {
      name: "merge-profile",
      root,
    };
    const grid: Map<string, IAutoMovieGeometryRealization.IFaceGrid> =
      new Map([
        ["beam", { phases: 24, stationChord: 0.002 }],
      ]);

    const baseline: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(construction, { chord: 0.002, grid });
    const profile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const measured: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(construction, {
        chord: 0.002,
        grid,
        profile,
      });

    assert.deepEqual(measured.mesh, baseline.mesh);
    assert.deepEqual(measured.diagnostics, baseline.diagnostics);
    assert.ok(profile.totalMs >= 0);

    const phaseSum: number = sumExclusive(Object.values(profile.phases));
    const familySum: number = sumExclusive(Object.values(profile.families));
    assert.ok(Math.abs(phaseSum - profile.totalMs) <= 1e-6);
    assert.ok(Math.abs(familySum - profile.totalMs) <= 1e-6);

    assert.equal(profile.counters.merges, 1);
    assert.equal(profile.counters.diffs, 0);
    assert.equal(profile.counters.loftsCreated, 2);
    assert.equal(profile.counters.loftsReused, 0);
    assert.ok(profile.counters.seedCalls >= 1);
    assert.ok(profile.counters.railExplainCalls > 0);
    assert.ok(profile.counters.normalCheckCalls >= 1);
    assert.ok(profile.counters.normalCheckRailCalls > 0);
    assert.ok(profile.counters.normalCheckRibbonCalls > 0);
    assert.equal(profile.counters.gridFacesResampled, 1);
    assert.equal(profile.counters.meshFacesDrawn, profile.counters.faces);
    assert.equal(
      profile.counters.verticesTotal,
      measured.mesh.positions.length / 3,
    );
    assert.equal(
      profile.counters.trianglesTotal,
      measured.mesh.indices.length / 3,
    );

    assert.equal(profile.phases["merge.atlas"]?.calls, 1);
    assert.ok(profile.phases["merge.seeds"] !== undefined);
    assert.ok(profile.phases["merge.rail"] !== undefined);
    assert.ok(profile.phases["merge.normals"] !== undefined);
    assert.ok(profile.phases["merge.normals.rail"] !== undefined);
    assert.ok(profile.phases["merge.normals.ribbons"] !== undefined);
    assert.ok(profile.phases["merge.trim"] !== undefined);
    assert.ok(profile.phases["grid.resample"] !== undefined);
    assert.ok(profile.phases["mesh.grid"] !== undefined);
    assert.ok(profile.phases["mesh.triangulate"] !== undefined);
    assert.ok(profile.phases["fair.prepare"] !== undefined);
    assert.ok(profile.phases["fair.solve"] !== undefined);
    assert.equal(profile.phases["diff.rail"], undefined);

    assert.equal(profile.families["beam"]!.phasesOut, 24);
    assert.ok(profile.families["blend.post"]!.railExplainCalls > 0);
    assert.ok(profile.families["blend.post"]!.normalCheckRailCalls > 0);
  });

  test("prepares independent leaves before solving a nested host and publishes in tree order", (): void => {
    const host: IAutoMovieConstructionJoin = joinTree("merge", "blend.post");
    const profile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const beforeAtlas: boolean[] = [];
    const part: IAutoMovieConstructionView = {
      ...(host.part as IAutoMovieConstructionView),
      name: "later",
      get axis(): IAutoMovieConstructionView["axis"] {
        beforeAtlas.push(profile.phases["merge.atlas"] === undefined);
        return (host.part as IAutoMovieConstructionView).axis;
      },
    };
    const root: IAutoMovieConstructionJoin = {
      ...host,
      name: "blend.later",
      host,
      part,
      seed: { ...host.seed, partFace: part.name },
    };
    const real: IAutoMovieGeometryRealization.IWithoutSkin =
      AutoMovieGeometryConstruction.realize(
        { name: "nested", root },
        { chord: 0.002, skin: false, profile },
      );
    assert.deepEqual(beforeAtlas, [true]);
    assert.equal(profile.counters.loftsCreated, 3);
    assert.equal(profile.phases["leaf.stations"]?.calls, 3);
    assert.equal(real.joins[0]!.name, host.name);
    assert.equal(real.chains[0]!.name, "beam");
    assert.equal(real.chains[1]!.name, "post");
  });

  test("separates diff, trim, pre-loft reuse and skin-disabled realizations", (): void => {
    const diffRoot: IAutoMovieConstructionJoin = joinTree("diff", "cut.post");
    const beamView: IAutoMovieConstructionView =
      diffRoot.host as IAutoMovieConstructionView;
    const beamPart: ReturnType<typeof partConstructionViews> =
      partConstructionViews(beamView, undefined);
    assert.equal(beamPart.success, true);
    const beamLoft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(
      beamPart.value,
    );
    const sources: Map<string, IAutoMovieViewPart> = new Map([
      ["beam", beamPart.value],
    ]);
    const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map([
      [beamPart.value, beamLoft],
    ]);
    const diffWithSource: IAutoMovieConstructionJoin = {
      ...diffRoot,
      host: { type: "source", name: "beam", source: "beam" },
    };

    const diffProfile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const diffReal: IAutoMovieGeometryRealization.IWithoutSkin =
      AutoMovieGeometryConstruction.realize(
        { name: "diff-profile", root: diffWithSource },
        { chord: 0.002, skin: false, sources, lofts, profile: diffProfile },
      );

    assert.equal(diffReal.mesh, null);
    assert.equal(diffProfile.counters.diffs, 1);
    assert.equal(diffProfile.counters.merges, 0);
    assert.equal(diffProfile.counters.loftsReused, 1);
    assert.equal(diffProfile.counters.loftsCreated, 1);
    assert.equal(diffProfile.families["beam"]!.loftsReused, 1);
    assert.equal(diffProfile.families["post"]!.loftsCreated, 1);
    assert.equal(diffProfile.counters.meshFacesDrawn, 0);
    assert.equal(diffProfile.counters.verticesTotal, 0);
    assert.equal(diffProfile.phases["diff.atlas"]?.calls, 1);
    assert.ok(diffProfile.phases["diff.seeds"] !== undefined);
    assert.ok(diffProfile.phases["diff.rail"] !== undefined);
    assert.equal(diffProfile.phases["merge.rail"], undefined);
    assert.equal(diffProfile.phases["mesh.grid"], undefined);

    const trimProfile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const trimReal: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(trimTree(), {
        chord: 0.002,
        profile: trimProfile,
      });

    assert.equal(trimProfile.counters.trims, 1);
    assert.ok(trimProfile.phases["trim.project"] !== undefined);
    assert.ok(trimProfile.phases["trim.sample"] !== undefined);
    assert.ok(trimReal.mesh.indices.length > 0);
    assert.ok(
      Math.abs(
        sumExclusive(Object.values(trimProfile.phases)) - trimProfile.totalMs,
      ) <= 1e-6,
    );
  });

  test("retains __proto__ and Object.prototype property names in family and phase aggregates and JSON", (): void => {
    let clock: number = 0;
    const nullProtoProfile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const plainProfile: AutoMovieGeometryConstruction.IRealizationProfile = {
      totalMs: 0,
      phases: {},
      families: {},
      counters: AutoMovieGeometryConstruction.createRealizationProfile().counters,
    };

    for (const record of [nullProtoProfile, plainProfile]) {
      const profiler: IRealizationProfiler = createRealizationProfiler(
        record,
        (): number => clock,
      );
      profiler.measure("__proto__", "__proto__", "construction", (): void => {
        clock += 4;
        profiler.measure("constructor", "toString", "leaf", (): void => {
          clock += 6;
        });
      });

      assert.equal(record.totalMs, 10);
      assert.equal(
        Object.prototype.hasOwnProperty.call(record.families, "__proto__"),
        true,
      );
      assert.equal(
        Object.prototype.hasOwnProperty.call(record.phases, "__proto__"),
        true,
      );
      assert.equal(Object.keys(record.families).includes("__proto__"), true);
      assert.equal(Object.keys(record.phases).includes("__proto__"), true);
      assert.equal(record.families["__proto__"]!.exclusiveMs, 4);
      assert.equal(record.families["toString"]!.exclusiveMs, 6);
      assert.equal(sumExclusive(Object.values(record.families)), 10);
      assert.equal(sumExclusive(Object.values(record.phases)), 10);
      const encoded: string = JSON.stringify(record);
      assert.equal(encoded.includes('"__proto__":{'), true);
      assert.equal(encoded.includes('"toString":{'), true);
    }

    const protoBeam: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "__proto__",
      {
        origin: { x: -0.1, y: 0, z: 0 },
        u: { x: 0, y: 0, z: 1 },
        v: { x: 0, y: 1, z: 0 },
      },
      0.03,
      0.2,
    );
    const realizedProfile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    AutoMovieGeometryConstruction.realize(
      { name: "__proto__", root: protoBeam },
      { chord: 0.005, skin: false, profile: realizedProfile },
    );
    assert.equal(
      Object.prototype.hasOwnProperty.call(
        realizedProfile.families,
        "__proto__",
      ),
      true,
    );
    assert.equal(
      Object.keys(realizedProfile.families).includes("__proto__"),
      true,
    );
    assert.equal(
      JSON.stringify(realizedProfile.families).includes('"__proto__":{'),
      true,
    );
    assert.ok(
      Math.abs(
        sumExclusive(Object.values(realizedProfile.families)) -
          realizedProfile.totalMs,
      ) <= 1e-6,
    );
  });

  test("stops mutating profile after realizeConstruction exits even when returned join closures are invoked", (): void => {
    let clock: number = 10;
    let active: boolean = true;
    const directProfile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const directProfiler: IRealizationProfiler = createRealizationProfiler(
      directProfile,
      (): number => clock,
      (): boolean => active,
    );
    directProfiler.measure("active.phase", "owner", "merge", (): void => {
      clock += 5;
      directProfiler.record.counters.railExplainCalls += 1;
      directProfiler.family("owner", "merge").railExplainCalls += 1;
    });
    active = false;
    const directSnapshot: string = JSON.stringify(directProfile);

    const postValue: number = directProfiler.measure(
      "late.phase",
      "late.owner",
      "merge",
      (): number => {
        clock += 25;
        return 42;
      },
    );
    directProfiler.record.counters.railExplainCalls += 7;
    directProfiler.record.counters.ribbonCalls += 3;
    directProfiler.family("owner", "merge").ribbonCalls += 9;
    directProfiler.family("late.owner", "merge").railExplainCacheHits += 4;
    assert.equal(postValue, 42);
    assert.equal(JSON.stringify(directProfile), directSnapshot);

    const construction: IAutoMovieConstruction = {
      name: "lifetime-check",
      root: joinTree("merge", "blend.post"),
    };
    const baseline: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(construction, { chord: 0.004 });
    const profile: AutoMovieGeometryConstruction.IRealizationProfile =
      AutoMovieGeometryConstruction.createRealizationProfile();
    const measured: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(construction, {
        chord: 0.004,
        profile,
      });

    assert.equal(measured.joins.length, 1);
    const profileSnapshot: string = JSON.stringify(profile);
    const baselineJoin: IAutoMovieGeometryRealization.IRealization["joins"][number]["join"] =
      baseline.joins[0]!.join;
    const measuredJoin: IAutoMovieGeometryRealization.IRealization["joins"][number]["join"] =
      measured.joins[0]!.join;
    const cachedT: number = measuredJoin.curve.points[0]!.t;
    const freshT: number = cachedT + 0.137;

    assert.deepEqual(
      measuredJoin.column(cachedT),
      baselineJoin.column(cachedT),
    );
    assert.deepEqual(
      measuredJoin.column(freshT),
      baselineJoin.column(freshT),
    );
    assert.deepEqual(measuredJoin.rail(freshT), baselineJoin.rail(freshT));
    assert.deepEqual(
      measuredJoin.explain(freshT + 0.073),
      baselineJoin.explain(freshT + 0.073),
    );
    assert.deepEqual(measuredJoin.loop(8), baselineJoin.loop(8));
    assert.equal(JSON.stringify(profile), profileSnapshot);
  });
});
