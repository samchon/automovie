import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentLift,
  IAutoMovieError,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";

/**
 * The lift the public call declares: the stock car, with landing doors of the
 * SDK's own.
 */
function lift(
  input: Partial<AutoMovieArchetypeEnvironment.ILiftProps> = {},
): IAutoMovieEnvironmentLift {
  return requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.lift({
      stops: { lobby: 0, roof: 8, deck: 4 },
      rest: { stop: "roof", doors: "open" },
      gap: 0.05,
      landingDepth: 1.5,
      ...input,
    }),
  );
}

function compile(content: IAutoMovieEnvironmentLift): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries: [{ id: "lift", content }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function refuse(content: IAutoMovieEnvironmentLift): readonly IAutoMovieError[] {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries: [{ id: "lift", content }],
  });
  assert.ok(!result.success, "the lift refuses");
  return result.errors;
}

describe("a lift of the stock elevator", (): void => {
  test("opens one door set at each stop", (): void => {
    const place = compile(lift());
    const openings = place.builtEnvironments[0]!.openings.map(({ id }) => id);
    assert.deepEqual(openings.sort(), [
      "stops/deck/opening",
      "stops/lobby/opening",
      "stops/roof/opening",
    ]);
  });

  test("stands the car and each landing with floor and sill surfaces at the rest stop", (): void => {
    const { anchors, runtime } = compile(lift());
    for (const part of [
      "cab",
      "stops/lobby/landing",
      "stops/deck/landing",
      "stops/roof/landing",
    ])
      assert.deepEqual(
        ["floor", "sill"].map(
          (site) =>
            runtime.props
              .find(({ node }) => node === `yard/lift/${part}`)
              ?.model.affordances?.find(({ id }) => id === site)?.kind,
        ),
        ["surface", "surface"],
        part,
      );
    const deck = anchors["lift/deck"];
    assert.ok(deck !== undefined, Object.keys(anchors).join(", "));
    assert.ok(nclose(deck.translation.y, 4), `${deck.translation.y}`);
  });

  test("travels the whole rise, each middle landing at its fraction", (): void => {
    const place = compile(lift());
    const [connector] = place.builtEnvironments[0]!.connectors;
    assert.equal(connector!.from, "stops/lobby");
    assert.equal(connector!.to, "stops/roof");
    const [car] = connector!.operation!.carriages;
    assert.ok(nclose(car!.motion.max, 8), `${car!.motion.max}`);
    assert.deepEqual(connector!.landings, [{ space: "stops/deck", at: 0.5 }]);
  });

  test("holds only the rest stop's doors open", (): void => {
    const place = compile(lift());
    assert.deepEqual(
      place.builtEnvironments[0]!.openings.map(({ id, operation }) => [
        id,
        operation!.state,
      ]),
      [
        ["stops/lobby/opening", "closed"],
        ["stops/deck/opening", "closed"],
        ["stops/roof/opening", "open"],
      ],
    );
  });

  test("anchors each sill on the shaft axis and its approach a gap and a landing out along the turned +Z", (): void => {
    // A quarter turn about +Y carries local +Z to world +X.
    const environment = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.create({
        id: "atrium",
        entries: [
          {
            id: "lift",
            place: {
              offset: { x: 10, y: 2, z: 5 },
              turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
            },
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironment.lift({
                stops: { lobby: 0, roof: 8, deck: 4 },
                rest: { stop: "lobby", doors: "open" },
                gap: 0.05,
                landingDepth: 1.5,
              }),
            ),
          },
        ],
      }),
    );
    for (const [stop, height] of [
      ["lobby", 0],
      ["deck", 4],
      ["roof", 8],
    ] as const)
      for (const [name, out] of [
        [stop, 0],
        [`${stop}/approach`, 1.55],
      ] as const) {
        const { translation } = environment.anchors[`lift/${name}`]!;
        assert.ok(
          nclose(translation.x, 10 + out) &&
            nclose(translation.y, 2 + height) &&
            nclose(translation.z, 5),
          `${name}: ${JSON.stringify(translation)}`,
        );
      }
  });

  test("refuses a gap under the car leaf's depth", (): void => {
    const errors = refuse(lift({ gap: 0.02 }));
    assert.ok(errors.some(({ path }) => path.endsWith(".gap")), JSON.stringify(errors));
  });

  test("refuses two stops closer than a doorway is high, naming the upper stop and the one below", (): void => {
    const errors = refuse(
      lift({
        stops: { lobby: 0, roof: 1 },
        rest: { stop: "lobby", doors: "closed" },
      }),
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.lift.content.stops.roof.at"],
    );
    assert.match(errors[0]!.reason, /above "lobby"/);
  });

  test("reads a tagged height stop as the bare height", (): void => {
    const bare = compile(lift());
    const tagged = compile(
      lift({ stops: { lobby: 0, roof: 8, deck: { type: "height", height: 4 } } }),
    );
    assert.deepEqual(Object.keys(tagged.anchors).sort(), Object.keys(bare.anchors).sort());
    for (const [name, frame] of Object.entries(bare.anchors))
      assert.ok(
        vclose(tagged.anchors[name]!.translation, frame.translation, 1e-9) &&
          qclose(tagged.anchors[name]!.rotation, frame.rotation, 1e-9),
        name,
      );
  });

  test("stops at a named sill on its shaft axis and refuses one off the axis by its distance", (): void => {
    const deck = compile(lift()).anchors["lift/deck"]!;
    // A post 3 m to the side carries the sill frame of the deck stop.
    const place = (shift: number) =>
      AutoMovieArchetypeEnvironment.create({
        id: "yard",
        entries: [
          {
            id: "post",
            place: { offset: { x: -3, y: 0, z: 0 } },
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironment.model({
                model: {
                  type: "declared",
                  declaration: {
                    id: "post",
                    name: "post",
                    dimensions: {
                      family: "post",
                      values: {},
                      choices: {},
                      bands: {},
                      figures: {},
                      units: {},
                    },
                    parts: [
                      {
                        id: "body",
                        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
                      },
                    ],
                    physics: null,
                  },
                },
                anchors: {
                  sill: {
                    translation: {
                      x: deck.translation.x + 3 + shift,
                      y: deck.translation.y,
                      z: deck.translation.z,
                    },
                    rotation: deck.rotation,
                    scale: { x: 1, y: 1, z: 1 },
                  },
                },
              }),
            ),
          },
          {
            id: "lift",
            content: lift({
              stops: { lobby: 0, roof: 8, deck: { anchor: "post/sill" } },
            }),
          },
        ],
      });
    const aligned = place(0);
    assert.ok(aligned.success, JSON.stringify(aligned));
    assert.ok(
      nclose(aligned.value.anchors["lift/deck"]!.translation.y, 4, 1e-9),
      `${aligned.value.anchors["lift/deck"]!.translation.y}`,
    );
    const off = place(0.2);
    assert.ok(!off.success, "a sill off the shaft axis was admitted");
    assert.deepEqual(
      off.errors.map(({ path }) => path),
      ["entries.lift.content.stops.deck.at.anchor"],
    );
    assert.match(off.errors[0]!.reason, /0\.2\d* m along \+X/);
  });

  test("reports independent findings together", (): void => {
    const errors = refuse(
      lift({
        gap: 0.02,
        stops: { lobby: 0, roof: 1 },
        rest: { stop: "lobby", doors: "closed" },
      }),
    );
    const paths = errors.map(({ path }) => path);
    assert.ok(paths.some((path) => path.endsWith(".gap")), paths.join(", "));
    assert.ok(paths.length >= 2, paths.join(", "));
  });

  test("refuses an impossible car and builds nothing", (): void => {
    const result = AutoMovieArchetypeEnvironment.lift({
      stops: { lobby: 0, roof: 8, deck: 4 },
      rest: { stop: "roof", doors: "open" },
      gap: 0.05,
      landingDepth: 1.5,
      car: { door: -1 },
    });
    assert.ok(!result.success);
    assert.ok(
      result.errors.some(({ path, value }) => /door/.test(path) && value === -1),
      JSON.stringify(result.errors),
    );
  });
});
