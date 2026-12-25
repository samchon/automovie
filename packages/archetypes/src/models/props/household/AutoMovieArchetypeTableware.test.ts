import { TABLEWARE_MODELS } from "../../../internal/tableware-geometry/TABLEWARE_MODELS";
import { TABLEWARE_REFERENCE } from "../../../internal/tableware-geometry/TABLEWARE_REFERENCE";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual} vs ${expected}`,
  );
}

test("declares catalogued plates, platters and the recorded saucer with stacking and rim sites", (): void => {
  const sidePlate = prepareStationery(
    AutoMovieArchetypeTableware.create({
      kind: "plate",
      model: "sidePlate",
    }),
  );
  near(archetypeExtent(sidePlate.reader, "y").low, 0, "sidePlate resting");
  near(archetypeExtent(sidePlate.reader, "x").size, TABLEWARE_MODELS.plate.sidePlate.diameter, "sidePlate diameter");
  near(archetypeExtent(sidePlate.reader, "y").size, TABLEWARE_MODELS.plate.sidePlate.height, "sidePlate height");
  near(sidePlate.model.properties!.mass, TABLEWARE_MODELS.plate.sidePlate.mass, "sidePlate mass");
  const plateTop = stationerySite(sidePlate.model, "top");
  near(plateTop.frame.translation.y, TABLEWARE_REFERENCE.plate.thickness, "sidePlate floor height");
  assert.ok((plateTop.outline?.length ?? 0) >= 3, "sidePlate top outline");
  near(
    Math.max(...plateTop.outline!.map(({ x }) => x)),
    0.06,
    "sidePlate floor reaches as far as its foot",
  );
  near(
    stationerySite(sidePlate.model, "leftEdge").frame.translation.x,
    TABLEWARE_MODELS.plate.sidePlate.diameter / 2,
    "sidePlate leftRim x",
  );
  near(
    stationerySite(sidePlate.model, "rightEdge").frame.translation.x,
    -TABLEWARE_MODELS.plate.sidePlate.diameter / 2,
    "sidePlate rightRim x",
  );
  near(
    stationerySite(sidePlate.model, "underside").width!,
    0.12,
    "sidePlate underside width",
  );

  const dinnerPlate = prepareStationery(
    AutoMovieArchetypeTableware.create({
      kind: "plate",
      model: "dinnerPlate",
    }),
  );
  near(
    archetypeExtent(dinnerPlate.reader, "x").size,
    TABLEWARE_MODELS.plate.dinnerPlate.diameter,
    "dinnerPlate diameter",
  );
  near(dinnerPlate.model.properties!.mass, TABLEWARE_MODELS.plate.dinnerPlate.mass, "dinnerPlate mass");

  const platter = prepareStationery(
    AutoMovieArchetypeTableware.create({
      kind: "platter",
      model: "loft34",
    }),
  );
  near(archetypeExtent(platter.reader, "y").low, 0, "platter resting");
  near(archetypeExtent(platter.reader, "x").size, TABLEWARE_MODELS.platter.loft34.length, "platter length");
  near(archetypeExtent(platter.reader, "z").size, TABLEWARE_MODELS.platter.loft34.width, "platter width");
  near(archetypeExtent(platter.reader, "y").size, TABLEWARE_MODELS.platter.loft34.height, "platter height");
  near(platter.model.properties!.mass, TABLEWARE_MODELS.platter.loft34.mass, "platter mass");
  near(
    stationerySite(platter.model, "underside").width!,
    TABLEWARE_MODELS.platter.loft34.length - 0.3 * TABLEWARE_MODELS.platter.loft34.width,
    "platter underside width",
  );
  near(
    stationerySite(platter.model, "underside").depth!,
    0.7 * TABLEWARE_MODELS.platter.loft34.width,
    "platter underside depth",
  );

  const saucer = prepareStationery(
    AutoMovieArchetypeTableware.create({ kind: "saucer" }),
  );
  near(archetypeExtent(saucer.reader, "y").low, 0, "saucer resting");
  near(archetypeExtent(saucer.reader, "x").size, TABLEWARE_REFERENCE.saucer.diameter, "saucer diameter");
  near(archetypeExtent(saucer.reader, "y").size, TABLEWARE_REFERENCE.saucer.height, "saucer height");
  near(saucer.model.properties!.mass, TABLEWARE_REFERENCE.saucer.mass, "saucer mass");
  near(
    stationerySite(saucer.model, "top").frame.translation.y,
    0.004,
    "saucer floor height",
  );
});

test("reports conflicting, cross-kind, sizeless and unseeded tableware inputs", (): void => {
  const override = compiler.model.compile(
    AutoMovieArchetypeTableware.create({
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
      kind: "plate",
    }),
  );
  requireDrawnFaults(unseeded, "plate without model or seed");
});
