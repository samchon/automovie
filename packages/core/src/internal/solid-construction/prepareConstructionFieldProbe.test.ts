import { nclose } from "@automovie/config";
import type { IAutoMovieConstructionSource, IAutoMovieMetaball, IAutoMovieConstructionView } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreMetaball } from "../../geometry/surface/AutoMovieCoreMetaball";
import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import type { IConstructionAnswer } from "./IConstructionAnswer";
import type { IConstructionFieldProbe } from "./IConstructionFieldProbe";
import type { IConstructionFieldRequest } from "./IConstructionFieldRequest";
import type { IConstructionFieldFrame } from "./IConstructionFieldFrame";
import type { IConstructionOutput } from "./IConstructionOutput";
import { partConstructionViews } from "./partConstructionViews";
import { prepareConstructionFieldProbe } from "./prepareConstructionFieldProbe";
import { queryConstruction } from "./queryConstruction";

function identity(): IConstructionFieldFrame {
  return { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
}

function chart(radius: number, view?: IAutoMovieConstructionView, phase: number = 0, station: number = 40): IConstructionOutput {
  const source: IAutoMovieConstructionSource = { type: "source", name: "column", source: "part" };
  const part: ReturnType<typeof partConstructionViews> = partConstructionViews(
    view ?? ConstructionShapes.cylinder(source.name, ConstructionShapes.DOWN, radius, 0.1),
  );
  assert.ok(part.success);
  return queryConstruction(
    { name: "column", root: source },
    { chord: 0.001, sources: new Map([[source.source, part.value]]) },
    {
      samples: [
        { type: "point", source, station, phase },
        { type: "jet", source, station, phase },
        { type: "section", source, station, phases: [phase] },
      ],
      body: [],
    },
  );
}

test("pulling a compact field onto a circular cylinder preserves both chart units", (): void => {
  const frame: IConstructionFieldFrame = identity();
  const batch: IConstructionOutput = chart(0.02);
  assert.equal(batch.realization, null);
  const field: AutoMovieCoreMetaball.IPrepared = AutoMovieCoreMetaball.prepare({
    version: 1, balls: [{ id: "dome", center: [0.02, -0.01, -0.03], radius: 0.04, strength: 8 }],
  });
  const probe: ReturnType<typeof prepareConstructionFieldProbe> = prepareConstructionFieldProbe(batch.samples[1]!, frame);
  assert.ok(probe.success);
  const output: ReturnType<IConstructionFieldProbe> = probe.value({ frame, type: "differential", field });
  assert.ok(output.success && output.value.type === "differential");
  // Closed circle parameterization, independent of the evaluated loft jet.
  function density(s: number, v: number): number {
    return field.density([
    0.02 * Math.cos(v), 0.02 * Math.sin(v), -s / 1000,
    ]);
  }
  assert.ok(nclose(output.value.density, 8 * (7 / 8) ** 3, 1e-12));
  assert.ok(nclose(output.value.station, -0.2296875, 1e-12));
  assert.ok(nclose(output.value.phase, -4.59375, 1e-12));
  const ds: number = 0.0001;
  const dv: number = 0.00001;
  assert.ok(nclose(output.value.station, (density(40 + ds, 0) - density(40 - ds, 0)) / (2 * ds), 1e-9));
  assert.ok(nclose(output.value.phase, (density(40, dv) - density(40, -dv)) / (2 * dv), 1e-9));
});

test("a point reads density only, while unsupported conversions do no field work", (): void => {
  const frame: IConstructionFieldFrame = identity();
  const probe: ReturnType<typeof prepareConstructionFieldProbe> = prepareConstructionFieldProbe(chart(0.02).samples[0]!, frame);
  assert.ok(probe.success);
  let reads: number = 0;
  const field: AutoMovieCoreMetaball.IPrepared = {
    density(point: Readonly<[number, number, number]>): number {
      ++reads;
      assert.deepEqual(point, [0.02, 0, -0.04]);
      return 2;
    },
    sample(): never { throw new Error("unrequested gradient"); },
    extract(): never { throw new Error("unrequested mesh"); },
  };
  assert.ok(!probe.value({ frame: identity(), field, type: "density" }).success);
  assert.ok(!probe.value({ frame, field, type: "differential" }).success);
  assert.equal(reads, 0);
  assert.deepEqual(probe.value({ frame, field, type: "density" }).value, { type: "density", density: 2 });
  assert.equal(reads, 1);
});

test("a foreign projection cannot fall through to a differential", (): void => {
  const frame: IConstructionFieldFrame = identity();
  const probe: ReturnType<typeof prepareConstructionFieldProbe> = prepareConstructionFieldProbe(chart(0.02).samples[1]!, frame);
  assert.ok(probe.success);
  for (const type of ["signedDistance", "constructor", "__proto__"]) {
    const input: IConstructionFieldRequest = Object.defineProperty({
      frame, type: "density" as const,
      get field(): never { throw new Error("unexpected field read"); },
    }, "type", { value: type });
    const output: ReturnType<IConstructionFieldProbe> = probe.value(input);
    assert.ok(!output.success);
    assert.equal(output.errors[0]!.value, type);
  }
});

test("shape and coefficient edits are independent, including a singular threshold", (): void => {
  const frame: IConstructionFieldFrame = identity();
  const source: IConstructionAnswer = chart(0.02).samples[1]!;
  const first: ReturnType<typeof prepareConstructionFieldProbe> = prepareConstructionFieldProbe(source, frame);
  assert.ok(first.success && source.type === "jet" && source.result.success);
  const ball: IAutoMovieMetaball.IBall = {
    id: "cap", center: [0.02, 0, -0.04], radius: 0.01, strength: 1,
  };
  const field: AutoMovieCoreMetaball.IPrepared = AutoMovieCoreMetaball.prepare({ version: 1, balls: [ball] });
  source.result.value.p[0] = 100;
  ball.strength = 8;
  const edited: AutoMovieCoreMetaball.IPrepared = AutoMovieCoreMetaball.prepare({ version: 1, balls: [ball] });
  const singular: ReturnType<IConstructionFieldProbe> = first.value({ frame, field, type: "differential" });
  assert.ok(singular.success && singular.value.type === "differential");
  assert.equal(singular.value.stationaryThreshold, true);
  assert.equal(singular.value.density, 1);
  assert.equal(first.value({ frame, field: edited, type: "density" }).value?.density, 8);
  const wider: ReturnType<typeof prepareConstructionFieldProbe> = prepareConstructionFieldProbe(chart(0.04).samples[1]!, frame);
  assert.ok(wider.success);
  assert.equal(wider.value({ frame, field: edited, type: "density" }).value?.density, 0);
  assert.equal(first.value({ frame, field: edited, type: "density" }).value?.density, 8);
});

test("a translated asymmetric conic maps the phase tangent through either handedness", (): void => {
  const view: IAutoMovieConstructionView = ConstructionShapes.part(
    "column", ConstructionShapes.DOWN, [0, 0.02, 0.04, 0.06, 0.08, 0.1],
    () => [0.02, 0.01, 0.02, 0.01], "open",
  );
  assert.ok(view.fullness.type === "shoulder");
  for (const knot of view.fullness.shoulder.knots) knot.value = 0.58;
  const batch: IConstructionOutput = chart(0.02, view, Math.atan(0.5));
  // The diagonal shoulder is (1 + 0.58) / 2 along both normalized axes.
  // Symmetry gives dy/dx = -1/2. Differentiating y/x = tan(phase)
  // gives dx/dphase = -0.01975 and dy/dphase = +0.009875 m/rad.
  const field: AutoMovieCoreMetaball.IPrepared = AutoMovieCoreMetaball.prepare({
    version: 1, balls: [{ id: "dome", center: [-0.01, 0, 0], radius: 0.04, strength: 8 }],
  });
  for (const sign of [1, -1]) {
    const frame: IConstructionFieldFrame = {
      origin: [0.0158, 0.0079, -0.03], x: [0, sign, 0], y: [1, 0, 0], z: [0, 0, 1],
    };
    const probe: ReturnType<typeof prepareConstructionFieldProbe> =
      prepareConstructionFieldProbe(batch.samples[1]!, frame);
    assert.ok(probe.success);
    const result: ReturnType<typeof probe.value> = probe.value({ type: "differential", field, frame });
    assert.ok(result.success && result.value.type === "differential");
    assert.ok(nclose(result.value.density, 5.359375, 1e-12));
    assert.ok(nclose(result.value.station, -0.2296875, 1e-12));
    assert.ok(nclose(result.value.phase, -229.6875 * sign * 0.009875, 1e-12));
  }
});

test("sections, singular poles, malformed jets and nonrigid axes cannot publish a probe", (): void => {
  const frame: IConstructionFieldFrame = identity();
  const batch: IConstructionOutput = chart(0.02);
  assert.ok(!prepareConstructionFieldProbe(batch.samples[2]!, frame).success);
  const view: IAutoMovieConstructionView = ConstructionShapes.ellipsoid(
    "column", ConstructionShapes.DOWN, 0.02, 0.01, 0.05,
  );
  for (const end of [-50, 50]) {
    const pole: IConstructionAnswer = chart(0.02, view, 0, end).samples[1]!;
    assert.ok(!pole.result.success);
    assert.equal(prepareConstructionFieldProbe(pole, frame), pole.result);
  }
  const jet: IConstructionAnswer = batch.samples[1]!;
  assert.ok(jet.type === "jet" && jet.result.success);
  assert.ok(!prepareConstructionFieldProbe(jet, { ...frame, x: frame.y }).success);
  assert.ok(!prepareConstructionFieldProbe(jet, { ...frame, z: [0, 0, 2] }).success);
  assert.ok(!prepareConstructionFieldProbe(jet, { ...frame, origin: [0, NaN, 0] }).success);
  for (const key of ["p", "u", "v"] as const) {
    const previous: number = jet.result.value[key][0];
    jet.result.value[key][0] = Infinity;
    assert.ok(!prepareConstructionFieldProbe(jet, frame).success);
    jet.result.value[key][0] = previous;
  }
});
