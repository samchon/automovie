import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { test } from "vitest";

import { LIGHT_INPUTS } from "../../../executable/cases/internal/LIGHT_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeFireTorch } from "./AutoMovieArchetypeFireTorch";

test("defines its own fire-torch dimensions and sizes", () => {
  const dimensions: readonly AutoMovieArchetypeFireTorch.Dimension[] = [
    "length",
    "diameter",
    "headDiameter",
    "headLength",
    "mass",
  ];
  const sizes: readonly AutoMovieArchetypeFireTorch.Size[] = ["published", "specimen"];
  for (const dimension of dimensions) assertDimension(dimension);
  for (const size of sizes) assertSize(size);
});

function assertDimension(dimension: AutoMovieArchetypeFireTorch.Dimension): void {
  if (dimension.length === 0) throw new Error("empty dimension");
}

function assertSize(size: AutoMovieArchetypeFireTorch.Size): void {
  if (size.length === 0) throw new Error("empty size");
}

test("reports an impossible fire-torch head", () => {
  const overHead = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeFireTorch.create({
      ...LIGHT_INPUTS.fireTorch,
      headLength: LIGHT_INPUTS.fireTorch.length,
    }),
  );
  if (!requireDrawnFaults(overHead).some(({ segments }) => segments.includes("headLength")))
    throw new Error("fire torch head must leave positive shaft length");
});

test("keeps the fire torch grip clear below the burning head and puts light at the top", () => {
  const torch = prepareStationery(AutoMovieArchetypeFireTorch.create({ ...LIGHT_INPUTS.fireTorch }));
  const shaft = archetypeExtent(torch.reader, "y", ["shaft"]);
  const head = archetypeExtent(torch.reader, "y", ["head"]);
  const grip = stationerySite(torch.model, "grip");
  const light = stationerySite(torch.model, "light");
  const held = LIGHT_INPUTS.fireTorch.length - LIGHT_INPUTS.fireTorch.headDiameter;
  if (Math.abs(shaft.low) > 1e-12) throw new Error("shaft rests on Y zero");
  if (Math.abs(shaft.high - held) > 1e-12) throw new Error("shaft ends beneath head");
  if (Math.abs(head.low - shaft.high) > 1e-12) throw new Error("head starts at shaft top");
  if (Math.abs(head.high - LIGHT_INPUTS.fireTorch.length) > 1e-12)
    throw new Error("head reaches overall length");
  if (Math.abs(grip.frame.translation.y - held / 2) > 1e-12)
    throw new Error("grip centres on clear shaft");
  if (Math.abs((grip.length ?? 0) - held) > 1e-12) throw new Error("grip spans clear shaft");
  if (grip.frame.translation.y + (grip.length ?? 0) / 2 - (head.low + 1e-12) > 1e-9)
    throw new Error("grip stays clear of burning head");
  if (Math.abs(light.frame.translation.y - LIGHT_INPUTS.fireTorch.length) > 1e-12)
    throw new Error("light socket sits at head top");
  const out = AutoMovieGeometryQuaternion.rotateVector(light.frame.rotation, { x: 0, y: 1, z: 0 });
  if (Math.abs(out.y - 1) > 1e-12) throw new Error("light socket points upward");
});

test("sizes a fire torch and its head as its author says", () => {
  for (const sizes of [
    { length: 0.4, diameter: 0.025, headDiameter: 0.06, headLength: 0.12, mass: 0.3 },
    { length: 0.9, diameter: 0.04, headDiameter: 0.1, headLength: 0.05, mass: 1.4 },
    { length: 1.6, diameter: 0.05, headDiameter: 0.09, headLength: 0.3, mass: 2.8 },
  ]) {
    const torch = prepareStationery(AutoMovieArchetypeFireTorch.create({ ...sizes }));
    const head = archetypeExtent(torch.reader, "y", ["head"]);
    const wide = archetypeExtent(torch.reader, "x", ["head"]).size;
    const shaft = archetypeExtent(torch.reader, "x", ["shaft"]).size;
    if (Math.abs(head.high - sizes.length) > 1e-12) throw new Error("overall length");
    if (Math.abs(head.size - sizes.headLength) > 1e-12) throw new Error("head length");
    if (Math.abs(wide - sizes.headDiameter) > 1e-9) throw new Error("head diameter");
    if (Math.abs(shaft - sizes.diameter) > 1e-9) throw new Error("shaft diameter");
    if (Math.abs(torch.model.properties!.mass - sizes.mass) > 1e-12) throw new Error("mass");
    if (
      Math.abs(
        stationerySite(torch.model, "grip").length! - (sizes.length - sizes.headLength),
      ) > 1e-12
    ) throw new Error("bare shaft");
  }
});
