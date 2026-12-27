import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Tack = keyof typeof EQUID_INPUTS.equipment;

/** Each stock tack is compiled once, for every case that measures it. */
const stock = new Map<Tack, Horse>();
function horse(tack: Tack): Horse {
  let worn = stock.get(tack);
  if (worn === undefined) stock.set(tack, worn = fitted(tack));
  return worn;
}

function fitted(tack: Tack, fittings?: AutoMovieArchetypeEquid.ITack["fittings"]) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, tack: { ...EQUID_INPUTS.equipment[tack], fittings } }, 91),
  ));
  const { model } = publication;
  const affordance = (id: string) => {
    const site = model.affordances.find((candidate) => candidate.id === id);
    assert.ok(site, id);
    return site;
  };
  const direction = (site: string, axis: "x" | "y") => {
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
      tables: ["direction"], sites: [site],
    }));
    return requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site, axis } })).unit;
  };
  const segments = (name: string) => requireArchetypeFixture(
    compiler.model.product(publication, { type: "features" }),
  ).filter(({ source }) => source.path[0] === name && typeof source.feature === "number");
  return { ...model, affordance, direction, segments };
}
type Horse = ReturnType<typeof fitted>;

const ids = (model: Horse): string[] => model.affordances.map(({ id }) => id);
const parts = (model: Horse): string[] => model.parts.map(({ id }) => id);
const at = (model: Horse, id: string) =>
  model.affordance(id).frame
    .translation;
