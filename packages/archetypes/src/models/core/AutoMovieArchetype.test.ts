import assert from "node:assert/strict";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDoor } from "../architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeHobble } from "../animals/equine/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeLiddedCase } from "../props/container/AutoMovieArchetypeLiddedCase";
import { AutoMovieArchetype } from "./AutoMovieArchetype";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function door() {
  return requireArchetypeFixture(AutoMovieArchetypeDoor.create({}, 3));
}

describe("AutoMovieArchetype", (): void => {
  test("compiles a declaration and refuses an invalid one", (): void => {
    const declaration: IAutoMovieModelDeclaration = {
      id: "bar",
      name: "bar",
      dimensions: {
        family: "box",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [
        {
          id: "body",
          shape: { type: "box", width: 1, height: 2, depth: 3 },
        },
      ],
      physics: null,
    };
    const compiled = AutoMovieArchetype.compile(declaration);
    assert.ok(compiled.success, JSON.stringify(compiled));
    assert.equal(compiled.value.id, "bar");
    assert.equal(compiled.value.parts.length, 1);
    assert.equal(compiled.value.properties, null);
    const refused = AutoMovieArchetype.compile({
      ...declaration,
      parts: [
        {
          id: "body",
          shape: { type: "box", width: 0, height: 2, depth: 3 },
        },
      ],
    });
    assert.ok(!refused.success);
    assert.ok(refused.errors.length > 0);
  });

  test("resolves a contact or lists the declared contacts when absent", (): void => {
    const model = door();
    assert.equal(model.affordanceResult("pull").success, true);
    assert.deepEqual(
      model.affordanceResult("missing").success,
      false,
    );
    const refused = model.affordanceResult("missing");
    assert.ok(!refused.success);
    assert.ok(
      JSON.stringify(refused.errors).includes("pull"),
      JSON.stringify(refused.errors),
    );
    assert.throws(() => model.affordance("missing" as never));
  });

  test("maps contact coordinates over the extent and refuses a coordinate past it", (): void => {
    const model = door();
    const contact = model.affordance("pull");
    const from = model.site("pull", 0, 0).translation;
    const to = model.site("pull", 1, 0).translation;
    assert.ok(
      Math.hypot(
        to.x - from.x,
        to.y - from.y,
        to.z - from.z,
      ) > 0,
    );
    assert.ok(contact.length !== undefined);
    assert.ok(!model.siteResult("pull", 2, 0).success);
    assert.throws(() => model.site("pull", -1, 0));
  });

  test("places a contact frame with the rigid motion of the model", (): void => {
    const model = door();
    const frame = model.affordance("pull").frame;
    const placed = model.placed("pull", {
      translation: { x: 10, y: 2, z: 5 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    });
    const near = (actual: number, expected: number, label: string) =>
      assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}`);
    near(placed.translation.x, 10 + frame.translation.z, "x");
    near(placed.translation.y, 2 + frame.translation.y, "y");
    near(placed.translation.z, 5 - frame.translation.x, "z");
  });

  test("articulates a joint, remembers its travel and refuses a value beyond its limit", (): void => {
    const model = door();
    const posed = model.articulate({ hinge: 30 });
    assert.ok(posed.success, JSON.stringify(posed));
    assert.equal(posed.value.state.hinge, 30);
    assert.equal(requireArchetypeFixture(posed.value.travel("hinge")), 30);
    assert.equal(model.state.hinge, undefined);
    const refused = model.articulate({ hinge: 179 });
    assert.ok(!refused.success);
    assert.ok(refused.errors.some(({ axis }) => axis === "hinge"));
    assert.equal(refused.value, model);
  });

  test("lays a line between its moving ends and reports an unknown line", (): void => {
    const hobble = requireArchetypeFixture(
      AutoMovieArchetypeHobble.create({ cannon: 0.05, strap: 0.3 }),
    );
    assert.ok(hobble.spans.length > 0);
    const id = hobble.spans[0]!.id;
    const line = requireArchetypeFixture(hobble.span(id));
    assert.ok(line.length > 0);
    const missing = hobble.span("missing");
    assert.ok(!missing.success);
    assert.ok(missing.errors.length > 0);
  });

  test("reads colliders in the posed space", (): void => {
    const model = door();
    const rest = model.shapes();
    const posed = requireArchetypeFixture(model.articulate({ hinge: 45 }));
    const opened = posed.shapes();
    assert.ok(rest.length > 0);
    assert.equal(opened.length, rest.length);
    assert.notEqual(JSON.stringify(opened), JSON.stringify(rest));
  });

  test("offers a contact reader at absolute travels and refuses its unknown contact", (): void => {
    const model = door();
    const reader = model.prepareArticulateSite();
    assert.ok(reader !== undefined);
    const posed = requireArchetypeFixture(model.articulate({ hinge: 45 }));
    const pulled = reader!("pull", { hinge: 45 });
    assert.ok(pulled !== undefined);
    assert.deepEqual(pulled!.frame, posed.affordance("pull").frame);
    assert.equal(reader!("missing", {}), undefined);
  });

  test("reposes replacement parts while keeping identity, dimensions and rest mass", (): void => {
    const model = door();
    const moved = model.parts.map((part) =>
      part.transform === null
        ? part
        : {
            ...part,
            transform: {
              ...part.transform,
              translation: {
                ...part.transform.translation,
                x: part.transform.translation.x + 0.25,
              },
            },
          },
    );
    const reposed = model.reposed(moved);
    assert.equal(reposed.id, model.id);
    assert.deepEqual(reposed.dimensions, model.dimensions);
    assert.deepEqual(reposed.properties, model.properties);
    assert.deepEqual(
      reposed.parts.map(({ id }) => id),
      model.parts.map(({ id }) => id),
    );
    const part = model.parts.find(({ transform }) => transform !== null)!;
    const next = reposed.parts.find(({ id }) => id === part.id)!;
    assert.ok(
      Math.abs(
        next.transform!.translation.x -
          (part.transform!.translation.x + 0.25),
      ) <= 1e-9,
    );
  });

  test("reports a joint's carried inertia and resistance about its axis", (): void => {
    const model = door();
    const moment = requireArchetypeFixture(model.jointMoment("hinge"));
    assert.ok(moment > 0);
    const resistance = requireArchetypeFixture(
      model.jointResistance("hinge", {
        force: model.dimensions.force!,
        at: "pull",
      }),
    );
    assert.ok(resistance.inertia > 0);
    assert.ok(resistance.frictionTorque >= 0);
    const refused = model.jointMoment("pull" as never);
    assert.ok(!refused.success);
    assert.ok(refused.errors.length > 0);
  });

  test("prepares a cavity and a joint sweep by id, refusing an unknown id", (): void => {
    const model = requireArchetypeFixture(
      AutoMovieArchetypeLiddedCase.create({}, 4),
    );
    const cavity = requireArchetypeFixture(model.cavity("inside"));
    assert.equal(typeof cavity.admit, "function");
    const sweep = requireArchetypeFixture(model.sweep("hinge"));
    const clear = requireArchetypeFixture(
      sweep({ from: 0, to: 90, obstacles: [] }),
    );
    assert.equal(clear, null);
    assert.ok(!model.cavity("missing" as never).success);
    assert.ok(!model.sweep("missing" as never).success);
  });

  test("reads a part surface and its measured friction pair, refusing an unknown one", (): void => {
    const model = door();
    const part = model.parts[0]!.id;
    const material = model.surface(part);
    assert.ok(material === null || typeof material === "string");
    assert.equal(model.surface("missing"), null);
    const refused = model.friction("missing", "wood");
    assert.ok(!refused.success);
    assert.ok(refused.errors.length > 0);
  });

  test("breaks a door at its calibrated hit and returns null below it", (): void => {
    const model = door();
    const below = requireArchetypeFixture(
      model.broken({
        energy: 1,
        momentum: { x: 0, y: 1, z: 0 },
      }),
    );
    assert.equal(below, null);
    const hit = requireArchetypeFixture(
      model.broken({
        energy: 1e6,
        momentum: { x: 0, y: 0, z: 2 },
      }),
    )!;
    assert.ok(hit.remainder !== null || hit.fragments.length > 0);
    assert.equal(
      typeof hit.velocity.x === "number" &&
        typeof hit.angularVelocity.x === "number",
      true,
    );
  });

  test("reads the moment of inertia about a line in the model space", (): void => {
    const model = door();
    const moment = requireArchetypeFixture(
      model.moment({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }),
    );
    assert.ok(moment > 0);
  });

  test("returns the compiled state in a stable frame", (): void => {
    const model = door();
    assert.deepEqual(model.state, {});
    assert.equal(model.hasArticulations, true);
    assert.equal(model.origin, "generated");
    assert.equal(model.skeleton, null);
    assert.equal(model.asset, null);
    assert.ok(model.affordances.some(({ id }) => id === "pull"));
    assert.ok(model.masses !== null);
    const identity = { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } };
    assert.deepEqual(model.placed("pull", identity).translation, model.affordance("pull").frame.translation);
  });
});
