import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutput,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBarrel } from "../../internal/models/furniture/AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeFloorCushion } from "../../internal/models/furniture/AutoMovieArchetypeFloorCushion";
import { AutoMovieArchetypeKitchenSink } from "../../templates/architecture/AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeShower } from "../../templates/architecture/AutoMovieArchetypeShower";
import { AutoMovieArchetypeWashbasin } from "../../templates/architecture/AutoMovieArchetypeWashbasin";
import { AutoMovieArchetypeBeverageSingleUse } from "../../internal/models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { AutoMovieArchetypeDrinkware } from "../../internal/models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeFeedingBottle } from "../../internal/models/props/container/AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeWateringCan } from "../../internal/models/props/container/AutoMovieArchetypeWateringCan";
import { AutoMovieArchetypeBarHospitality } from "../../internal/models/props/household/AutoMovieArchetypeBarHospitality";
import { AutoMovieArchetypeCompactMirror } from "../../templates/props/AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeMakeupItem } from "../../templates/props/AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypePetBowl } from "../../internal/models/props/household/AutoMovieArchetypePetBowl";
import { SANITARY_INPUTS } from "./internal/SANITARY_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";

type Made = IAutoMovieModelDeclaration | IAutoMoviePartModel;

const partModel = (part: IAutoMoviePartAssembly): IAutoMoviePartModel =>
  AutoMovieArchetypePart.model("part", AutoMovieArchetypePart.use(part));

const publicationOf = (declaration: Made) =>
  requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));

/** What the channels of a compiled model move in its picture. */
const outputs = (declaration: Made): readonly IAutoMovieModelOutput[] =>
  requireArchetypeFixture(
    archetypeFamilyCompiler.model.product(publicationOf(declaration), { type: "scene" }),
  ).outputs ?? [];

/** The share that is full at rest of the one room of a model. */
const full = (declaration: Made): number => {
  const [one, ...others] = outputs(declaration);
  assert.equal(others.length, 0);
  assert.equal(one?.channel, "filling");
  assert.ok(one.to.type === "fill");
  return one.to.share;
};

/** Density of what lies in the one room of a model. */
const dense = (declaration: Made): number | undefined => {
  const [one] = outputs(declaration);
  assert.ok(one?.to.type === "fill");
  return one.to.density;
};

/** Resting mass of what lies in the one room of a model. */
const weighed = (declaration: Made): number | undefined => {
  const [one] = outputs(declaration);
  assert.ok(one?.to.type === "fill");
  return one.to.mass;
};

const near = (value: number, expected: number): void =>
  assert.ok(Math.abs(value - expected) < 1e-9, `${value} is not ${expected}`);

/** Check the dry vessel and the table used to load it throughout the filling channel. */
function checkLoad(
  declaration: Made,
  dry: number,
  kilograms: number,
  share: number,
): void {
  const built = publicationOf(declaration);
  near(built.model.properties!.mass, dry);
  const rooms = requireArchetypeFixture(archetypeFamilyCompiler.model.product(built, { type: "fills" }));
  assert.equal(rooms.length, 1);
  const room = rooms[0]!;
  near(room.share, share);
  assert.deepEqual(room.channels, [{ id: "filling", factor: 1 }]);
  assert.equal(room.rows[0]!.share, 0);
  assert.equal(room.rows.at(-1)!.share, 1);
  for (const row of room.rows) near(row.mass.mass, kilograms * row.share / share);
}

