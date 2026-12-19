import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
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

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);
}

function requireExtent(
  model: Parameters<typeof archetypeExtent>[0],
  axis: "x" | "y" | "z",
) {
  return archetypeExtent(model, axis);
}

describe("stage prop blades", (): void => {
  test("every blade silhouette rises from its handle end to its stated length with a point and only the cutting forms carry an edge", (): void => {
    for (const kind of ["foil", "epee", "sabre", "shinai", "longsword"] as const) {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStageBladeProp.create({ kind }, 1),
      );
      assert.equal(model.id, "stageBladeProp");
      const length = model.dimensions.length!;
      assert.ok(length > 0);
      const extent = requireExtent(model, "y");
      near(extent.low, 0, `${kind} starts at the handle`);
      near(extent.high, length, `${kind} ends at its length`);
      assert.equal(model.affordance("grip").kind, "handle");
      assert.equal(model.affordance("point").kind, "surface");
      const hasEdge = model.affordances.some(({ id }) => id === "edge");
      assert.equal(hasEdge, kind === "sabre" || kind === "shinai", kind);
      assert.deepEqual(inspectArchetypeModel(model), []);
    }
    assert.ok(!AutoMovieArchetypeStageBladeProp.create({ kind: "foil", length: -1 }).success);
  });

  test("fencing props keep their point and only the sabre adds its blade edge", (): void => {
    for (const kind of ["foil", "epee", "sabre"] as const) {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStageFencingProp.create(
          { kind, length: 1.1 },
          1,
        ),
      );
      near(requireExtent(model, "y").high, 1.1, kind);
      assert.equal(model.affordance("point").kind, "surface");
      assert.equal(
        model.affordances.some(({ id }) => id === "edge"),
        kind === "sabre",
        kind,
      );
      assert.deepEqual(inspectArchetypeModel(model), []);
    }
  });

  test("the practice sword carries its edge while the two-handed sword carries none", (): void => {
    const practice = requireArchetypeFixture(
      AutoMovieArchetypeStagePracticeSwordProp.create({}, 1),
    );
    const twoHanded = requireArchetypeFixture(
      AutoMovieArchetypeStageTwoHandedSwordProp.create({}, 1),
    );
    assert.ok(practice.affordances.some(({ id }) => id === "edge"));
    assert.ok(!twoHanded.affordances.some(({ id }) => id === "edge"));
    for (const [name, model] of [
      ["practice", practice],
      ["two-handed", twoHanded],
    ] as const) {
      near(requireExtent(model, "y").high, model.dimensions.length!, name);
      assert.deepEqual(inspectArchetypeModel(model), []);
    }
    assert.ok(!AutoMovieArchetypeStageTwoHandedSwordProp.create({ length: 0 }).success);
  });
});

