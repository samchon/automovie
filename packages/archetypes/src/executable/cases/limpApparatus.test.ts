import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";

/** Authored values: no rope was measured. */
const MATTER: IAutoMovieModelLine.IMatter = {
  stretch: null, bend: 0.002, twist: 0.001, damping: 0.5, source: "Authored for this test.",
};

/** Authored values: no bed was measured. */
const CLOTH = {
  fabric: { bending: 5e-5, warp: 9000, weft: 9000 },
  source: "Authored for this test.",
} as const;

/** The sites that hold each limp part of a model. */
function held(declaration: IAutoMovieModelDeclaration): Record<string, readonly string[]> {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const yields = requireArchetypeFixture(compiler.model.product(publication, { type: "yields" }));
  return Object.fromEntries(
    Object.entries(yields).map(([part, give]) => [part, "held" in give ? give.held : []]),
  );
}

test("a rope, a strap or a bed is limp only when its matter is measured", (): void => {
  const rope = { ...GYM_INPUTS.climbingRope };
  const rings = { ...GYM_INPUTS.rings };
  const bed = { ...GYM_INPUTS.trampoline };
  const lariat = { ...SPORT_INPUTS.lariat };
  for (const stiff of [
    AutoMovieArchetypeClimbingRope.create(rope),
    AutoMovieArchetypeStillRings.create(rings, 1),
    AutoMovieArchetypeTrampoline.create(bed, 1),
    AutoMovieArchetypeLariat.create(lariat),
  ])
    assert.deepEqual(held(stiff), {}, stiff.name);
  for (const length of [4, 6.5]) {
    const limp = AutoMovieArchetypeClimbingRope.create({ ...rope, length, matter: MATTER });
    assert.deepEqual(new Set(Object.values(held(limp)).flat()), new Set(["anchor"]));
    assert.deepEqual(limp.joints, []);
  }
  assert.deepEqual(held(AutoMovieArchetypeStillRings.create({ ...rings, webbing: MATTER }, 1)), {
    "left-strap": ["leftStrapTop", "leftStrapFoot"],
    "right-strap": ["rightStrapTop", "rightStrapFoot"],
  });
  assert.deepEqual(held(AutoMovieArchetypeTrampoline.create({ ...bed, cloth: CLOTH }, 1)), {
    bed: ["leftHemEdge", "rightHemEdge", "frontHemEdge", "backHemEdge"],
  });
  assert.deepEqual(
    new Set(Object.values(held(AutoMovieArchetypeLariat.create({ ...lariat, turns: 4, matter: MATTER }))).flat()),
    new Set(["eye", "tail"]),
  );
});

test("the bed of a trampoline goes down to the floor and its springs follow", (): void => {
  const { model, reader } = prepareArchetype(
    AutoMovieArchetypeTrampoline.create({ ...GYM_INPUTS.trampoline }, 1),
  );
  const { height, bedThickness, dip } = model.dimensions as Record<string, number>;
  assertNear(dip!, height! - bedThickness!, "to the floor");
  const down = { dip: [0.5] };
  assertNear(archetypeExtent(reader, "y", ["bed"], down).high, height! - 0.5, "the bed");
  assertNear(archetypeExtent(reader, "y", ["rail-left"], down).high, archetypeExtent(reader, "y", ["rail-left"]).high, "the frame");
  const spring = requireArchetypeFixture(reader.read({
    type: "extent",
    state: down,
    parts: ["spring-left-1"],
    along: { x: 0, y: 1, z: 0 },
  }));
  assert.ok(spring.min < height! - 0.49, "a spring follows");
});

test("a band pulls back with its measured force at twice its length", (): void => {
  const { loop, tube } = GYM_INPUTS.resistanceBand;
  /** Newtons with which each free end draws back, by how far it is drawn. */
  const pulls = (declaration: IAutoMovieModelDeclaration, drawn: number): Record<string, number> => {
    const publication = requireArchetypeFixture(compiler.model.compile(declaration));
    const rig = requireArchetypeFixture(compiler.model.product(publication, { type: "statedRig" }));
    return Object.fromEntries((rig?.coordinates ?? []).map(
      ({ coordinate, stiffness }) => [coordinate.of, stiffness! * drawn],
    ));
  };
  const flat = pulls(AutoMovieArchetypeResistanceBand.create({ ...loop }), 1.0414);
  assert.deepEqual(Object.keys(flat), ["stretch"]);
  assertNear(flat.stretch!, 289, "the loop");
  assert.deepEqual(pulls(AutoMovieArchetypeResistanceBand.create({ ...tube }), 0.6), {});
  // Both halves carry one force, so each is drawn by its own 0.6 m.
  const halves = pulls(AutoMovieArchetypeResistanceBand.create({ ...tube, pull: 90 }), 0.6);
  assert.deepEqual(Object.keys(halves), ["leftStretch", "rightStretch"]);
  assertNear(halves.leftStretch!, 90, "the left half");
  assertNear(halves.rightStretch!, 90, "the right half");
});

test("a lariat's loop closes as its hondo runs in, and the hand takes the rope", (): void => {
  const { model, reader } = prepareArchetype(
    AutoMovieArchetypeLariat.create({ ...SPORT_INPUTS.lariat }),
  );
  const { loop, hondoLength, close } = model.dimensions as Record<string, number>;
  assertNear(close!, (loop! - hondoLength!) / 2, "until the loop is as small as its eye");
  const rest = archetypeExtent(reader, "z", ["hondo"]);
  const run = archetypeExtent(reader, "z", ["hondo"], { close: [0.1] });
  assertNear(run.high, rest.high - 0.1, "the hondo runs in");
});