describe("what vessels hold", () => {
  test("a straight glass is as full as its level stands high", () => {
    const glass = (fill: number) =>
      AutoMovieArchetypeDrinkware.create({
        kind: "glass", height: 0.15, diameter: 0.08, wall: 0.002, mass: 0.25,
        floorDiameter: 0.08, fullContents: 0.4, fill, level: 0.5,
      });
    near(full(glass(0.5)), 0.5);
    // Half of the full 0.4 kg stands half as high as the inside.
    near(weighed(glass(0.5))!, 0.2);
    assert.equal(outputs(glass(0)).length, 0);
  });

  test("a bottle's room goes up to its mouth", () => {
    const share = full(
      AutoMovieArchetypeDrinkware.create({
        kind: "waterBottle", height: 0.3, diameter: 0.08, neckDiameter: 0.04, neckHeight: 0.035,
        wall: 0.0005, mass: 0.03, fullContents: 1, fill: 1, level: 1,
      }),
    );
    assert.ok(share > 0.9 && share < 1);
  });

  test("a barrel's contents weigh by the share of it that they fill", () => {
    const pail = (contents: AutoMovieArchetypeBarrel.IContents) =>
      AutoMovieArchetypeBarrel.create({
        kind: "steelDrum", sizes: "specimen", diameter: 0.3, height: 0.36, mass: 1.5, wall: 0.0005, contents,
      });
    const part = pail({ mass: 12, depth: 0.17 });
    near(full(part), 0.17 / 0.359);
    near(weighed(part)!, 12);
    checkLoad(part, 1.5, 12, 0.17 / 0.359);
    const whole = pail({ mass: 25 });
    near(full(whole), 1);
    checkLoad(whole, 1.5, 25, 1);
    checkLoad(pail({ mass: 0, depth: 0.17 }), 1.5, 0, 0.17 / 0.359);
  });

  test("milk, food and mascara fill the share their author states", () => {
    const bottle = AutoMovieArchetypeFeedingBottle.create({
      height: 0.24, diameter: 0.07, teatLength: 0.04, teatDiameter: 0.03, mass: 0.2,
      teatMass: 0.015, milk: { mass: 0.12, level: 0.5 },
    });
    near(full(bottle), 0.5);
    near(weighed(bottle)!, 0.12);
    checkLoad(bottle, 0.08, 0.12, 0.5);
    const bag = AutoMovieArchetypePetBowl.REFERENCE.foodBag;
    near(
      full(AutoMovieArchetypePetBowl.create({ kind: "foodBag", ...bag })),
      bag.fill / (bag.bagHeight - bag.wallThickness),
    );
    assert.equal(
      dense(AutoMovieArchetypePetBowl.create({ kind: "foodBag", ...bag, foodDensity: 550 })),
      550,
    );
    const sloped = outputs(
      AutoMovieArchetypePetBowl.create({ kind: "foodBag", ...bag, repose: 25 }),
    )[0];
    assert.ok(sloped?.to.type === "fill" && sloped.to.repose === 25);
    const squeeze = {
      type: "squeeze",
      area: 0.02,
      readings: [{ load: 50, depth: 0.01 }],
      greatest: 0.02,
      source: "Authored for this test.",
    } as const;
    const yieldingBag = AutoMovieArchetypePetBowl.create({
      kind: "foodBag",
      ...bag,
      squeeze,
    });
    assert.deepEqual(outputs(yieldingBag), []);
    const builtBag = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(yieldingBag));
    assert.deepEqual(
      requireArchetypeFixture(archetypeFamilyCompiler.model.product(builtBag, { type: "yields" })),
      { food: squeeze },
    );
    near(
      full(
        partModel(AutoMovieArchetypeMakeupItem.part({
          kind: "mascaraTube", ...AutoMovieArchetypeMakeupItem.REFERENCE.mascaraTube,
          mascara: { level: 0.8 },
        })),
      ),
      0.8,
    );
  });
});

describe("what runs out", () => {
  const falling = { flow: 0.00006, speed: 0.5, falls: 0.2 };
  const stream = { ...falling, color: "#5a3a20" };
  const bar = AutoMovieArchetypeBarHospitality.REFERENCE;
  for (const [name, count, declaration] of [
    ["the holes of a rose", 9,
      AutoMovieArchetypeWateringCan.create({ ...AutoMovieArchetypeWateringCan.REFERENCE, build: { rows: 3 }, stream })],
    ["the spouts of a machine", 2,
      AutoMovieArchetypeBarHospitality.create({ kind: "espressoMachine", ...bar.espressoMachine, stream })],
    ["the rim of a shaker", 1,
      AutoMovieArchetypeBarHospitality.create({ kind: "cocktailShaker", ...bar.cocktailShaker, stream })],
    ["the rim of a can", 1,
      AutoMovieArchetypeBeverageSingleUse.create({
        kind: "beverageCan", ...AutoMovieArchetypeBeverageSingleUse.REFERENCE.beverageCan, stream,
      })],
    ["the front of a bag of food", 1,
      AutoMovieArchetypePetBowl.create({
        kind: "foodBag", ...AutoMovieArchetypePetBowl.REFERENCE.foodBag, stream: falling,
      })],
    ["the spout of a kitchen sink", 1,
      partModel(AutoMovieArchetypeKitchenSink.part({ ...SANITARY_INPUTS.kitchenSink, stream }))],
    ["the spout of a washbasin", 1,
      partModel(AutoMovieArchetypeWashbasin.part({ ...SANITARY_INPUTS.washbasin, stream }))],
    ["the holes of a shower head", 6,
      partModel(AutoMovieArchetypeShower.part({
        ...SANITARY_INPUTS.shower, build: { threads: 6, ring: 0.65 }, stream,
      }))],
  ] as const)
    test(`${name} share the whole flow of one channel`, () => {
      const out = outputs(declaration).filter(({ to }) => to.type === "stream");
      assert.equal(out.length, count);
      assert.ok(out.every(({ channel }) => channel === "pouring"));
      near(out.reduce((flow, { factor = 1 }) => flow + factor, 0), falling.flow);
      const channels = "root" in declaration
        ? declaration.root.part.type === "assembly" && declaration.root.part.controls?.pouring !== undefined ? 1 : 0
        : declaration.rig?.channels?.filter(({ id }) => id === "pouring").length ?? 0;
      assert.equal(channels, 1);
    });
});