const placed = (model: Horse, id: string) => {
  const part = model.parts.find((each) => each.id === id);
  assert.ok(part?.transform, id);
  return part.transform.translation;
};
const near = (actual: number, expected: number, label: string): void =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual} is not ${expected}`,
  );
/** Mirrored across the spine: opposite in X, equal in Y and Z. */
const mirrored = (
  left: { x: number; y: number; z: number },
  right: { x: number; y: number; z: number },
  label: string,
): void => {
  assert.ok(left.x > 0, `${label}: left on +X`);
  near(left.x, -right.x, label);
  near(left.y, right.y, label);
  near(left.z, right.z, label);
};

const RIDING = ["saddle", "both", "double", "trick"] as const;

describe("a horse's tack", (): void => {
  test("looks for the top of the back once, however many corners the saddle has", () => {
    const { equipment, horse: animal } = EQUID_INPUTS;
    const rays = (tack: AutoMovieArchetypeEquid.ITack): number =>
      JSON.stringify(AutoMovieArchetypeHorse.create({ ...animal, tack }, 91))
        .split("\"toward\":{\"x\":0,\"y\":1,\"z\":0},\"stop\":\"exit\"").length - 1;
    for (const tack of ["bare", "bareback", "saddle", "trick"] as const)
      assert.equal(rays(equipment[tack]), 1, tack);
  });

  test("keeps the weighed total and assigns the saddle's own mass", () => {
    for (const tack of [...RIDING, "sidesaddle", "pack", "harness", "bareback", "surcingle", "bare"] as const) {
      const model = horse(tack);
      near(model.properties!.mass, EQUID_INPUTS.horse.mass, tack);
      const { saddle, sideSaddle, pack }: AutoMovieArchetypeEquid.ITack = EQUID_INPUTS.equipment[tack];
      const ridden = saddle ?? sideSaddle;
      if (ridden) near(model.masses.saddle!, ridden.saddleMass, tack);
      if (pack) {
        for (const side of ["left", "right"]) {
          const pads = model.segments(`pad-${side}`);
          assert.equal(pads.length, pack.segments);
          near(pads.reduce((total, { partId }) => total + model.masses[partId]!, 0), pack.padMass, side);
        }
      }
    }
  });

  test("takes the author's own tack sizes and keeps the stock ones beside them", () => {
    const saddle = fitted("saddle", {
      tree: { deck: 0.05, broad: 0.3, gripRise: 0.04 },
      stirrup: { depth: 0.07, height: 0.13 },
      reins: { rise: 0.2 },
      lead: { diameter: 0.012 },
    });
    near(saddle.affordance("seat").width!, 0.3, "pan");
    near(at(saddle, "pommel").y - at(saddle, "saddle").y, 0.09, "pommel");
    near(saddle.affordance("leftStirrup").depth!, 0.07, "tread");
    near(at(saddle, "leftRein").y - at(horse("saddle"), "leftRein").y, 0.05, "hands");
    near(saddle.affordance("lead").aperture!, 0.012, "lead");
    near(saddle.affordance("pommel").length!, 0.12, "stock roll");
    const side = fitted("sidesaddle", { side: { fixed: 0.02, hold: 0.1 } });
    near(side.affordance("fixedHead").aperture!, 0.04, "fixed head");
    near(side.affordance("fixedHead").length!, 0.1, "its held length");
    const vault = fitted("surcingle", { surcingle: { grip: 0.018 } });
    near(vault.affordance("leftGrip").aperture!, 0.036, "handle");
    const trick = fitted("trick", { trick: { horn: 0.02, loop: 0.12 } });
    near(trick.affordance("horn").aperture!, 0.04, "horn");
    near(trick.affordance("leftStrap").width!, 0.12, "foot loop");
  });

  test("lays a harness and a pack of any number of facets, mirrored", () => {
    const build = (equipment: Pick<AutoMovieArchetypeEquid.IHarness, "segments">, tack: "harness" | "pack") =>
      requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeHorse.create({
        ...EQUID_INPUTS.horse,
        tack: tack === "harness"
          ? { harness: { ...EQUID_INPUTS.equipment.harness.harness, ...equipment } }
          : { pack: { ...EQUID_INPUTS.equipment.pack.pack, ...equipment } },
      }))).model;
    const centre = (model: ReturnType<typeof build>, id: string) => {
      const part = model.parts.find((each) => each.id === id);
      assert.ok(part?.transform, id);
      return part.transform.translation;
    };
    // An odd and an even number: with and without a facet on the spine.
    for (const segments of [5, 8]) {
      const harness = build({ segments }, "harness");
      mirrored(centre(harness, "neck-strap-left"), centre(harness, "neck-strap-right"), `neck strap at ${segments}`);
      const pack = build({ segments }, "pack");
      const load = (id: string) =>
        pack.affordances.find((each) => each.id === id)!.frame.translation;
      mirrored(load("leftLoad"), load("rightLoad"), `loads at ${segments}`);
    }
  });

  test("lays the lead on mounted and packed tack and the hitch only in harness", (): void => {
    for (const tack of [...RIDING, "pack", "bareback", "sidesaddle"] as const)
      assert.ok(ids(horse(tack)).includes("lead"), tack);
    for (const tack of ["bare", "harness", "surcingle"] as const)
      assert.ok(!ids(horse(tack)).includes("lead"), tack);
    for (const tack of ["harness", "both"] as const)
      assert.ok(ids(horse(tack)).includes("hitch"), tack);
    for (const tack of [
      "saddle",
      "double",
      "trick",
      "pack",
      "bareback",
      "sidesaddle",
      "surcingle",
      "bare",
    ] as const)
      assert.ok(!ids(horse(tack)).includes("hitch"), tack);
    const both: Set<string> = new Set(parts(horse("both")));
    for (const id of parts(horse("harness"))) assert.ok(both.has(id), id);
    for (const id of ["seat", "lead", "leftRein", "rightRein", "pillion"])
      assert.ok(!ids(horse("bare")).includes(id), id);
  });

  test("centres a saddle's tree a seat long, mirrored stirrups below it and both reins", (): void => {
    const model = horse("saddle");
    const [pommel, cantle] = [at(model, "pommel"), at(model, "cantle")];
    near(pommel.x, 0, "pommel");
    near(cantle.x, 0, "cantle");
    near(pommel.y, cantle.y, "level tree");
    near(pommel.z - cantle.z, model.dimensions["tack.saddle.seatSize"]!, "tree length");
    mirrored(
      at(model, "leftStirrup"),
      at(model, "rightStirrup"),
      "stirrups",
    );
    assert.ok(at(model, "leftStirrup").y < at(model, "seat").y);
    assert.ok(["leftRein", "rightRein"].every((id) => ids(model).includes(id)));
    const trick = horse("trick");
    assert.deepEqual(
      trick.affordance("seat").frame,
      model.affordance("seat").frame,
    );
    assert.deepEqual(
      trick.affordance("pommel").frame,
      model.affordance("pommel").frame,
    );
  });

  test("seats a side-saddle rider facing sideways with one near-side stirrup", (): void => {
    const model = horse("sidesaddle");
    const seat = model.affordance("seat");
    assert.ok(seat.frame.translation.x > 0, "near side");
    near(model.direction("seat", "x").z, -1, "tailward line");
    near(model.direction("seat", "y").y, 1, "upright");
    assert.ok(!ids(model).includes("rightStirrup"));
    assert.ok(at(model, "leftStirrup").x > 0);
    assert.ok(at(model, "fixedHead").x > 0);
    const leaping = model.affordance("leapingHead");
    assert.ok(leaping.length! > 0);
    assert.ok(leaping.frame.translation.y < at(model, "fixedHead").y);
    assert.ok(["leftRein", "rightRein"].every((id) => ids(model).includes(id)));
  });

  test("gives a surcingle two handles over a pad with the seat at its front", (): void => {
    const model = horse("surcingle");
    mirrored(at(model, "leftGrip"), at(model, "rightGrip"), "handles");
    const pad = model.affordance("pad");
    near(pad.frame.translation.x, 0, "pad");
    const seat = at(model, "seat");
    near(seat.y, pad.frame.translation.y, "seat on the pad");
    assert.ok(seat.z <= pad.frame.translation.z + pad.depth! / 2);
    assert.ok(at(model, "leftGrip").y > pad.frame.translation.y);
    const left = model.segments("surcingle-left");
    const right = model.segments("surcingle-right");
    assert.equal(left.length, EQUID_INPUTS.equipment.surcingle.surcingle.segments);
    assert.equal(right.length, left.length);
    left.forEach(({ frame }, index) =>
      mirrored(frame.translation, right[index]!.frame.translation, "surcingle"));
  });

  test("seats the pillion behind the saddle's seat, only under a double", (): void => {
    const model = horse("double");
    const pillion = at(model, "pillion");
    near(pillion.x, 0, "pillion");
    assert.ok(pillion.z < at(model, "cantle").z);
    assert.ok(placed(model, "pillionPad").z < pillion.z);
    assert.ok(!parts(horse("saddle")).includes("pillionPad"));
  });

  test("fits a riding saddle and its lead to a camel's own body", (): void => {
    const declared = AutoMovieArchetypeCamel.create({
      ...AutoMovieArchetypeCamel.REFERENCE, humps: [],
      tack: { ...EQUID_INPUTS.equipment.saddle, saddleBehind: 0.45, colors: { saddle: "#101010" } },
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declared));
    for (const id of ["seat", "leftStirrup", "rightStirrup", "lead", "leadRing", "leftRein"])
      assert.ok(model.affordances.some((site) => site.id === id), id);
    near(model.masses.saddle!, EQUID_INPUTS.equipment.saddle.saddle.saddleMass, "saddle");
    const saddle = declared.parts.find((part) => "id" in part && part.id === "saddle");
    assert.ok(saddle !== undefined && "color" in saddle);
    assert.equal(saddle.color, "#101010");
  });

  test("fits the trick holds on a trick saddle only", (): void => {
    const model = horse("trick");
    const holds = [
      "horn",
      "leftHandhold",
      "rightHandhold",
      "leftStrap",
      "rightStrap",
      "hippodrome",
    ];
    for (const id of holds) assert.ok(ids(model).includes(id), id);
    for (const id of holds)
      assert.ok(!ids(horse("saddle")).includes(id), id);
    mirrored(
      at(model, "leftHandhold"),
      at(model, "rightHandhold"),
      "handholds",
    );
    mirrored(at(model, "leftStrap"), at(model, "rightStrap"), "straps");
    assert.ok(at(model, "horn").y > at(model, "pommel").y);
    assert.ok(at(model, "leftStrap").y < at(model, "seat").y);
  });

  test("lays a harness level and mirrored with its hitch at the pad's station", (): void => {
    const model = horse("harness");
    const hitch = model.affordance("hitch");
    near(placed(model, "pad").z, hitch.frame.translation.z, "pad station");
    mirrored(placed(model, "tug-left"), placed(model, "tug-right"), "tugs");
    mirrored(
      placed(model, "collar-left"),
      placed(model, "collar-right"),
      "collar",
    );
    const breeching = model.segments("breeching");
    const girth = model.segments("girth");
    assert.equal(breeching.length, EQUID_INPUTS.equipment.harness.harness.segments);
    assert.equal(girth.length, breeching.length);
    for (const { frame, partId } of breeching)
      near(frame.translation.y, breeching[0]!.frame.translation.y, partId);
    for (const { frame, partId } of girth)
      near(frame.translation.z, hitch.frame.translation.z, partId);
  });

  test("rests a pack's loads on mirrored pads and ties the follower on the spine", (): void => {
    const model = horse("pack");
    mirrored(at(model, "leftLoad"), at(model, "rightLoad"), "loads");
    for (const [id, sign] of [
      ["leftLoad", 1],
      ["rightLoad", -1],
    ] as const) {
      const out = model.direction(id, "y");
      assert.ok(sign * out.x > 0 && Math.abs(out.z) <= 1e-9, id);
    }
    const tie = at(model, "tie");
    near(tie.x, 0, "tie");
    assert.ok(tie.z < at(model, "leftLoad").z);
    const left = model.segments("pad-left");
    const right = model.segments("pad-right");
    assert.equal(left.length, EQUID_INPUTS.equipment.pack.pack.segments);
    assert.equal(right.length, left.length);
    left.forEach(({ frame }, index) =>
      mirrored(frame.translation, right[index]!.frame.translation, "pad"));
    for (const id of ["cinch", "breast", "breeching"])
      assert.ok(model.segments(id).some(({ source }) => source.feature === 1), id);
    assert.ok(parts(model).includes("hip-left"));
  });
});