describe("stage prop shafts and ornaments", (): void => {
  test("a shaft profile stands to its height with a mid-shaft grip", (): void => {
    for (const kind of ["pike", "shuo", "halberd"] as const) {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStageShaftProp.create({ kind, height: 1.5 }, 1),
      );
      const vertical = requireExtent(model, "y");
      near(vertical.low, 0, `${kind} foot`);
      near(vertical.high, 1.5, kind);
      const shaft = archetypeExtent(model, "y", ["shaft"]);
      const grip = model.affordance("grip");
      assert.equal(grip.kind, "handle");
      assert.ok(
        grip.length != null &&
          grip.frame.translation.y - grip.length / 2 > shaft.low &&
          grip.frame.translation.y + grip.length / 2 < shaft.high,
        `${kind} grip in shaft`,
      );
      const approach = AutoMovieArchetypeFrame.axis(grip.frame, "x");
      near(approach.y, 1, `${kind} grip +X`);
      const facing = AutoMovieArchetypeFrame.axis(grip.frame, "y");
      near(facing.z, -1, `${kind} grip +Y`);
      assert.deepEqual(inspectArchetypeModel(model), []);
    }
    assert.ok(!AutoMovieArchetypeStageShaftProp.create({ kind: "pike", height: 0 }).success);
  });

  test("a mace carries the grip, point and strike contacts", (): void => {
    const model = requireArchetypeFixture(
      AutoMovieArchetypeStageMaceProp.create({ height: 1.5 }, 1),
    );
    const height = 1.5;
    const vertical = requireExtent(model, "y");
    near(vertical.low, 0, "mace foot");
    near(vertical.high, height, "mace");
    const grip = model.affordance("grip");
    const point = model.affordance("point");
    const strike = model.affordance("strike");
    assert.equal(grip.kind, "handle");
    assert.ok(Math.abs(point.frame.translation.y - height) <= 1e-12);
    assert.ok(
      Math.abs(
        strike.frame.translation.z -
          archetypeExtent(model, "z", ["ornament"]).high,
      ) <= 1e-12,
    );
    assert.ok(strike.frame.translation.y > grip.frame.translation.y);
    assert.deepEqual(inspectArchetypeModel(model), []);
    assert.ok(!AutoMovieArchetypeStageMaceProp.create({ height: 0 }).success);
  });

  test("a pole blade exposes its shaft marks and adds the side edge only on the side-blade profile", (): void => {
    for (const kind of ["longBlade", "crescentBlade", "sideBlade", "serpentBlade"] as const) {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStagePoleBladeProp.create({ kind, height: 1.6 }, 1),
      );
      near(requireExtent(model, "y").high, 1.6, kind);
      for (const id of ["grip", "grip-lower", "grip-upper", "shaft", "tip", "edge", "rear"])
        assert.ok(model.affordanceResult(id).success, `${kind}: ${id}`);
      assert.equal(
        model.affordanceResult("side-edge").success,
        kind === "sideBlade",
        kind,
      );
      assert.deepEqual(inspectArchetypeModel(model), []);
    }
  });

  test("a linked prop hinges its ornament end and refuses a turn beyond its hinge", (): void => {
    const model = requireArchetypeFixture(
      AutoMovieArchetypeStageLinkedProp.create({ height: 1.4 }, 1),
    );
    assert.equal(model.affordance("link").kind, "hinge");
    const end = model.affordance("end").frame.translation;
    const swung = requireArchetypeFixture(model.articulate({ link: 90 }));
    assert.notDeepEqual(swung.affordance("end").frame.translation, end);
    assert.ok(!model.articulate({ link: 181 }).success);
    assert.deepEqual(inspectArchetypeModel(model), []);
  });

  test("the weapon prop factory builds each outline at its height with its own contacts", (): void => {
    const height = 1.5;
    for (const kind of ["mace", "pike", "shuo", "halberd", "longBlade", "offsetHammer", "linked"] as const) {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStageWeaponProp.create({ kind, height }, 1),
      );
      const vertical = requireExtent(model, "y");
      near(vertical.low, 0, `${kind} foot`);
      near(vertical.high, height, kind);
      assert.equal(model.affordance("grip").kind, "handle");
      assert.deepEqual(inspectArchetypeModel(model), []);
    }
    for (const kind of ["mace", "pike", "shuo", "halberd"] as const) {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStageWeaponProp.create({ kind, height }, 1),
      );
      const shaft = archetypeExtent(model, "y", ["shaft"]);
      const grip = model.affordance("grip");
      assert.ok(
        grip.length != null &&
          grip.frame.translation.y - grip.length / 2 > shaft.low &&
          grip.frame.translation.y + grip.length / 2 < shaft.high,
        `${kind} grip in shaft`,
      );
      const approach = AutoMovieArchetypeFrame.axis(grip.frame, "x");
      near(approach.y, 1, `${kind} grip +X`);
      const facing = AutoMovieArchetypeFrame.axis(grip.frame, "y");
      near(facing.z, -1, `${kind} grip +Y`);
    }
    const mace = requireArchetypeFixture(
      AutoMovieArchetypeStageWeaponProp.create({ kind: "mace", height }, 1),
    );
    const pike = requireArchetypeFixture(
      AutoMovieArchetypeStageWeaponProp.create({ kind: "pike", height }, 1),
    );
    const shuo = requireArchetypeFixture(
      AutoMovieArchetypeStageWeaponProp.create({ kind: "shuo", height }, 1),
    );
    const halberd = requireArchetypeFixture(
      AutoMovieArchetypeStageWeaponProp.create({ kind: "halberd", height }, 1),
    );
    const width = (weapon: Parameters<typeof archetypeExtent>[0]): number =>
      archetypeExtent(weapon, "x", ["ornament"]).size;
    assert.ok(
      Math.abs(
        width(mace) - archetypeExtent(mace, "y", ["ornament"]).size,
      ) <= 1e-9,
      "the mace ornament is round",
    );
    assert.ok(width(pike) < width(shuo), "the pike is narrower than the shuo");
    assert.ok(width(shuo) < width(mace), "the shuo is narrower than the mace");
    const side = archetypeExtent(halberd, "x");
    assert.ok(side.high > 2 * -side.low, "the halberd has a side ornament");
    const point = mace.affordance("point");
    const strike = mace.affordance("strike");
    assert.ok(Math.abs(point.frame.translation.y - height) <= 1e-12);
    assert.ok(
      Math.abs(
        strike.frame.translation.z -
          archetypeExtent(mace, "z", ["ornament"]).high,
      ) <= 1e-12,
    );
    assert.ok(
      strike.frame.translation.y > mace.affordance("grip").frame.translation.y,
    );
    assert.ok(!AutoMovieArchetypeStageWeaponProp.create({ kind: "mace", height: 0 }).success);
  });

  test("a fitted carrier holds a display down the channel with a belt hook facing its wearer", (): void => {
    const carrier = requireArchetypeFixture(
      AutoMovieArchetypeStageFittedCarrier.create({ display: 1.4 }),
    );
    assert.equal(carrier.dimensions.display, 1.4);
    assert.ok(carrier.dimensions.length! > 0);
    const mouth = carrier.affordance("mouth").frame.translation;
    const seated = carrier.affordance("seated");
    const opening = carrier.affordance("opening");
    near(mouth.y, carrier.dimensions.length!, "mouth at top");
    assert.ok(seated.frame.translation.y > mouth.y, "the display's cap stands above the mouth");
    assert.ok(opening.frame.translation.y > seated.frame.translation.y, "the whole display clears the mouth");
    for (const socket of [seated, opening]) {
      const out = AutoMovieArchetypeFrame.axis(socket.frame, "y");
      near(out.x, 0, "socket x");
      near(out.y, -1, "socket points down");
      near(out.z, 0, "socket z");
    }
    const belt = AutoMovieArchetypeFrame.axis(carrier.affordance("belt").frame, "y");
    near(belt.x, -1, "belt hook faces -X");
    near(belt.y, 0, "belt hook y");
    near(belt.z, 0, "belt hook z");
    assert.deepEqual(inspectArchetypeModel(carrier), []);
    const openingWidth = carrier.dimensions.opening!;
    for (const [id, axis] of [
      ["left-wall", "x"],
      ["right-wall", "x"],
      ["front-wall", "z"],
      ["rear-wall", "z"],
    ] as const) {
      const part = carrier.parts.find((candidate) => candidate.id === id);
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
            openingWidth / 2,
        ) <= 1e-15,
        `${id} inner face`,
      );
    }
    assert.ok(!AutoMovieArchetypeStageFittedCarrier.create({ display: 0 }).success);
  });
});
