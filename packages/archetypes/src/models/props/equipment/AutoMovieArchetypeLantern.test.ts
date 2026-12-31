import { test } from "vitest";

import { LIGHT_INPUTS } from "../../../executable/cases/internal/LIGHT_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeLantern } from "./AutoMovieArchetypeLantern";

test("defines its own lantern dimensions and sizes", () => {
  const dimensions: readonly AutoMovieArchetypeLantern.Dimension[] = [
    "height",
    "shade",
    "crown",
    "wall",
    "overall",
    "base",
    "bail",
    "fount",
    "wire",
    "tube",
    "lift",
    "mass",
  ];
  const sizes: readonly AutoMovieArchetypeLantern.Size[] = ["published", "specimen"];
  if (dimensions.length !== 12) throw new Error("lantern dimensions");
  if (sizes.length !== 2) throw new Error("lantern sizes");
});

test("reports impossible lantern fount or bail fits", () => {
  const overFount = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern, fount: 0.25 }),
  );
  requireDrawnFaults(overFount, "fount and globe must fit within overall height");
  const overWire = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern, wire: 0.5 }),
  );
  if (!requireDrawnFaults(overWire).some(({ segments }) => segments.includes("wire")))
    throw new Error("bail wire must be thinner than the bail is high");
});

test("responds to authored lantern fount and wire dimensions and keeps contacts on their carriers", () => {
  const fount = 0.08;
  const wire = 0.005;
  const lantern = prepareStationery(AutoMovieArchetypeLantern.create({ fount, wire }));
  const fountExtent = archetypeExtent(lantern.reader, "y", ["fount"]);
  const globeExtent = archetypeExtent(lantern.reader, "y", ["globe"]);
  const grip = stationerySite(lantern.model, "grip");
  const hook = stationerySite(lantern.model, "hook");
  const light = stationerySite(lantern.model, "light");
  const bailTop = 16 * 0.0254;
  if (Math.abs(fountExtent.high - fount) > 1e-12) throw new Error("fount uses authored height");
  if (Math.abs(globeExtent.low - fount) > 1e-12) throw new Error("globe sits on fount");
  if (Math.abs((grip.aperture ?? 0) - wire) > 1e-12)
    throw new Error("grip aperture uses authored wire");
  if (Math.abs(grip.frame.translation.y - (bailTop - wire / 2)) > 1e-12)
    throw new Error("grip centres on bail wire");
  if (Math.abs(hook.frame.translation.y - grip.frame.translation.y) > 1e-12)
    throw new Error("hook shares bail centre");
  if (Math.abs(light.frame.translation.y - fount) > 1e-12)
    throw new Error("burner light sits on fount");
});

test("swings the lantern bail to the floor", () => {
  const lantern = prepareStationery(AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern }, 1), true);
  const travel = stationerySite(lantern.model, "bail").travel!;
  if (!(travel > 90 && travel < 180)) throw new Error(`bail turns ${travel}`);
  const fallen = requireArchetypeFixture(
    lantern.reader.read({ type: "pose", state: { bail: [travel] } }),
  ).parts.find(({ id }) => id === "bail");
  if (!fallen?.transform) throw new Error("the bail is a placed part");
  if (Math.abs(fallen.transform.translation.y - lantern.model.dimensions.wire! / 2) > 1e-6)
    throw new Error("the bail lies on the floor");
  if (
    archetypeExtent(lantern.reader, "z", ["bail"], { bail: [travel] }).high >=
    archetypeExtent(lantern.reader, "z", ["fount"]).low
  ) throw new Error("behind the fount");
});

test("lifts the lantern globe and cap off the burner between tubes that stay", () => {
  for (const declaration of [
    AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern }, 1),
    AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern, tube: 0.016, lift: 0.03 }),
  ]) {
    const { model, reader } = prepareStationery(declaration, true);
    const size = model.dimensions;
    const { travel } = stationerySite(model, "lift");
    if (travel !== size.lift) throw new Error("lift travel");
    const height = (part: string, lift: number) =>
      archetypeExtent(reader, "y", [part], { lift: [lift] });
    for (const part of ["globe", "cap", "lever"])
      if (Math.abs(height(part, travel!).low - height(part, 0).low - travel!) > 1e-9)
        throw new Error(`${part} rises by the lift`);
    for (const part of ["tubeLeft", "tubeRight", "collar"]) {
      const moved = height(part, travel!);
      const rest = height(part, 0);
      if (Math.abs(moved.low - rest.low) > 1e-9 || Math.abs(moved.high - rest.high) > 1e-9)
        throw new Error(`${part} stays`);
    }
    for (const side of ["Left", "Right"]) {
      const tube = archetypeExtent(reader, "y", [`tube${side}`]);
      if (Math.abs(tube.low - size.fount!) > 1e-9) throw new Error("a tube stands on the fount");
      if (Math.abs(tube.high - height("collar", 0).high) > 1e-9)
        throw new Error("a tube reaches the ring");
      if (Math.abs(archetypeExtent(reader, "z", [`tube${side}`]).size - size.tube!) > 1e-4)
        throw new Error("a tube is as thick as its author says");
    }
  }
});

test("sets a lantern globe's opacity from the stated opacity parameter", () => {
  const stock = AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern }, 1);
  const frosted = AutoMovieArchetypeLantern.create({ ...LIGHT_INPUTS.lantern, opacity: 0.4 }, 1);
  requireArchetypeFixture(archetypeFamilyCompiler.model.compile(frosted));
  for (const [lamp, opacity] of [[stock, 0.15], [frosted, 0.4]] as const) {
    const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(lamp, { type: "scene" }));
    const globe = scene.parts.filter(({ name }) => name === "globe");
    if (globe.length === 0) throw new Error("globe");
    for (const part of globe)
      if (scene.materials.find(({ id }) => id === part.material)?.opacity !== opacity)
        throw new Error("opacity");
  }
});
