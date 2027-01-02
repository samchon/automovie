import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelLine, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceProof, AutoMoviePhysicsContentsWeighing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { admitRig } from "../staging-reading/admitRig";
import { partModelRig } from "./partModelRig";

const CUBE: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: {
    base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
};

const tankAssembly = (density: number): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "vessel",
  uses: { vessel: { part: CUBE } },
  joins: {},
  rig: {
    channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
  },
  outputs: [
    {
      channel: "level",
      factor: 1,
      to: { type: "fill", part: "vessel", share: 0.5, density },
    },
  ],
});

describe("partModelRig", (): void => {
  test.each([8, 16])("%i drawing sites share a named material without invented measurements", (count) => {
    const assemble = (material: string) => {
      const cover: IAutoMoviePartLeaf = {
        ...CUBE,
        element: { ...CUBE.element, material, weight: { type: "drawing" } },
        sites: Object.fromEntries(Array.from({ length: count }, (_, i) => [
          "seat" + i,
          { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "rectangle", width: 0.2, depth: 0.2 }, material },
        ])),
      };
      const result = AutoMovieGeometryModel.assemblePart({
        id: "padded",
        root: { part: {
          type: "assembly", base: "body",
          uses: { body: { part: CUBE }, cover: { part: cover } },
          sites: Object.fromEntries(Array.from({ length: count }, (_, i) => [
            "top" + i, { use: "cover", name: "seat" + i },
          ])),
          joins: { join: {
            type: "fixed", from: { use: "body", name: "top" }, to: { use: "cover", name: "base" },
          } },
        } },
      });
      assert.ok(result.success);
      const made = partModelRig(result.value);
      assert.ok(made.success);
      const rig = made.value;
      assert.equal(rig.links[0]!.solids.length, 1);
      assert.equal(rig.sites?.filter((site) => site.material === material).length, count);
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
      assert.ok(admitted.success, admitted.success ? "" : JSON.stringify(admitted.errors[0]));
      assert.deepEqual(rig.materials?.filter(({ id }) => id === material), [{ id: material }]);
      return rig;
    };
    const first = assemble("coverA");
    assert.notDeepEqual(assemble("coverB"), first);
    assert.deepEqual(assemble("coverA"), first);
  });

  test("a weightless collider stays on its weighed link and unknown mass stays unknown", () => {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "covered",
      root: { part: {
        type: "assembly", base: "body",
        uses: {
          body: { part: CUBE },
          cover: { part: { ...CUBE, element: { ...CUBE.element, weight: { type: "allocated", density: 0 } } } },
        },
        joins: { joint: {
          type: "fixed", from: { use: "body", name: "top" }, to: { use: "cover", name: "base" },
        } },
      } },
    });
    assert.ok(compiled.success, JSON.stringify(compiled));
    const { unknownMass, ...legacy } = compiled.value;
    assert.deepEqual(unknownMass, []);
    assert.ok(legacy.unweighed.includes("cover:cover"));
    const made = partModelRig(compiled.value);
    assert.ok(made.success, JSON.stringify(made));
    assert.equal(made.value.links[0]!.mass?.mass, 1);
    assert.equal(made.value.links[0]!.solids.length, 2);
    for (const input of [legacy, { ...legacy, unknownMass: legacy.unweighed }]) {
      const unknown = partModelRig(input);
      assert.ok(unknown.success, JSON.stringify(unknown));
      assert.equal(unknown.value.links[0]!.mass, null);
      assert.deepEqual(unknown.value.links[0]!.solids, made.value.links[0]!.solids);
    }
  });

  test("keeps the public name of a joint even when the rig names it otherwise", () => {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "door",
      root: { part: {
        type: "assembly", base: "post",
        uses: { post: { part: CUBE }, leaf: { part: CUBE } },
        joins: { pin: {
          type: "hinge", from: { use: "post", name: "top" }, to: { use: "leaf", name: "base" }, range: [0, 90],
        } },
        controls: { swing: { joint: "pin" } },
      } },
    });
    assert.ok(compiled.success);
    const made = partModelRig(compiled.value);
    assert.ok(made.success);
    const { target, axisId } = compiled.value.controls.swing!;
    assert.notEqual(target, "swing");
    assert.ok(made.value.joints?.some(({ id }) => id === target));
    assert.equal(made.value.controls?.swing?.target, target);
    assert.equal(made.value.controls?.swing?.axisId, axisId);

    const expected = axisId === undefined ? { target } : { target, axisId };
    const names = ["__proto__", "constructor", "toString"];
    const literal = partModelRig({
      ...compiled.value,
      controls: Object.fromEntries(names.map((name) => [name, compiled.value.controls.swing!])),
    });
    assert.ok(literal.success && literal.value.controls);
    assert.deepEqual(Object.keys(literal.value.controls), names);
    assert.equal(Object.getPrototypeOf(literal.value.controls), Object.prototype);
    for (const name of names)
      assert.deepEqual(literal.value.controls[name], expected);
    assert.deepEqual(partModelRig(compiled.value).value.controls, made.value.controls);
  });

  test("includes measured fills in link contents, rest mass and centre of mass, and responds to density edits", (): void => {
    const compiled1000 = AutoMovieGeometryModel.assemblePart({
      id: "water-tank",
      root: { part: tankAssembly(1000) },
    });
    assert.ok(compiled1000.success && compiled1000.value !== null);
    const rig1000 = AutoMovieKinematicsRigMaking.partModel(compiled1000.value);
    assert.ok(rig1000.success, JSON.stringify(rig1000.success ? [] : rig1000.errors));
    const link1000 = rig1000.value.links[0]!;
    assert.ok(link1000.contents !== undefined && link1000.contents.length === 1);
    const halfRow = link1000.contents[0]!.rows.find(({ share }) => share === 0.5);
    assert.ok(halfRow !== undefined);
    // 0.2 m cube volume = 0.008 m³; half fill at 1000 kg/m³ = 4 kg at y = -0.05 m.
    assert.ok(nclose(halfRow.mass.mass, 4, 1e-12), `fill row mass ${halfRow.mass.mass}`);
    assert.ok(link1000.mass !== null);
    // Dry mass 1 kg at y = 0 plus 4 kg fill at y = -0.05 => total 5 kg at y = -0.04 m.
    assert.ok(nclose(link1000.mass.mass, 5, 1e-12), `total mass ${link1000.mass.mass}`);
    assert.ok(nclose(link1000.mass.centre.y, -0.04, 1e-12), `COM y ${link1000.mass.centre.y}`);

    // Passing pre-measured fills produces identical rig without recomputing fills.
    const measured = AutoMovieGeometryModel.measurePartFills(compiled1000.value);
    assert.ok(measured.success && measured.value !== null);
    const withPrecomputed = partModelRig(compiled1000.value, { fills: measured.value });
    assert.ok(withPrecomputed.success);
    assert.deepEqual(withPrecomputed.value.links[0]!.mass, link1000.mass);
    assert.deepEqual(withPrecomputed.value.links[0]!.contents, link1000.contents);

    // Editing density from 1000 to 500 kg/m³ halves fill mass to 2 kg (total 3 kg, COM y = -1/30 m).
    const compiled500 = AutoMovieGeometryModel.assemblePart({
      id: "water-tank",
      root: { part: tankAssembly(500) },
    });
    assert.ok(compiled500.success && compiled500.value !== null);
    const rig500 = partModelRig(compiled500.value);
    assert.ok(rig500.success);
    const link500 = rig500.value.links[0]!;
    assert.ok(link500.mass !== null);
    assert.ok(nclose(link500.mass.mass, 3, 1e-12), `edited total mass ${link500.mass.mass}`);
    assert.ok(nclose(link500.mass.centre.y, -0.1 / 3, 1e-12), `edited COM y ${link500.mass.centre.y}`);
  });

  test("propagates invalid fill density once as a range error", (): void => {
    const compiledBad = AutoMovieGeometryModel.assemblePart({
      id: "bad-tank",
      root: { part: tankAssembly(-1) },
    });
    assert.ok(compiledBad.success && compiledBad.value !== null);
    const made = partModelRig(compiledBad.value);
    assert.equal(made.success, false);
    const rangeErrors = made.errors.filter((e) => e.kind === "range");
    assert.equal(rangeErrors.length, 1, JSON.stringify(made.errors));
  });

  test("forwards compiled lines and beams without double-counting lines between modelCords and partCords", (): void => {
    const farBlock: IAutoMoviePartLeaf = {
      ...CUBE,
      ports: {
        ...CUBE.ports,
        far: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const pulley: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "postA",
      uses: { postA: { part: farBlock }, postB: { part: CUBE } },
      joins: {
        slide: {
          type: "slide",
          from: { use: "postA", name: "far" },
          to: { use: "postB", name: "base" },
          range: [0, 0.4],
          home: 0,
        },
      },
      lines: {
        cord: {
          from: { at: { use: "postA", name: "top" } },
          to: { at: { use: "postB", name: "top" } },
          radius: 0.005,
          color: "#333333",
          roughness: 0.7,
        },
      },
    };
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "pulley",
      root: { part: pulley },
    });
    assert.ok(compiled.success && compiled.value !== null);
    assert.equal(compiled.value.model.spans.length, 1);
    const made = partModelRig(compiled.value);
    assert.ok(made.success, JSON.stringify(made.success ? [] : made.errors));
    // A line without matter/length is not double-counted as a loose cord; it emits one line loss warning.
    const looseCords = (made.value.loose ?? []).filter((one) => one.type === "cord");
    assert.equal(looseCords.length, 0);
    assert.ok((made.warnings ?? []).some((w) => w.reason.includes("line") || w.reason.includes("cord")));
  });

  test("carries the solid of a form at each second", (): void => {
    const candleShape = (height: number) => ({
      type: "extrusion" as const,
      depth: 0.04,
      outer: [
        { x: -0.02, y: 0 },
        { x: 0.02, y: 0 },
        { x: 0.02, y: height },
        { x: -0.02, y: height },
      ],
    });
    const makeCandle = (
      follows?: { readonly solid: true; readonly ports: true; readonly mass: "kept" | "volume" },
    ): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: candleShape(0.2),
        weight: { type: "measured", kg: 0.8 },
        color: "#f5efe0",
        roughness: 0.6,
      },
      ports: {
        bottom: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      form: {
        control: "burn",
        ...(follows ? { follows } : {}),
        rows: [
          { at: 0 },
          { at: 1, shape: candleShape(0.05), ports: { top: [0, 0.05, 0] } },
        ],
      },
    });
    const shelfLeaf: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.04, height: 0.06, depth: 0.04 },
        weight: { type: "measured", kg: 1 },
        color: "#666666",
        roughness: 0.5,
      },
      ports: {
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };

    const volCompiled = AutoMovieGeometryModel.assemblePart({
      id: "candle-vol",
      root: { part: makeCandle({ solid: true, ports: true, mass: "volume" }) },
    });
    const keptCompiled = AutoMovieGeometryModel.assemblePart({
      id: "candle-kept",
      root: { part: makeCandle({ solid: true, ports: true, mass: "kept" }) },
    });
    const staticCompiled = AutoMovieGeometryModel.assemblePart({
      id: "candle-static",
      root: { part: makeCandle(undefined) },
    });
    const shelfCompiled = AutoMovieGeometryModel.assemblePart({
      id: "shelf",
      root: { part: shelfLeaf },
    });
    assert.ok(volCompiled.success && keptCompiled.success && staticCompiled.success && shelfCompiled.success);

    const volRig = partModelRig(volCompiled.value);
    const keptRig = partModelRig(keptCompiled.value);
    const staticRig = partModelRig(staticCompiled.value);
    const shelfRig = partModelRig(shelfCompiled.value);
    assert.ok(volRig.success && keptRig.success && staticRig.success && shelfRig.success);
    assert.equal(volRig.value.links[0]!.forms?.length, 1);
    assert.equal(staticRig.value.links[0]!.forms, undefined);

    const resolvedVol = admitRig(volRig.value);
    const resolvedKept = admitRig(keptRig.value);
    const resolvedStatic = admitRig(staticRig.value);
    const resolvedShelf = admitRig(shelfRig.value);
    assert.ok(resolvedVol.success && resolvedVol.value !== null);
    assert.ok(resolvedKept.success && resolvedKept.value !== null);
    assert.ok(resolvedStatic.success && resolvedStatic.value !== null);
    assert.ok(resolvedShelf.success && resolvedShelf.value !== null);

    // Volume mass rule gives 5/8 at control 0.5 and 1/4 at control 1; kept rule holds 0.8 kg at every row.
    const weighAt = (
      rig: NonNullable<typeof resolvedVol.value>,
      control: number,
    ): number => {
      const burnIdx = rig.coordinates.findIndex((c) => c.of === "burn");
      assert.ok(burnIdx >= 0);
      const masses = rig.links.map((l) => rig.rig.links.find((d) => d.id === l.id)!.mass!);
      const weighed = AutoMoviePhysicsContentsWeighing.weigh({
        rig,
        masses,
        read: (coord) => (coord === burnIdx ? control : rig.coordinates[coord]!.rest),
      });
      return weighed[0]!.mass;
    };
    assert.ok(nclose(weighAt(resolvedVol.value, 0), 0.8, 1e-12));
    assert.ok(nclose(weighAt(resolvedVol.value, 0.5), 0.5, 1e-12));
    assert.ok(nclose(weighAt(resolvedVol.value, 1), 0.2, 1e-12));
    assert.ok(nclose(weighAt(resolvedKept.value, 0), 0.8, 1e-12));
    assert.ok(nclose(weighAt(resolvedKept.value, 0.5), 0.8, 1e-12));
    assert.ok(nclose(weighAt(resolvedKept.value, 1), 0.8, 1e-12));

    // Build a 1.5 s motion burning the candle evenly from 0 to 1, with the shelf lower face at y = 0.16 m.
    const makeMotion = (candleRig: NonNullable<typeof resolvedVol.value>) => {
      const burnIdx = candleRig.coordinates.findIndex((c) => c.of === "burn");
      const slideIdx = candleRig.coordinates.findIndex((c) => c.link > 0);
      const stillPlace = (y: number) => ({
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(0, 1.5),
        coefficients: Float64Array.of(0, 0, 0, 0, y, 0, 0, 0, 0, 0, 0, 0),
      });
      const stillQuat = {
        kind: "attitude" as const,
        width: 4 as const,
        times: Float64Array.of(0, 1.5),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      };
      const burnCurve = {
        kind: "scalar" as const,
        width: 1 as const,
        times: Float64Array.of(0, 1.5),
        coefficients: Float64Array.of(0, 1 / 1.5, 0, 0),
      };
      const slideCurve = {
        kind: "scalar" as const,
        width: 1 as const,
        times: Float64Array.of(0, 1.5),
        coefficients: Float64Array.of(0, -0.15 / 1.5, 0, 0),
      };
      const curves = [stillPlace(0), stillQuat, stillPlace(0.19), burnCurve, slideCurve];
      const candleCoords: number[] = candleRig.coordinates.map((_, i) =>
        i === burnIdx ? 3 : i === slideIdx ? 4 : -1,
      );
      return {
        type: "staged-motion" as const,
        staging: "candle-test",
        digest: "candle-test",
        interval: { start: 0, end: 1.5 },
        curves,
        bodies: [
          {
            id: "candle",
            rig: candleRig,
            exists: [{ start: 0, end: 1.5 }],
            still: Float64Array.from(candleRig.coordinates.map((c) => c.rest)),
            placements: [{
              type: "free" as const,
              interval: { start: 0, end: 1.5 },
              place: 0,
              attitude: 1,
            }],
            coordinates: Int32Array.from(candleCoords),
            loose: [],
          },
          {
            id: "shelf",
            rig: resolvedShelf.value!,
            exists: [{ start: 0, end: 1.5 }],
            still: Float64Array.from(resolvedShelf.value!.coordinates.map((c) => c.rest)),
            placements: [{
              type: "free" as const,
              interval: { start: 0, end: 1.5 },
              place: 2,
              attitude: 1,
            }],
            coordinates: new Int32Array(resolvedShelf.value!.coordinates.length).fill(-1),
            loose: [],
          },
        ],
        orders: [{ interval: { start: 0, end: 1.5 }, bodies: Int32Array.of(0, 1) }],
        relations: [],
        events: [],
        instants: [],
      };
    };

    const runTravel = (candleRig: NonNullable<typeof resolvedVol.value>) => {
      const motion = makeMotion(candleRig);
      const travel = AutoMovieKinematicsLinkTravel.prepare({
        movement: { type: "motion", motion },
        bodies: Int32Array.of(0, 1),
        interval: { start: 0, end: 1.5 },
      });
      assert.ok(travel.success, JSON.stringify(travel));
      const prep = AutoMoviePhysicsClearancePreparing.prepare({ links: travel.value.links });
      assert.ok(prep.success);
      const candleLink = travel.value.first[0]!;
      const shelfLink = travel.value.first[1]!;
      const prove = AutoMoviePhysicsClearanceProof.prepare()(prep.value);
      return { travel: travel.value, prove, candleLink, shelfLink };
    };

    const dynamic = runTravel(resolvedVol.value);
    assert.ok(dynamic.travel.shapes !== undefined);
    // Repeat query at the same second reuses the exact same immutable solid array reference.
    const atHalfA = dynamic.travel.shapes.solids(dynamic.candleLink, Float64Array.of(0.75));
    const atHalfB = dynamic.travel.shapes.solids(dynamic.candleLink, Float64Array.of(0.75));
    assert.ok(atHalfA !== null && atHalfA === atHalfB);

    const probe = (
      ctx: ReturnType<typeof runTravel>,
      from: number,
      to: number,
      gap: number = 0,
    ) => {
      const res = ctx.prove({
        pairs: [{ type: "apart", a: ctx.candleLink, b: ctx.shelfLink, gap }],
        domain: [{ from, to }],
        place: ctx.travel.place,
        vary: ctx.travel.vary,
        bend: ctx.travel.bend,
        slack: 1e-6,
        resolution: Float64Array.of(0.001),
        until: "whole",
        most: 256,
        ...(ctx.travel.shapes && { shapes: ctx.travel.shapes }),
      });
      assert.ok(res.success, JSON.stringify(res));
      return res.value[0]!;
    };

    // Dynamic form: -40 mm at 0 s, overlap ends at 0.4 s within bracket, +35 mm at 0.75 s, +110 mm at 1.5 s.
    const whole = probe(dynamic, 0, 1.5, 0);
    assert.equal(whole.type, "below");
    assert.equal(whole.spans.length, 1);
    assert.ok(nclose(whole.spans[0]!.from[0]!, 0, 1e-6));
    assert.ok(Math.abs(whole.spans[0]!.to[0]! - 0.4) <= 0.001 + 1e-9, `overlap end ${whole.spans[0]!.to[0]}`);
    assert.ok(nclose(whole.spans[0]!.worst!.distance, -0.04, 1e-6));
    assert.ok(nclose(probe(dynamic, 0.75, 0.75, 0.036).spans[0]!.worst!.distance, 0.035, 1e-6));
    assert.ok(nclose(probe(dynamic, 1.5, 1.5, 0.111).spans[0]!.worst!.distance, 0.11, 1e-6));

    // Negative control (without follows): stays -40 mm inside the shelf across every row.
    const rest = runTravel(resolvedStatic.value);
    assert.equal(rest.travel.shapes, undefined);
    for (const second of [0, 0.4, 0.75, 1.5]) {
      const ans = probe(rest, second, second, 0);
      assert.equal(ans.type, "below");
      assert.ok(nclose(ans.spans[0]!.worst!.distance, -0.04, 1e-6));
    }
  });

  test("checks self-apart and course-site covered relations on repeated copies", (): void => {
    const buildRoundabout = (bars: number, barReach: number = 0.05, barRaise: number = 0) =>
      AutoMovieGeometryModel.assemblePart({
        id: "roundabout",
        root: {
          part: {
            type: "assembly",
            base: "deck",
            uses: {
              deck: {
                part: {
                  type: "leaf",
                  element: {
                    shape: { type: "cylinder", radius: 0.055, height: 0.02 },
                    weight: { type: "measured", kg: 5 },
                  },
                  ports: { center: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
                  sites: {
                    deckTop: {
                      frame: { xyz: [0, 0.01, 0], xyzw: [0, 0, 0, 1] },
                      surface: { type: "round", radius: 0.055 },
                    },
                  },
                },
              },
              bar: {
                part: {
                  type: "assembly",
                  base: "anchor",
                  uses: {
                    anchor: {
                      part: {
                        type: "frame",
                        ports: {
                          mount: { frame: { xyz: [0, 0.01 + barRaise, barReach], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                        },
                      },
                    },
                    post: {
                      part: {
                        type: "leaf",
                        element: {
                          shape: { type: "cylinder", radius: 0.015, height: 0.2 },
                          weight: { type: "measured", kg: 0.5 },
                        },
                        ports: { base: { frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
                        sites: {
                          foot: {
                            frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] },
                            surface: { type: "round", radius: 0.005 },
                          },
                        },
                      },
                    },
                  },
                  joins: {
                    fix: {
                      type: "fixed",
                      from: { use: "anchor", name: "mount" },
                      to: { use: "post", name: "base" },
                    },
                  },
                  sites: { foot: { use: "post", name: "foot" } },
                },
                course: {
                  shape: { type: "circle" },
                  count: bars,
                  least: 0,
                  first: 1,
                },
              },
            },
            joins: {},
            sites: {
              deckTop: { use: "deck", name: "deckTop" },
              barFoot: { use: "bar", name: "foot", each: "copy" },
            },
            rig: {
              relations: [
                { type: "apart", id: "barsApart", a: ["bar"], b: ["bar"], gap: 0, tolerance: 1e-6 },
                { type: "covered", id: "barOnDeck", of: "barFoot", on: "deckTop", tolerance: 1e-6 },
              ],
            },
          },
        },
      });

    const askRig = (bars: number, barReach: number = 0.05, barRaise: number = 0) => {
      const assembled = buildRoundabout(bars, barReach, barRaise);
      assert.ok(assembled.success, JSON.stringify(assembled.success || assembled.errors));
      const made = partModelRig(assembled.value);
      assert.ok(made.success, JSON.stringify(made.success || made.errors));
      const read = AutoMovieKinematicsRigAdmission.admit({ rig: made.value });
      assert.ok(read.success, JSON.stringify(read.success || read.errors));
      const asked = AutoMovieKinematicsRigAsking.askRelations({ rig: read.value });
      assert.ok(asked.success, JSON.stringify(asked.success || asked.errors));
      return asked.value;
    };

    // 12 bars of diameter 30 mm on 50 mm radius circle: chord = 2*50*sin(15 deg) = 25.8819 mm -> ~4.1181 mm overlap
    // (cylinder collision hull uses polygonal cross-section, yielding 4.055 mm within 0.1 mm of analytic cylinder overlap).
    const twelve = askRig(12, 0.05);
    const apart12 = twelve.find((r) => r.id === "barsApart")!;
    assert.ok(apart12 !== undefined);
    assert.equal(apart12.passed, false);
    assert.ok(Math.abs(apart12.miss - 0.004118095) < 1e-4, `unexpected miss ${apart12.miss}`);
    const cover12 = twelve.filter((r) => r.id.startsWith("barOnDeck"));
    assert.equal(cover12.length, 12);
    assert.ok(cover12.every((r) => r.passed));

    // 8 bars on 50 mm radius circle: chord = 38.2683 mm, gap = 8.2683 mm -> clear, no miss.
    const eight = askRig(8, 0.05);
    const apart8 = eight.find((r) => r.id === "barsApart")!;
    assert.ok(apart8 !== undefined && apart8.passed);

    // Raised bar 20 mm above platform -> covered misses by 20 mm.
    const raised = askRig(8, 0.05, 0.02);
    const coverRaised = raised.filter((r) => r.id.startsWith("barOnDeck"));
    assert.equal(coverRaised.length, 8);
    assert.ok(coverRaised.every((r) => !r.passed && Math.abs(r.miss - 0.02) < 1e-4));

    // Foot 5 mm over the rim (reach 0.055 m + 0.005 m foot disk vs 0.055 m deck -> overhangs by 5 mm).
    const overhang = askRig(8, 0.055);
    const coverOver = overhang.filter((r) => r.id.startsWith("barOnDeck"));
    assert.equal(coverOver.length, 8);
    assert.ok(coverOver.every((r) => !r.passed && Math.abs(r.miss - 0.005) < 1e-4));

    // Count 1 and count 0 produce zero self-apart failures.
    const one = askRig(1, 0.05);
    assert.equal(one.filter((r) => r.id === "barsApart").length, 0);
    assert.equal(one.filter((r) => r.id.startsWith("barOnDeck")).length, 1);
    assert.ok(one[0]!.passed);
    const zero = askRig(0, 0.05);
    assert.equal(zero.length, 0);

    // Non-course single-solid self-apart is still refused as duplicate.
    const singleSelf = AutoMovieGeometryModel.assemblePart({
      id: "single-self",
      root: {
        part: {
          type: "assembly",
          base: "solo",
          uses: {
            solo: { part: CUBE },
          },
          joins: {},
          rig: {
            relations: [
              { type: "apart", id: "dup", a: ["solo"], b: ["solo"], gap: 0, tolerance: 0.001 },
            ],
          },
        },
      },
    });
    assert.ok(singleSelf.success);
    const singleRig = partModelRig(singleSelf.value);
    assert.ok(singleRig.success);
    const admittedSingle = AutoMovieKinematicsRigAdmission.admit({ rig: singleRig.value });
    assert.ok(!admittedSingle.success);
    assert.ok(admittedSingle.errors.some((e) => e.kind === "duplicate"));

    // Staged stationary roundabout reports equal rig-relation misses upright and turned 90 deg with clearance: null.
    const stageRoundabout = (
      bars: number,
      barReach: number,
      barRaise: number,
      turned: boolean,
    ) => {
      const assembled = buildRoundabout(bars, barReach, barRaise);
      assert.ok(assembled.success);
      const made = partModelRig(assembled.value);
      assert.ok(made.success);
      const played = playStated({
        end: 1,
        clearance: null,
        bodies: [
          {
            id: "roundabout",
            rig: made.value,
            place: [0, 0, 0],
            ...(turned
              ? { attitude: [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const }
              : {}),
          },
        ],
        statements: [],
      });
      const reported = acceptStaged(
        AutoMovieKinematicsStagingReporting.report({
          staging: played.staging,
          schedule: played.schedule,
          motion: played.motion,
          masses: [],
          laid: played.motion,
          held: [],
          rounds: [],
          untested: [],
          assumed: [],
        }),
      );
      return reported.pairs;
    };

    const staged12Upright = stageRoundabout(12, 0.05, 0, false);
    const staged12Turned = stageRoundabout(12, 0.05, 0, true);
    assert.equal(staged12Upright.length, 1);
    assert.equal(staged12Upright[0]!.answer.part, "barsApart");
    assert.equal(staged12Upright[0]!.answer.outcome.type, "nearest");
    assert.ok(Math.abs(staged12Upright[0]!.answer.outcome.remains.value - 0.004118095) < 1e-4);
    assert.deepEqual(staged12Turned, staged12Upright);

    assert.deepEqual(stageRoundabout(8, 0.05, 0, false), []);
    assert.deepEqual(stageRoundabout(8, 0.05, 0, true), []);

    const stagedRaisedUpright = stageRoundabout(8, 0.05, 0.02, false);
    const stagedRaisedTurned = stageRoundabout(8, 0.05, 0.02, true);
    assert.equal(stagedRaisedUpright.length, 8);
    assert.ok(
      stagedRaisedUpright.every(
        (p) =>
          p.answer.outcome.type === "nearest" &&
          Math.abs(p.answer.outcome.remains.value - 0.02) < 1e-4,
      ),
    );
    assert.deepEqual(stagedRaisedTurned, stagedRaisedUpright);

    const stagedOverUpright = stageRoundabout(8, 0.055, 0, false);
    const stagedOverTurned = stageRoundabout(8, 0.055, 0, true);
    assert.equal(stagedOverUpright.length, 8);
    assert.ok(
      stagedOverUpright.every(
        (p) =>
          p.answer.outcome.type === "nearest" &&
          Math.abs(p.answer.outcome.remains.value - 0.005) < 1e-4,
      ),
    );
    assert.deepEqual(stagedOverTurned, stagedOverUpright);
  });

  test("assembles and lowers a hinged roller guided taut line with drive through partModelRig and RigAdmission (#8853)", () => {
    const rollerAssembly = (
      flat: boolean,
      drive: IAutoMovieModelLine.IDrive | undefined,
    ): IAutoMoviePartAssembly => ({
      type: "assembly",
      base: "support",
      totalKg: 2.1,
      uses: {
        support: { part: CUBE },
        roller: { part: CUBE },
      },
      joins: {
        spin: {
          type: "hinge",
          from: { use: "support", name: "base" },
          to: { use: "roller", name: "base" },
          range: [-180, 180],
        },
      },
      lines: {
        belt: {
          from: { at: { use: "support", name: "base" }, offset: [-1, 0, 0.18] },
          to: { at: { use: "support", name: "base" }, offset: [1, 0, 0.18] },
          through: [{
            at: { at: { use: "roller", name: "base" } },
            round: {
              radius: 0.2,
              clearance: 0,
              axis: { x: 0, y: 1, z: 0 },
              ...(drive !== undefined ? { drive } : {}),
            },
          }],
          ...(flat
            ? { section: { width: 0.01, thickness: 0.004, across: { x: 0, y: 1, z: 0 } } }
            : { radius: 0.002 }),
          length: 2,
          share: 1,
          matter: { stretch: 250, bend: 0, twist: 0.001, damping: 0.1, source: "test" },
        },
      },
    });

    for (const flat of [false, true]) {
      for (const drive of [undefined, { friction: 0 }, { friction: 0.4, sliding: 0.3 }] as const) {
        const compiled = AutoMovieGeometryModel.assemblePart({
          id: "roller-drive",
          root: { part: rollerAssembly(flat, drive) },
        });
        assert.ok(compiled.success, JSON.stringify(compiled));
        const made = AutoMovieKinematicsRigMaking.partModel(compiled.value);
        assert.ok(made.success, JSON.stringify(made));
        const [cord] = made.value.loose ?? [];
        assert.ok(cord?.type === "cord");
        assert.ok(cord.begin !== undefined);
        assert.equal(cord.begin.length, cord.rest.length);
        assert.equal(cord.guides?.length, 1);
        const guide = cord.guides![0]!;
        assert.equal(guide.radius, 0.2);
        assert.deepEqual(guide.drive, drive);
        assert.ok(nclose(cord.density, 0.1 / 2, 1e-6));
        const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: made.value }));
        assert.equal(admitted.rig.loose?.length, 1);
      }
      // Negative control: negative friction rejected cleanly during assembly.
      const bad = AutoMovieGeometryModel.assemblePart({
        id: "roller-drive-bad",
        root: { part: rollerAssembly(flat, { friction: -0.1 }) },
      });
      assert.equal(bad.success, false);
    }
  });

  test("omitted-mass geometric part models set link mass to null without fabricating 0 kg or emitting mass warnings", (): void => {
    const assembly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "base",
      totalKg: 2.1,
      uses: {
        base: { part: CUBE },
        lid: { part: CUBE },
      },
      joins: {
        hinge: {
          type: "hinge",
          from: { use: "base", name: "base" },
          to: { use: "lid", name: "base" },
          range: [-90, 90],
        },
      },
      lines: {
        lanyard: {
          from: { at: { use: "base", name: "base" }, offset: [0, 0, 0] },
          to: { at: { use: "lid", name: "base" }, offset: [0.2, 0, 0] },
          radius: 0.002,
          length: 0.3,
          share: 0.1,
          matter: { stretch: 200, bend: 0, twist: 0.001, damping: 0.1, source: "test" },
        },
      },
    };
    const omitted = AutoMovieGeometryModel.assemblePart({
      id: "omitted-mass-assembly",
      root: { part: assembly },
      mass: "omit",
    });
    assert.ok(omitted.success, JSON.stringify(omitted));
    assert.ok(omitted.value.deferredMass !== undefined);

    const made = AutoMovieKinematicsRigMaking.partModel(omitted.value);
    assert.ok(made.success, JSON.stringify(made));
    assert.ok(made.value.links.length >= 2);
    for (const link of made.value.links) {
      assert.equal(link.mass, null, `expected mass: null on link "${link.id}" for omitted-mass rig`);
    }
    const massWarnings = (made.warnings ?? []).filter((w) => w.reason.includes("without a mass"));
    assert.equal(massWarnings.length, 0, JSON.stringify(massWarnings));

    // Full physical compile still weighs every link normally.
    const full = AutoMovieGeometryModel.assemblePart({
      id: "omitted-mass-assembly",
      root: { part: assembly },
    });
    assert.ok(full.success, JSON.stringify(full));
    const madeFull = AutoMovieKinematicsRigMaking.partModel(full.value);
    assert.ok(madeFull.success, JSON.stringify(madeFull));
    assert.ok(madeFull.value.links.every((l) => l.mass !== null && l.mass.mass > 0));
  });
});
