import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/props/household/AutoMovieArchetypeTableware.test.ts",
  line: 13,
  column: 18,
};

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual} vs ${expected}`,
  );
}

test("declares catalogued plates, platters and the recorded saucer with stacking and rim sites", (): void => {
  const sidePlate = prepareStationery(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "plate",
      model: "sidePlate",
    }),
  );
  near(archetypeExtent(sidePlate.reader, "y").low, 0, "sidePlate resting");
  near(archetypeExtent(sidePlate.reader, "x").size, 0.2, "sidePlate diameter");
  near(archetypeExtent(sidePlate.reader, "y").size, 0.02, "sidePlate height");
  near(sidePlate.model.properties!.mass, 0.41, "sidePlate mass");
  const plateTop = stationerySite(sidePlate.model, "top");
  near(plateTop.frame.translation.y, 0.004, "sidePlate floor height");
  assert.ok((plateTop.extent?.length ?? 0) >= 3, "sidePlate top extent");
  near(
    Math.max(...plateTop.extent!.map(({ x }) => x)),
    0.06,
    "sidePlate floor reaches as far as its foot",
  );
  near(
    stationerySite(sidePlate.model, "leftRim").frame.translation.x,
    0.1,
    "sidePlate leftRim x",
  );
  near(
    stationerySite(sidePlate.model, "rightRim").frame.translation.x,
    -0.1,
    "sidePlate rightRim x",
  );
  near(
    stationerySite(sidePlate.model, "underside").width!,
    0.12,
    "sidePlate underside width",
  );

  const dinnerPlate = prepareStationery(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "plate",
      model: "dinnerPlate",
    }),
  );
  near(
    archetypeExtent(dinnerPlate.reader, "x").size,
    0.27,
    "dinnerPlate diameter",
  );
  near(dinnerPlate.model.properties!.mass, 0.77, "dinnerPlate mass");

  const platter = prepareStationery(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "platter",
      model: "loft34",
    }),
  );
  near(archetypeExtent(platter.reader, "y").low, 0, "platter resting");
  near(archetypeExtent(platter.reader, "x").size, 0.338, "platter length");
  near(archetypeExtent(platter.reader, "z").size, 0.24, "platter width");
  near(archetypeExtent(platter.reader, "y").size, 0.031, "platter height");
  near(platter.model.properties!.mass, 0.965, "platter mass");
  near(
    stationerySite(platter.model, "underside").width!,
    0.338 - 0.3 * 0.24,
    "platter underside width",
  );
  near(
    stationerySite(platter.model, "underside").depth!,
    0.7 * 0.24,
    "platter underside depth",
  );

  const saucer = prepareStationery(
    AutoMovieArchetypeTableware.create({ location, kind: "saucer" }),
  );
  near(archetypeExtent(saucer.reader, "y").low, 0, "saucer resting");
  near(archetypeExtent(saucer.reader, "x").size, 0.12, "saucer diameter");
  near(archetypeExtent(saucer.reader, "y").size, 0.014, "saucer height");
  near(saucer.model.properties!.mass, 0.106, "saucer mass");
  near(
    stationerySite(saucer.model, "top").frame.translation.y,
    0.004,
    "saucer floor height",
  );
});

test("reports conflicting, cross-kind, sizeless and unseeded tableware inputs", (): void => {
  const override = compiler.model.compile(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "plate",
      model: "sidePlate",
      diameter: 0.25,
    }),
  );
  const overrideFaults = requireDrawnFaults(override, "override catalogued plate diameter");
  assert.ok(
    overrideFaults.some(({ segments }) => segments.includes("diameter")),
    "override fault names diameter",
  );

  const crossKind = compiler.model.compile(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "plate",
      model: "sidePlate",
      length: 0.27,
    }),
  );
  const crossKindFaults = requireDrawnFaults(crossKind, "platter length on round plate");
  assert.ok(
    crossKindFaults.some(({ segments }) => segments.includes("length")),
    "cross-kind fault names length",
  );

  const flat = compiler.model.compile(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "saucer",
      diameter: 0,
    }),
  );
  const flatFaults = requireDrawnFaults(flat, "saucer without a diameter");
  assert.ok(
    flatFaults.some(({ segments }) => segments.includes("diameter")),
    "saucer fault names diameter",
  );

  const unseeded = compiler.model.compile(
    AutoMovieArchetypeTableware.create({
      location,
      kind: "plate",
    }),
  );
  requireDrawnFaults(unseeded, "plate without model or seed");
});
