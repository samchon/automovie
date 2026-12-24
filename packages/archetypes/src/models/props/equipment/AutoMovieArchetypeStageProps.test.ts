import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { STAGE_BLADE_LENGTHS } from "../../../internal/stage-prop-geometry/STAGE_BLADE_LENGTHS";
import { AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFencingProp } from "./AutoMovieArchetypeStageFencingProp";
import { AutoMovieArchetypeStageFittedCarrier } from "./AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageLinkedProp } from "./AutoMovieArchetypeStageLinkedProp";
import { AutoMovieArchetypeStageMaceProp } from "./AutoMovieArchetypeStageMaceProp";
import { AutoMovieArchetypeStagePoleBladeProp } from "./AutoMovieArchetypeStagePoleBladeProp";
import { AutoMovieArchetypeStagePracticeSwordProp } from "./AutoMovieArchetypeStagePracticeSwordProp";
import { AutoMovieArchetypeStageShaftProp } from "./AutoMovieArchetypeStageShaftProp";
import { AutoMovieArchetypeStageTwoHandedSwordProp } from "./AutoMovieArchetypeStageTwoHandedSwordProp";
import { AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);
}

const inputs = {
  location: { file: "src/models/props/equipment/AutoMovieArchetypeStageProps.test.ts", line: 25, column: 16 },
  mass: 0.2,
};

function build(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["extent", "direction", "pose"],
    sites: publication.model.affordances.map(({ id }) => id),
  }));
  return { publication, model, reader };
}

function direction(
  subject: ReturnType<typeof build>, site: string, axis: "x" | "y",
) {
  return requireArchetypeFixture(subject.reader.read({
    type: "direction", state: {}, from: { site, axis },
  })).unit;
}

describe("stage prop blades", (): void => {
  test("every blade silhouette rises from its handle end to its stated length with a point and only the cutting forms carry an edge", (): void => {
    for (const kind of ["foil", "epee", "sabre", "shinai", "longsword"] as const) {
      const model = build(AutoMovieArchetypeStageBladeProp.create({ ...inputs, kind, length: STAGE_BLADE_LENGTHS[kind] }, 1),
      );
      assert.equal(model.model.id, "stageBladeProp");
      const length = model.model.dimensions.length!;
      assert.ok(length > 0);
      const extent = archetypeExtent(model.reader, "y");
      near(extent.low, 0, `${kind} starts at the handle`);
      near(extent.high, length, `${kind} ends at its length`);
      assert.equal(model.model.affordances.find(({ id }) => id === "grip")!.kind, "handle");
      assert.equal(model.model.affordances.find(({ id }) => id === "point")!.kind, "surface");
      const hasEdge = model.model.affordances.some(({ id }) => id === "edge");
      assert.equal(hasEdge, kind !== "foil" && kind !== "epee", kind);
      assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    }
    requireDrawnFaults(compiler.model.compile(AutoMovieArchetypeStageBladeProp.create({ ...inputs,  kind: "foil", length: -1 })));
  });

  test("fencing props keep their point and only the sabre adds its blade edge", (): void => {
    for (const kind of ["foil", "epee", "sabre"] as const) {
      const model = build(AutoMovieArchetypeStageFencingProp.create(
          { ...inputs,  kind, length: 1.1 },
          1,
        ),
      );
      near(archetypeExtent(model.reader, "y").high, 1.1, kind);
      assert.equal(model.model.affordances.find(({ id }) => id === "point")!.kind, "surface");
      assert.equal(
        model.model.affordances.some(({ id }) => id === "edge"),
        kind === "sabre",
        kind,
      );
      assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    }
  });

  test("the practice sword and the two-handed sword carry their edges toward +Z", (): void => {
    const practice = build(AutoMovieArchetypeStagePracticeSwordProp.create({ ...inputs, length: 1.16 }, 1),
    );
    const twoHanded = build(AutoMovieArchetypeStageTwoHandedSwordProp.create({ ...inputs, length: 1.16 }, 1),
    );
    near(direction(practice, "edge", "y").z, 1, "practice edge");
    near(direction(twoHanded, "edge", "y").z, 1, "two-handed edge");
    for (const [name, model] of [
      ["practice", practice],
      ["two-handed", twoHanded],
    ] as const) {
      near(archetypeExtent(model.reader, "y").high, model.model.dimensions.length!, name);
      assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    }
    requireDrawnFaults(compiler.model.compile(AutoMovieArchetypeStageTwoHandedSwordProp.create({ ...inputs,  length: 0 })));
  });
});