test("binds the flow to each declared shower outlet and rejects fractional thread counts", () => {
  const stream = { flow: 0.00014, speed: 1.3, falls: 0.24, color: "#5a3a20" };
  const head = (threads: number) => partModel(AutoMovieArchetypeShower.part({
    ...SANITARY_INPUTS.shower, build: { threads, ring: 0.6 }, stream,
  }));
  for (const threads of [1, 7]) {
    const jets = outputs(head(threads));
    assert.equal(jets.length, threads);
    const names = new Set<string>();
    for (const { to, factor } of jets) {
      assert.ok(to.type === "stream");
      names.add(to.part);
      near(factor, stream.flow / threads);
      near(to.speed, stream.speed);
      near(to.falls, stream.falls);
    }
    assert.deepEqual(names, new Set(Array.from({ length: threads }, (_, i) => `water-${i}`)));
  }
  for (const threads of [0, -1, 2.5, 0x1_0000_0000]) {
    const rejected = archetypeFamilyCompiler.model.compile(head(threads));
    assert.ok(!rejected.success);
    assert.ok(
      rejected.errors.some(({ segments, reason }) =>
        segments.includes("repeats") && segments.at(-1) === 0 && reason.includes("whole number of copies"),
      ),
      JSON.stringify(rejected.errors),
    );
    assert.ok(!rejected.errors.some(({ reason }) => /division by zero/i.test(reason)));
  }
});

test("the holes of a shower head stand on one ring under it and let the water straight down", () => {
  const { shower } = SANITARY_INPUTS;
  const ring = 0.65;
  const { model } = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(partModel(AutoMovieArchetypeShower.part({
    ...shower, build: { threads: 6, ring }, stream: { flow: 0.00006, speed: 0.5, falls: 0.2, color: "#5a3a20" },
  }))));
  const place = (part: string) => {
    const transform = model.parts.find(({ id }) => id === part)?.transform;
    assert.ok(transform, part);
    return transform;
  };
  const head = place("head").translation;
  const holes = Array.from({ length: 6 }, (_, hole) => place(`water-${hole}`));
  for (const [i, { translation, rotation }] of holes.entries()) {
    const next = holes[(i + 1) % 6]!.translation;
    const apart = ({ x, z }: typeof translation): number =>
      Math.sqrt((translation.x - x) * (translation.x - x) + (translation.z - z) * (translation.z - z));
    near(translation.y, shower.threshold + shower.sprayHeight);
    // Six even places on a circle lie as far from each other as from its middle.
    near(apart(head), ring * shower.headRadius);
    near(apart(next), ring * shower.headRadius);
    near(1 - 2 * (rotation.x * rotation.x + rotation.z * rotation.z), -1);
  }
});

describe("powder and mascara", () => {
  const color = { r: 0.6, g: 0.2, b: 0.2 };
  const R = AutoMovieArchetypeMakeupItem.REFERENCE;
  for (const [name, by, factor, declaration] of [
    ["powder on a brush", "powder", 1,
      partModel(AutoMovieArchetypeMakeupItem.part({ kind: "makeupBrush", ...R.makeupBrush, powder: color, give: 0.01 }))],
    ["mascara on a wand", "mascara", 1,
      partModel(AutoMovieArchetypeMakeupItem.part({ kind: "mascaraWand", ...R.mascaraWand, mascara: color }))],
    ["powder in a compact", "worn", -1,
      partModel(AutoMovieArchetypeCompactMirror.part({ kind: "clamshellCompact", ...AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact, powder: color }))],
  ] as const)
    test(`${name} comes and goes by its channel`, () => {
      const [one, ...others] = outputs(declaration);
      assert.equal(others.length, 0);
      assert.deepEqual([one?.channel, one?.factor], [by, factor]);
      assert.ok(one?.to.type === "material" && one.to.property === "opacity");
    });
});

describe("a bean bag under a sitter", () => {
  const bag = (laden?: readonly AutoMovieArchetypeFloorCushion.ISlump[]) =>
    AutoMovieArchetypeFloorCushion.create({
      kind: "beanBag", ...AutoMovieArchetypeFloorCushion.REFERENCE.beanBag, laden,
    });

  test("keeps its outline until a laden one is stated", () => {
    assert.deepEqual([bag().formings, bag().joints, bag().rig], [undefined, undefined, undefined]);
    const giving = bag(
      AutoMovieArchetypeFloorCushion.SLUMP.map(({ up, out }) => ({ up: 0.6 * up, out })),
    );
    assert.deepEqual(giving.rig?.channels?.map(({ id }) => id), ["load"]);
    assert.ok(archetypeFamilyCompiler.model.compile(giving).success);
  });
});
