import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentMechanism,
  IAutoMovieError,
} from "@automovie/interface";
import { afterAll, describe, test } from "vitest";

afterAll(() => environmentCompiler.close());

import { AutoMovieArchetypeElevator } from "../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { requireDrawnFaults } from "../executable/cases/internal/requireDrawnFaults";

/** The stock car with its own landing doors and call plate, as `car` states them, in a lift place. */
function lift(
  { car = { mass: 750, wall: 0.05, leaf: 0.03 }, ...input }:
    & Partial<Omit<AutoMovieArchetypeEnvironment.ILiftProps, "car" | "runs" | "entrances" | "call">>
    & { readonly car?: Parameters<typeof AutoMovieArchetypeElevator.lift>[0] } = {},
): IAutoMovieEnvironmentCarrier {
  return AutoMovieArchetypeEnvironment.lift({
    ...AutoMovieArchetypeElevator.lift(car, 31),
    stops: { lobby: 0, roof: 8, deck: 4 },
    rest: { stop: "roof", doors: "open" },
    gap: 0.05,
    landingDepth: 1.5,
    build: { wall: 0.05, slab: 0.05, pit: 0.05, overhead: 0.05 },
    ...input,
  });
}

function compile(content: IAutoMovieEnvironmentCarrier): IAutoMovieCompiledEnvironment {
  const result = compileEnvironment({
    id: "yard",
    entries: [{ id: "lift", type: "place", content }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function faultsOf(content: IAutoMovieEnvironmentCarrier): readonly IAutoMovieError[] {
  const result = compileEnvironment({
    id: "yard",
    entries: [{ id: "lift", type: "place", content }],
  });
  return requireDrawnFaults(result);
}

function mechanism(environment: IAutoMovieCompiledEnvironment): IAutoMovieEnvironmentMechanism & {
  readonly stops: readonly IAutoMovieEnvironmentMechanism.IStop[];
} {
  const fixture: IAutoMovieEnvironmentMechanism = requireArchetypeFixture(environmentCompiler.environment.fixture({
    environment,
    path: ["lift"],
  }));
  const { stops } = fixture;
  assert.ok(stops);
  return { ...fixture, stops };
}
describe("a lift of the stock elevator", (): void => {
  test("binds the car, landing aperture and call height to the same catalogue draw", (): void => {
    const content = lift();
    const [car] = content.cars;
    const [stop, ...others] = content.stops ?? [];
    const fill = stop?.doors?.fill;
    const call = stop?.fittings?.[0];
    assert.ok(
      car !== undefined && !("part" in car.model) && car.model.type === "model" &&
      fill?.type === "model" && !("part" in fill.model) && fill.model.type === "model" &&
      call !== undefined && !("part" in call.model) && call.model.type === "model",
    );
    assert.deepEqual(fill.model.draw, car.model.draw);
    assert.deepEqual(call.model.draw, car.model.draw);
    // A model is declared once and named from then on.
    for (const { doors } of others)
      assert.ok(
        doors?.fill.type === "model" && !("part" in doors.fill.model) &&
        doors.fill.model.type === "reference" && doors.fill.model.id === fill.model.id,
      );
    const dimensions = requireArchetypeFixture(environmentCompiler.model.product(car.model, { type: "dimensions" }));
    const place = compile(content);
    for (const { id, frame } of mechanism(place).stops) {
      const button = environmentAnchor(place, "lift", "stops", id, "call");
      assert.ok(nclose(button.position.y - frame.position.y, dimensions.callHeight!, 1e-9));
    }
  });

  test("lets one leave a car with two doors at the end that each stop names", (): void => {
    const content = lift({
      stops: { lobby: 0, roof: { type: "height", height: 8, entrance: "rear" }, deck: 4 },
      gap: 0.09,
      car: { mass: 750, wall: 0.05, leaf: 0.03, width: 2.6, rear: true, leaves: [{ width: 0.5, to: "left" }, { width: 0.5, to: "left" }] },
    });
    assert.deepEqual(content.cars[0]!.joints, ["rearLeftDoor2", "rearLeftDoor"]);
    const place = compile(content);
    const [lobby, roof] = ["lobby", "roof"].map((id) => environmentAnchor(place, "lift", "stops", id));
    // The way out of the rear door turns back.
    assert.ok(roof!.position.z < lobby!.position.z);
    assert.ok(nclose(Math.abs(lobby!.rotation.x * roof!.rotation.x + lobby!.rotation.y * roof!.rotation.y + lobby!.rotation.z * roof!.rotation.z + lobby!.rotation.w * roof!.rotation.w), 0, 1e-9));
  });

  test("lets each landing leaf follow the car's leaf before it at its own stop", (): void => {
    const pairs = (content: IAutoMovieEnvironmentCarrier) => content.couplings?.map((coupling) => {
      assert.ok(coupling.type === "sum");
      const [leaf, by] = coupling.terms;
      return [leaf!.coordinate.thing.join("/"), leaf!.coordinate.joint, by!.coordinate, by!.times?.joint];
    });
    assert.deepEqual(pairs(lift({ stops: { lobby: 0 }, rest: { stop: "lobby", doors: "open" } })), [
      ["stops/lobby/doors", "rightDoor", { thing: ["stops", "lobby"], joint: "cab" }, "rightDoor"],
      ["stops/lobby/doors", "leftDoor", { thing: ["stops", "lobby"], joint: "cab" }, "leftDoor"],
    ]);
    // Of two leaves that go to one side, the one that is first in the car is last from behind.
    const rear = lift({ stops: { roof: { type: "height", height: 8, entrance: "rear" } }, rest: { stop: "roof", doors: "open" },
      car: { mass: 750, wall: 0.05, leaf: 0.03, width: 2.6, rear: true, leaves: [{ width: 0.5, to: "left" }, { width: 0.5, to: "left" }] } });
    assert.deepEqual(pairs(rear)?.map(([, joint, , by]) => [joint, by]), [["rightDoor2", "rearLeftDoor2"], ["rightDoor", "rearLeftDoor"]]);
  });

  test("scales each landing door coupling's unlocking zone by unlocking", (): void => {
    const zones = (content: IAutoMovieEnvironmentCarrier): readonly number[][] =>
      (content.couplings ?? []).map((coupling) => {
        assert.ok(coupling.type === "sum");
        const table = coupling.terms[1]?.table;
        assert.ok(table && "rows" in table);
        return table.rows.map(({ at }) => at);
      });
    assert.deepEqual(
      zones(lift({ stops: { lobby: 0 }, rest: { stop: "lobby", doors: "open" } })),
      [
        [-0.35, -0.175, 0.175, 0.35],
        [-0.35, -0.175, 0.175, 0.35],
      ],
    );
    const custom = lift({ stops: { lobby: 0 }, rest: { stop: "lobby", doors: "open" }, unlocking: 0.2 });
    assert.deepEqual(
      zones(custom),
      [
        [-0.2, -0.1, 0.1, 0.2],
        [-0.2, -0.1, 0.1, 0.2],
      ],
    );
    compile(custom);
  });

  test("opens one door set at each stop", (): void => {
    const place = compile(lift());
    const openings = mechanism(place).stops.map(({ doorId }) => doorId);
    assert.deepEqual(openings.sort(), [
      "stops/deck/opening",
      "stops/lobby/opening",
      "stops/roof/opening",
    ]);
  });

  test("stands the car and each landing with floor and sill surfaces at the rest stop", (): void => {
    const place = compile(lift());
    const display = requireArchetypeFixture(environmentCompiler.environment.display(place));
    for (const [part, expected] of [
      ["cab", ["inside", "sillEdge"]],
      ["stops/lobby/landing", ["floor", "sill"]],
      ["stops/deck/landing", ["floor", "sill"]],
      ["stops/roof/landing", ["floor", "sill"]],
    ] as const)
      assert.deepEqual(
        expected.map(
          (site) =>
            display
              .find(({ placement }) => placement === `yard/lift/${part}`)
              ?.model.affordances?.find(({ id }) => id === site)?.id,
        ),
        expected,
        part,
      );
    const deck = environmentAnchor(place, "lift", "stops", "deck");
    assert.ok(nclose(deck.position.y, 4, 1e-6), `${deck.position.y}`);
  });

  test("travels the whole rise, each middle landing at its fraction", (): void => {
    const place = compile(lift());
    const fixture = mechanism(place);
    const lobby = fixture.stops.find(({ id }) => id === "lobby")!;
    const roof = fixture.stops.find(({ id }) => id === "roof")!;
    const deck = fixture.stops.find(({ id }) => id === "deck")!;
    const rise = roof.frame.position.y - lobby.frame.position.y;
    assert.ok(nclose(rise, 8, 1e-6));
    assert.ok(nclose((deck.frame.position.y - lobby.frame.position.y) / rise, 0.5, 1e-6));
    const graph = requireArchetypeFixture(environmentCompiler.environment.routeGraph(place));
    const travel = graph.links.filter(({ fixtureId }) => fixtureId === fixture.id);
    assert.ok(travel.some(({ from }) => from === lobby.portalId));
    assert.ok(travel.some(({ to }) => to === roof.portalId));
  });

  test("holds only the rest stop's doors open", (): void => {
    const place = compile(lift());
    assert.deepEqual(
      mechanism(place).stops.map(({ doorId, open }) => [doorId, open]).sort(),
      [
        ["stops/deck/opening", false],
        ["stops/lobby/opening", false],
        ["stops/roof/opening", true],
      ],
    );
  });

  test("anchors each sill on the shaft axis and its approach a gap and a landing out along the turned +Z", (): void => {
    // A quarter turn about +Y carries local +Z to world +X.
    const environment = requireArchetypeFixture(
      compileEnvironment({
        id: "atrium",
        entries: [
          {
            id: "lift",
            place: {
              offset: { x: 10, y: 2, z: 5 },
              turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
            },
            type: "place", content: lift({ rest: { stop: "lobby", doors: "open" } }),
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
        const translation = name === stop
          ? environmentAnchor(environment, "lift", "stops", stop).position
          : environmentAnchor(environment, "lift", "stops", stop, "approach").position;
        assert.ok(
          nclose(translation.x, 10 + out, 1e-6) &&
            nclose(translation.y, 2 + height, 1e-6) &&
            nclose(translation.z, 5, 1e-6),
          `${name}: ${JSON.stringify(translation)}`,
        );
      }
  });

  test("tells how far a landing door opens before it meets a wall beside it", (): void => {
    const content = lift();
    const free = compile(content);
    assert.deepEqual(requireArchetypeFixture(environmentCompiler.environment.clearances(free)), []);
    const [car] = content.cars;
    assert.ok(car !== undefined && !("part" in car.model) && car.model.type === "model");
    const { door } = requireArchetypeFixture(environmentCompiler.model.product(car.model, { type: "dimensions" }));
    const { x, z } = environmentAnchor(free, "lift", "stops", "lobby").position;
    // The wall is lower than the next stop and stands 0.2 m beside the closed leaf.
    const walled = requireArchetypeFixture(compileEnvironment({
      id: "yard",
      entries: [
        { id: "lift", type: "place", content },
        { id: "wall", type: "place", content: {
          type: "mass",
          outline: { type: "rectangle", x: x + door! / 2 + 0.2, z: z - 1, width: 0.3, depth: 2 },
          height: 2,
          finish: { color: "#c1b7a5" },
        } },
      ],
    }));
    const [met, ...others] = requireArchetypeFixture(environmentCompiler.environment.clearances(walled));
    assert.equal(others.length, 0);
    assert.deepEqual([met?.placement, met?.joint, met?.node], ["yard/lift/stops/lobby/doors", "leftDoor", "yard/wall/facade"]);
    assert.ok(met?.basis === "exact" && nclose(met.blockedAt, 0.2, 1e-9), JSON.stringify(met));
  });

  test("reports a gap under the car leaf's depth", (): void => {
    const errors = faultsOf(lift({ gap: 0.02 }));
    assert.ok(errors.some(({ path }) => path.endsWith(".gap")), JSON.stringify(errors));
  });

  test("reports two stops closer than a doorway is high, naming the upper stop and the one below", (): void => {
    const errors = faultsOf(
      lift({
        stops: { lobby: 0, roof: 1 },
        rest: { stop: "lobby", doors: "closed" },
      }),
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["$.entries.lift.content.stops.roof.at"],
    );
    assert.match(errors[0]!.reason, /overlap those of "lobby"/);
  });

  test("reads a tagged height stop as the bare height", (): void => {
    const bare = compile(lift());
    const tagged = compile(
      lift({ stops: { lobby: 0, roof: 8, deck: { type: "height", height: 4 } } }),
    );
    assert.deepEqual(mechanism(tagged), mechanism(bare));
    for (const stop of ["lobby", "deck", "roof"])
      for (const suffix of [[], ["approach"], ["call"]]) {
        const before = environmentAnchor(bare, "lift", "stops", stop, ...suffix);
        const after = environmentAnchor(tagged, "lift", "stops", stop, ...suffix);
        assert.ok(vclose(after.position, before.position, 1e-9));
        assert.ok(qclose(after.rotation, before.rotation, 1e-9));
      }
  });

  test("stops at a named sill on its shaft axis and reports one off the axis by its distance", (): void => {
    const deck = environmentAnchor(compile(lift()), "lift", "stops", "deck");
    // A post 3 m to the side carries the sill frame of the deck stop.
    const place = (shift: number) =>
      compileEnvironment({
        id: "yard",
        entries: [
          {
            id: "post",
            place: { offset: { x: -3, y: 0, z: 0 } },
            type: "place", content: AutoMovieArchetypeEnvironment.model({
                model: {
                    type: "model",
                    id: "post",
                    name: "post",
                    draw: { family: "post", units: {} },
                    parts: [
                      {
                        id: "body",
                        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
                      },
                    ],
                    physics: null,
                },
                anchors: {
                  sill: {
                    position: {
                      x: deck.position.x + 3 + shift,
                      y: deck.position.y,
                      z: deck.position.z,
                    },
                    rotation: deck.rotation,
                  },
                },
              }),
          },
          {
            id: "lift",
            type: "place", content: lift({
              stops: { lobby: 0, roof: 8, deck: { anchor: ["post", "sill"] } },
            }),
          },
        ],
      });
    const aligned = place(0);
    assert.ok(aligned.success, JSON.stringify(aligned));
    assert.ok(
      nclose(environmentAnchor(aligned.value, "lift", "stops", "deck").position.y, 4, 1e-9),
      `${environmentAnchor(aligned.value, "lift", "stops", "deck").position.y}`,
    );
    const off = place(0.2);
    const faults = requireDrawnFaults(off);
    assert.deepEqual(
      faults.map(({ path }) => path),
      ["$.entries.lift.content.stops.deck.at"],
    );
    assert.match(faults[0]!.reason, /0\.2\d* m along the car's edge/);
  });

  test("takes the shaft's and the landings' own sizes, and none from the car", (): void => {
    const sizes = ({ casing, way, stops }: IAutoMovieEnvironmentCarrier) => [
      casing?.wall,
      ..."direction" in way ? [way.before, way.after] : [],
      stops?.[0]?.landing?.thickness,
    ];
    const own = lift({ build: { wall: 0.2, pit: 1.4, overhead: 3.6, slab: 0.25 } });
    assert.deepEqual(sizes(own), [0.2, 1.4, 3.6, 0.25]);
    compile(own);
    // A car with walls of 0.05 m gives neither the shaft nor a landing its thickness.
    const bare = lift({ build: { wall: 0.2, slab: 0.25 } });
    assert.deepEqual(sizes(bare), [0.2, 0, 0, 0.25]);
    compile(bare);
  });

  test("reports independent findings together", (): void => {
    const errors = faultsOf(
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

  test("draws an impossible car and names what is wrong", (): void => {
    const errors = faultsOf(lift({ car: { mass: 750, wall: 0.05, leaf: 0.03, door: -1 } }));
    assert.ok(
      errors.some(({ path, value }) => /door/.test(path) && value === -1),
      JSON.stringify(errors),
    );
  });
});