describe("stage prop shafts and ornaments", (): void => {
  test("a shaft profile stands to its height with a mid-shaft grip", (): void => {
    for (const kind of ["pike", "shuo", "halberd"] as const) {
      const model = build(AutoMovieArchetypeStageShaftProp.create({ ...inputs,  kind, height: 1.5 }, 1),
      );
      const vertical = archetypeExtent(model.reader, "y");
      near(vertical.low, 0, `${kind} foot`);
      near(vertical.high, 1.5, kind);
      const shaft = archetypeExtent(model.reader, "y", ["shaft"]);
      const grip = model.model.affordances.find(({ id }) => id === "grip")!;
      assert.equal(grip.kind, "handle");
      assert.ok(
        grip.length != null &&
          grip.frame.translation.y - grip.length / 2 > shaft.low &&
          grip.frame.translation.y + grip.length / 2 < shaft.high,
        `${kind} grip in shaft`,
      );
      const approach = direction(model, "grip", "x");
      near(approach.y, 1, `${kind} grip +X`);
      const facing = direction(model, "grip", "y");
      near(facing.z, -1, `${kind} grip +Y`);
      assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    }
    requireDrawnFaults(compiler.model.compile(AutoMovieArchetypeStageShaftProp.create({ ...inputs,  kind: "pike", height: 0 })));
  });

  test("a mace carries the grip, point and strike contacts", (): void => {
    const model = build(AutoMovieArchetypeStageMaceProp.create({ ...inputs,  height: 1.5 }, 1),
    );
    const height = 1.5;
    const vertical = archetypeExtent(model.reader, "y");
    near(vertical.low, 0, "mace foot");
    near(vertical.high, height, "mace");
    const grip = model.model.affordances.find(({ id }) => id === "grip")!;
    const point = model.model.affordances.find(({ id }) => id === "point")!;
    const strike = model.model.affordances.find(({ id }) => id === "strike")!;
    assert.equal(grip.kind, "handle");
    assert.ok(Math.abs(point.frame.translation.y - height) <= 1e-12);
    assert.ok(
      Math.abs(
        strike.frame.translation.z -
          archetypeExtent(model.reader, "z", ["ornament"]).high,
      ) <= 1e-12,
    );
    assert.ok(strike.frame.translation.y > grip.frame.translation.y);
    assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    requireDrawnFaults(compiler.model.compile(AutoMovieArchetypeStageMaceProp.create({ ...inputs,  height: 0 })));
  });

  test("a pole blade exposes its shaft marks and adds the side edge only on the side-blade profile", (): void => {
    for (const kind of ["longBlade", "crescentBlade", "sideBlade", "serpentBlade"] as const) {
      const model = build(AutoMovieArchetypeStagePoleBladeProp.create({ ...inputs,  kind, height: 1.6 }, 1),
      );
      near(archetypeExtent(model.reader, "y").high, 1.6, kind);
      for (const id of ["grip", "grip-lower", "grip-upper", "shaft", "tip", "edge", "rear"])
        assert.ok(model.model.affordances.some((site) => site.id === id), `${kind}: ${id}`);
      assert.equal(
        model.model.affordances.some((site) => site.id === "side-edge"),
        kind === "sideBlade",
        kind,
      );
      assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    }
  });

  test("a linked prop hinges its ornament end and reports a turn beyond its hinge", (): void => {
    const model = build(AutoMovieArchetypeStageLinkedProp.create({ ...inputs,  height: 1.4 }, 1),
    );
    assert.equal(model.model.affordances.find(({ id }) => id === "link")!.kind, "hinge");
    const end = model.model.affordances.find(({ id }) => id === "end")!.frame.translation;
    const swung = requireArchetypeFixture(model.reader.read({ type: "pose", state: { link: [90] } }));
    assert.notDeepEqual(swung.affordances.find(({ id }) => id === "end")!.frame.translation, end);
    requireDrawnFaults(model.reader.read({ type: "pose", state: { link: [181] } }));
    assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
  });

  test("the weapon prop factory builds each outline at its height with its own contacts", (): void => {
    const height = 1.5;
    for (const kind of ["mace", "pike", "shuo", "halberd", "longBlade", "offsetHammer", "linked"] as const) {
      const model = build(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind, height }, 1),
      );
      const vertical = archetypeExtent(model.reader, "y");
      near(vertical.low, 0, `${kind} foot`);
      near(vertical.high, height, kind);
      assert.equal(model.model.affordances.find(({ id }) => id === "grip")!.kind, "handle");
      assert.deepEqual(inspectArchetypeModel(compiler, model.publication), []);
    }
    for (const kind of ["mace", "pike", "shuo", "halberd"] as const) {
      const model = build(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind, height }, 1),
      );
      const shaft = archetypeExtent(model.reader, "y", ["shaft"]);
      const grip = model.model.affordances.find(({ id }) => id === "grip")!;
      assert.ok(
        grip.length != null &&
          grip.frame.translation.y - grip.length / 2 > shaft.low &&
          grip.frame.translation.y + grip.length / 2 < shaft.high,
        `${kind} grip in shaft`,
      );
      const approach = direction(model, "grip", "x");
      near(approach.y, 1, `${kind} grip +X`);
      const facing = direction(model, "grip", "y");
      near(facing.z, -1, `${kind} grip +Y`);
    }
    const mace = build(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind: "mace", height }, 1),
    );
    const pike = build(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind: "pike", height }, 1),
    );
    const shuo = build(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind: "shuo", height }, 1),
    );
    const halberd = build(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind: "halberd", height }, 1),
    );
    const width = (weapon: ReturnType<typeof build>): number =>
      archetypeExtent(weapon.reader, "x", ["ornament"]).size;
    assert.ok(
      Math.abs(
        width(mace) - archetypeExtent(mace.reader, "y", ["ornament"]).size,
      ) <= 1e-9,
      "the mace ornament is round",
    );
    assert.ok(width(pike) < width(shuo), "the pike is narrower than the shuo");
    assert.ok(width(shuo) < width(mace), "the shuo is narrower than the mace");
    const side = archetypeExtent(halberd.reader, "x");
    assert.ok(side.high > 2 * -side.low, "the halberd has a side ornament");
    const point = mace.model.affordances.find(({ id }) => id === "point")!;
    const strike = mace.model.affordances.find(({ id }) => id === "strike")!;
    assert.ok(Math.abs(point.frame.translation.y - height) <= 1e-12);
    assert.ok(
      Math.abs(
        strike.frame.translation.z -
          archetypeExtent(mace.reader, "z", ["ornament"]).high,
      ) <= 1e-12,
    );
    assert.ok(
      strike.frame.translation.y > mace.model.affordances.find(({ id }) => id === "grip")!.frame.translation.y,
    );
    requireDrawnFaults(compiler.model.compile(AutoMovieArchetypeStageWeaponProp.create({ ...inputs,  kind: "mace", height: 0 })));
  });

  test("a fitted carrier holds a display down the channel with a belt hook facing its wearer", (): void => {
    const carrier = build(AutoMovieArchetypeStageFittedCarrier.create({ ...inputs, mass: 0.25, display: 1.4 }),
    );
    assert.equal(carrier.model.dimensions.display, 1.4);
    assert.ok(carrier.model.dimensions.length! > 0);
    const mouth = carrier.model.affordances.find(({ id }) => id === "mouth")!.frame.translation;
    const seated = carrier.model.affordances.find(({ id }) => id === "seated")!;
    const opening = carrier.model.affordances.find(({ id }) => id === "opening")!;
    near(mouth.y, carrier.model.dimensions.length!, "mouth at top");
    assert.ok(seated.frame.translation.y > mouth.y, "the display's cap stands above the mouth");
    assert.ok(opening.frame.translation.y > seated.frame.translation.y, "the whole display clears the mouth");
    for (const socket of [seated, opening]) {
      const out = direction(carrier, socket.id, "y");
      near(out.x, 0, "socket x");
      near(out.y, -1, "socket points down");
      near(out.z, 0, "socket z");
    }
    const belt = direction(carrier, "belt", "y");
    near(belt.x, -1, "belt hook faces -X");
    near(belt.y, 0, "belt hook y");
    near(belt.z, 0, "belt hook z");
    assert.deepEqual(inspectArchetypeModel(compiler, carrier.publication), []);
    const { opening: wide, openingDepth: narrow } = carrier.model.dimensions;
    for (const [id, axis] of [
      ["left-wall", "x"],
      ["right-wall", "x"],
      ["front-wall", "z"],
      ["rear-wall", "z"],
    ] as const) {
      const part = carrier.model.parts.find((candidate) => candidate.id === id);
      assert.ok(
        part !== undefined &&
          part.geometry.type === "primitive" &&
          part.geometry.shape.type === "box" &&
          part.transform !== null,
        id,
      );
      if (
        part === undefined ||
        part.geometry.type !== "primitive" ||
        part.geometry.shape.type !== "box" ||
        part.transform === null
      )
        continue;
      const thickness =
        axis === "x" ? part.geometry.shape.width : part.geometry.shape.depth;
      assert.ok(
        Math.abs(
          Math.abs(part.transform.translation[axis]) -
            thickness / 2 -
            (axis === "x" ? narrow! : wide!) / 2,
        ) <= 1e-15,
        `${id} inner face`,
      );
    }
    requireDrawnFaults(compiler.model.compile(AutoMovieArchetypeStageFittedCarrier.create({ ...inputs, mass: 0.25, display: 0 })));
  });
});
