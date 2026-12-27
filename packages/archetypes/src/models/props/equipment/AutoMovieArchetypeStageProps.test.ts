import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "./AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

function near(actual: number, expected: number, label: string, within: number = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= within, `${label}: ${actual} is not ${expected}`);
}

const MASS = 0.2;

function build(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["extent", "direction", "pose"],
    sites: publication.model.affordances.map(({ id }) => id),
  }));
  return { model, reader };
}

function direction(
  subject: ReturnType<typeof build>, site: string, axis: "x" | "y",
) {
  return requireArchetypeFixture(subject.reader.read({
    type: "direction", state: {}, from: { site, axis },
  })).unit;
}

function site(subject: ReturnType<typeof build>, id: string) {
  const found = subject.model.affordances.find((contact) => contact.id === id);
  assert.ok(found !== undefined, id);
  return found;
}

describe("stage prop blades", (): void => {
  for (const kind of ["foil", "epee", "sabre", "shinai", "longsword"] as const)
    test(`the ${kind} rises from its handle end to its length, and only a cutting form carries an edge`, (): void => {
      const blade = build(AutoMovieArchetypeStageBladeProp.create({ mass: MASS, kind, length: 1.1 }));
      const extent = archetypeExtent(blade.reader, "y");
      near(extent.low, 0, "handle end");
      near(extent.high, 1.1, "point");
      const cuts = kind !== "foil" && kind !== "epee";
      assert.equal(blade.model.affordances.some(({ id }) => id === "edge"), cuts);
      if (cuts) near(direction(blade, "edge", "y").z, 1, "edge toward +Z");
    });

  test("overrides a silhouette's guard and edge with a custom form", (): void => {
    const custom = build(
      AutoMovieArchetypeStageBladeProp.create({
        kind: "foil",
        mass: MASS,
        length: 1.1,
        form: { cuts: true, guard: "cross" },
      }),
    );
    near(direction(custom, "edge", "y").z, 1, "edge toward +Z");
  });
});

describe("stage prop shafts and ornaments", (): void => {
  const weapon = (kind: AutoMovieArchetypeStageWeaponProp.Kind, height: number) =>
    build(AutoMovieArchetypeStageWeaponProp.create({ mass: MASS, kind, height }));

  test("a shaft stands to its height with a mid-shaft grip, each head wider than the last", (): void => {
    const widths = (["pike", "shuo", "mace"] as const).map((kind) => {
      const model = weapon(kind, 1.5);
      const vertical = archetypeExtent(model.reader, "y");
      near(vertical.low, 0, `${kind} foot`);
      near(vertical.high, 1.5, kind);
      const shaft = archetypeExtent(model.reader, "y", ["shaft"]);
      const grip = site(model, "grip");
      assert.ok(
        grip.length != null &&
          grip.frame.translation.y - grip.length / 2 > shaft.low &&
          grip.frame.translation.y + grip.length / 2 < shaft.high,
        `${kind} grip in shaft`,
      );
      near(direction(model, "grip", "x").y, 1, `${kind} grip +X`);
      near(direction(model, "grip", "y").z, -1, `${kind} grip +Y`);
      return archetypeExtent(model.reader, "x", ["ornament"]).size;
    });
    assert.ok(widths[0]! < widths[1]! && widths[1]! < widths[2]!, `${widths}`);
  });

  test("a mace strikes with the front of its round ornament, below its point", (): void => {
    const mace = weapon("mace", 1.5);
    const across = archetypeExtent(mace.reader, "x", ["ornament"]).size;
    near(across, archetypeExtent(mace.reader, "y", ["ornament"]).size, "round");
    near(site(mace, "tip").frame.translation.y, 1.5, "tip", 1e-12);
    const strike = site(mace, "face").frame.translation;
    near(strike.z, archetypeExtent(mace.reader, "z", ["ornament"]).high, "face", 1e-12);
    assert.ok(strike.y > site(mace, "grip").frame.translation.y);
  });

  test("a halberd carries its ornament to one side", (): void => {
    const side = archetypeExtent(weapon("halberd", 1.5).reader, "x");
    assert.ok(side.high > 2 * -side.low, `${side.low} to ${side.high}`);
  });

  test("a pole blade exposes its shaft marks and adds the side edge only on the side-blade profile", (): void => {
    for (const kind of ["longBlade", "sideBlade"] as const) {
      const model = weapon(kind, 1.6);
      near(archetypeExtent(model.reader, "y").high, 1.6, kind);
      for (const id of ["grip", "lowerGrip", "upperGrip", "shaftGrip", "tip", "edge", "rear"])
        site(model, id);
      assert.equal(
        model.model.affordances.some(({ id }) => id === "sideEdge"),
        kind === "sideBlade",
        kind,
      );
    }
  });

  test("a linked prop swings its end about its hinge", (): void => {
    const linked = weapon("linked", 1.4);
    const link = site(linked, "link").frame.translation;
    const end = site(linked, "end").frame.translation;
    const swung = requireArchetypeFixture(
      linked.reader.read({ type: "pose", state: { link: [90] } }),
    ).affordances.find(({ id }) => id === "end")!.frame.translation;
    const away = (point: typeof end): number =>
      Math.hypot(point.x - link.x, point.y - link.y, point.z - link.z);
    near(away(swung), away(end), "as far from the hinge");
    near(
      (swung.x - link.x) * (end.x - link.x) +
        (swung.y - link.y) * (end.y - link.y) +
        (swung.z - link.z) * (end.z - link.z),
      0,
      "a quarter turn away",
    );
  });

  test("a fitted carrier holds a display down the channel with a belt hook facing its wearer", (): void => {
    const carrier = build(AutoMovieArchetypeStageFittedCarrier.create({ mass: 0.25, display: 1.4 }));
    const mouth = site(carrier, "mouth").frame.translation;
    const seated = site(carrier, "seated");
    const opening = site(carrier, "opening");
    near(mouth.y, carrier.model.dimensions.length!, "mouth at top");
    assert.ok(seated.frame.translation.y > mouth.y, "the display's cap stands above the mouth");
    assert.ok(opening.frame.translation.y > seated.frame.translation.y, "the whole display clears the mouth");
    for (const { id } of [seated, opening])
      near(direction(carrier, id, "y").y, -1, `${id} points down`);
    near(direction(carrier, "belt", "y").x, -1, "belt hook faces -X");
    const { opening: wide, openingDepth: narrow } = carrier.model.dimensions;
    for (const [low, high, axis, clear] of [
      ["left-wall", "right-wall", "x", narrow],
      ["front-wall", "rear-wall", "z", wide],
    ] as const) {
      const [first, last] = [low, high]
        .map((id) => archetypeExtent(carrier.reader, axis, [id]))
        .sort((left, right) => left.low - right.low);
      near(last!.low - first!.high, clear!, `clear between ${low} and ${high}`, 1e-15);
    }
  });
});
