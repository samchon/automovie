import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentPassage,
  IAutoMovieError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";

describe("draftEnvironmentPassage", (): void => {
  it("bridges two doors at the middle of their clear passages", (): void => {
    const place = compile(
      span("east/ground/door", "west/ground/door", {
        type: "bridge",
        thickness: 0.2,
      }),
    );
    // The walls' centre lines lie at z = 3 and z = 8.
    near(place.anchors["span/from"]!.translation, { x: 2, y: 0, z: 3 });
    near(place.anchors["span/to"]!.translation, { x: 2, y: 0, z: 8 });
    const [deck] = place.stage.space!.surfaces.filter(
      ({ id }) => id === "yard/span/deck",
    );
    assert.equal(deck!.kind, "platform");
    near(deck!.polygon[0]!, { x: 1.4, y: 0, z: 3 });
    near(deck!.polygon[2]!, { x: 2.6, y: 0, z: 8 });
    assert.deepEqual(place.runtime.world.routes[0]!.waypoints.length, 2);
  });

  it("climbs from the lower end whichever end is stated first", (): void => {
    const content = (from: string, to: string) =>
      span(from, to, { type: "stairs", steps: { maximumRiser: 0.18 } });
    const up = compile(content("low", "high"));
    const down = compile(content("high", "low"));
    // 1 m over risers of at most 0.18 m takes six steps.
    const steps = up.stage.set.filter(({ node }) => node.includes("/step"));
    assert.equal(steps.length, 6);
    assert.deepEqual(up.anchors.span, down.anchors.span);
    const top = up.stage.space!.surfaces.find(
      ({ id }) => id === "yard/span/step6",
    )!;
    assert.ok(nclose(top.anchor!.y, 1, 1e-9));
    near(up.anchors["span/to"]!.translation, { x: 10, y: 1, z: 3 });
    near(down.anchors["span/to"]!.translation, { x: 10, y: 0, z: 0 });
  });

  it("keeps a ramp's top on both landings", (): void => {
    const place = compile(
      span("low", "high", { type: "ramp", thickness: 0.1, maximumSlope: 0.34 }),
    );
    const deck = place.stage.space!.surfaces.find(
      ({ id }) => id === "yard/span/deck",
    )!;
    assert.equal(deck.kind, "ramp");
    assert.ok(nclose(deck.anchor!.y, 0));
    assert.ok(nclose(deck.rampTo!.y, 1));
    const model = place.runtime.models.find(({ id }) => id === "yard/span/deck")!;
    const { geometry } = model.parts[0]!;
    assert.ok(geometry.type === "mesh");
    const heights = geometry.mesh.positions.filter((_, at) => at % 3 === 1);
    assert.ok(nclose(Math.min(...heights), -0.1));
    assert.ok(nclose(Math.max(...heights), 1));
  });

  it("refuses what the ends cannot carry, with the measure", (): void => {
    for (const [content, axis, value] of [
      [span("low", "high", { type: "bridge", thickness: 0.2 }), "to", 1],
      [span("low", "low", { type: "bridge", thickness: 0.2 }), "to", 0],
      [
        span("low", "high", { type: "ramp", thickness: 0.2, maximumSlope: 0.1 }),
        "form.maximumSlope",
        1 / 3,
      ],
      [
        span("low", "high", { type: "stairs", steps: { count: 4, maximumRiser: 0.2 } }),
        "form.steps",
        0.25,
      ],
      [
        span("low", "high", {
          type: "stairs",
          steps: { count: 1, minimumCount: 2, maximumCount: 20 },
        }),
        "form.steps.count",
        1,
      ],
      [
        span("low", "high", {
          type: "stairs",
          steps: { count: 21, minimumCount: 2, maximumCount: 20 },
        }),
        "form.steps.count",
        21,
      ],
      // 1 m over risers of at most 0.04 m takes 25 steps, past the greatest.
      [
        span("low", "high", {
          type: "stairs",
          steps: { maximumRiser: 0.04, maximumCount: 20 },
        }),
        "form.steps",
        25,
      ],
      [
        {
          ...span("east/ground/door", "east", { type: "bridge", thickness: 0.2 }),
          width: 1.5,
        },
        "width",
        1.5,
      ],
      [
        {
          ...span("east/ground/door", "east", { type: "bridge", thickness: 0.2 }),
          headroom: 2.1,
        },
        "headroom",
        2.1,
      ],
      [
        span("east/ground/door", "low", { type: "bridge", thickness: 0.2 }),
        "from",
        (Math.atan2(8, 3) * 180) / Math.PI,
      ],
    ] as const) {
      const errors = refuse(content);
      assert.equal(errors.length, 1, JSON.stringify(errors, null, 2));
      assert.equal(errors[0]!.path, `entries.span.content.${axis}`);
      assert.ok(nclose(errors[0]!.value as number, value), `${errors[0]!.value}`);
    }
  });

  it("fits only the ends it is told to, and refuses a fitted end at no opening", (): void => {
    const wide = {
      ...span("east/ground/door", "east", { type: "bridge", thickness: 0.2 }),
      width: 1.5,
    };
    // Fitted, the door's clear width refuses the deck; unfitted, it lands on the anchor.
    assert.equal(refuse({ ...wide, fit: ["from"] })[0]!.path, "entries.span.content.width");
    const loose = compile({ ...wide, fit: [] });
    near(
      loose.anchors["span/from"]!.translation,
      loose.anchors["east/ground/door"]!.translation,
    );
    const [error, ...rest] = refuse({
      ...span("low", "high", { type: "bridge", thickness: 0.2 }),
      fit: ["to"],
    });
    assert.equal(error!.path, "entries.span.content.to");
    assert.equal(error!.value, "high");
    assert.equal(rest.length, 0);
  });

  it("names the end that no entry has", (): void => {
    const [error, ...rest] = refuse(
      span("low", "east/ground/gate", { type: "bridge", thickness: 0.2 }),
    );
    assert.equal(error!.path, "entries.span.content.to");
    assert.equal(error!.value, "east/ground/gate");
    assert.equal(rest.length, 0);
  });

  it("refuses non-finite and non-positive sizes and step limits", (): void => {
    const cases: readonly [IAutoMovieEnvironmentPassage, string, number][] = [
      [
        {
          ...span("low", "high", { type: "bridge", thickness: 0.2 }),
          width: Number.NaN,
        },
        "width",
        Number.NaN,
      ],
      [
        {
          ...span("low", "high", { type: "bridge", thickness: 0.2 }),
          width: 0,
        },
        "width",
        0,
      ],
      [
        {
          ...span("low", "high", { type: "bridge", thickness: 0.2 }),
          width: undefined as unknown as number,
        },
        "width",
        undefined as unknown as number,
      ],
      [
        {
          ...span("low", "high", { type: "bridge", thickness: 0.2 }),
          headroom: Number.POSITIVE_INFINITY,
        },
        "headroom",
        Number.POSITIVE_INFINITY,
      ],
      [
        {
          ...span("low", "high", { type: "bridge", thickness: 0.2 }),
          headroom: 0,
        },
        "headroom",
        0,
      ],
      [
        span("low", "high", { type: "bridge", thickness: Number.NaN }),
        "form.thickness",
        Number.NaN,
      ],
      [
        span("low", "high", { type: "ramp", thickness: 0, maximumSlope: 0.5 }),
        "form.thickness",
        0,
      ],
      [
        span("low", "high", {
          type: "ramp",
          thickness: 0.2,
          maximumSlope: Number.NaN,
        }),
        "form.maximumSlope",
        Number.NaN,
      ],
      [
        span("low", "high", { type: "ramp", thickness: 0.2, maximumSlope: 0 }),
        "form.maximumSlope",
        0,
      ],
      [
        span("low", "high", {
          type: "stairs",
          steps: { count: 4, maximumRiser: 0 },
        }),
        "form.steps.maximumRiser",
        0,
      ],
      [
        span("low", "high", { type: "stairs", steps: { count: 0 } }),
        "form.steps.count",
        0,
      ],
    ];
    for (const [content, axis, value] of cases) {
      const errors = refuse(content);
      assert.equal(errors.length, 1, `${axis}: ${JSON.stringify(errors)}`);
      assert.equal(errors[0]!.path, `entries.span.content.${axis}`);
      assert.ok(
        Object.is(errors[0]!.value, value),
        `${String(errors[0]!.value)} is not ${String(value)}`,
      );
    }
  });

  it("refuses a passage whose form type is unknown", (): void => {
    const content = span("low", "high", { type: "lift" } as never);
    const errors = refuse(content);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.span.content.form.type", "lift"]],
    );
  });

  it("refuses invalid and repeated fit ends", (): void => {
    const content: IAutoMovieEnvironmentPassage = {
      ...span("low", "high", { type: "bridge", thickness: 0.2 }),
      fit: ["from", "from", "middle"] as never,
    };
    const errors = refuse(content);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [
        ["entries.span.content.fit.1", "from"],
        ["entries.span.content.fit.2", "middle"],
      ],
    );
    assert.match(errors[0]!.reason, /listed twice/);
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected),
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function span(
  from: string,
  to: string,
  form: IAutoMovieEnvironmentPassage["form"],
): IAutoMovieEnvironmentPassage {
  return {
    type: "passage",
    from,
    to,
    form,
    width: 1.2,
    finish: { color: "#a0a0a0", material: "wood" },
  };
}

/** A room of 4 by 3 m with a hole of 1.4 m in the middle of one long wall. */
function house(z: 0 | 3): IAutoMovieEnvironmentBuilding {
  return {
    type: "building",
    wallThickness: 0.2,
    slabThickness: 0.1,
    finish: { color: "#c0c0c0" },
    levels: [
      {
        id: "ground",
        height: 2.5,
        rooms: [
          {
            id: "room",
            outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 3 },
          },
        ],
        openings: [
          {
            id: "door",
            kind: "passage",
            wall: {
              from: "room",
              to: null,
              edge: { from: { x: 0, z }, to: { x: 4, z } },
            },
            fill: { type: "void", width: 1.4, height: 2 },
          },
        ],
      },
    ],
  };
}

/** Two houses that face each other, and two bare anchors 3 m apart. */
function entries(
  content: IAutoMovieEnvironmentPassage,
): IAutoMovieEnvironmentEntry[] {
  const mark = (height: number): IAutoMovieEnvironmentMass => ({
    type: "mass",
    outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
    height,
    finish: { color: "#808080" },
  });
  return [
    { id: "east", content: house(3) },
    { id: "west", content: house(0), place: { offset: { x: 0, y: 0, z: 8 } } },
    { id: "low", content: mark(1), place: { offset: { x: 10, y: 0, z: 0 } } },
    { id: "high", content: mark(2), place: { offset: { x: 10, y: 1, z: 3 } } },
    { id: "span", content },
  ];
}

function run(content: IAutoMovieEnvironmentPassage) {
  return compileEnvironment(
    { id: "yard", entries: entries(content) },
    createEnvironmentMemory(),
  );
}

function compile(
  content: IAutoMovieEnvironmentPassage,
): IAutoMovieCompiledEnvironment {
  const result = run(content);
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function refuse(
  content: IAutoMovieEnvironmentPassage,
): readonly IAutoMovieError[] {
  const result = run(content);
  assert.ok(!result.success);
  return result.errors;
}
