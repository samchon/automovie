import { AutoMovieGeometryRandom } from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieEnvironmentFeature, AutoMovieEnvironmentLayout, AutoMovieEnvironmentLift } from "@automovie/environments";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { compileEnvironment } from "./compileEnvironment";
import assert from "node:assert/strict";
import {
  nclose,
  qclose,
  vclose,
} from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentMechanism,
  IAutoMovieError,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { AutoMovieArchetypeElevator, AutoMovieArchetypePart } from "@automovie/archetypes";
import { requireFixture } from "./requireFixture";
import { requireDrawnFaults } from "./requireDrawnFaults";

const LEFT_OPENING_CAR = {
  mass: 750, wall: 0.05, leaf: 0.03, width: 2.6, rear: true,
  leaves: [{ width: 0.5, to: "left" }, { width: 0.5, to: "left" }],
} as const;

/** The stock car with its own landing doors and call plate, as `car` states them, in a lift place. */
function lift(
  { car = { mass: 750, wall: 0.05, leaf: 0.03 }, ...input }:
    & Partial<Omit<AutoMovieEnvironmentLayout.ILiftProps, "car" | "runs" | "entrances" | "call">>
    & { readonly car?: Parameters<typeof AutoMovieArchetypeElevator.lift>[0] } = {},
): IAutoMovieEnvironmentCarrier {
  return AutoMovieEnvironmentLayout.lift({
    ...AutoMovieArchetypeElevator.lift(car, 31),
    stops: { lobby: 0, roof: 8, deck: 4 },
    rest: { stop: "roof", doors: "open" },
    gap: 0.05,
    landingDepth: 1.5,
    unlocking: 0.35,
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
  const evidence = JSON.stringify({
    success: result.success, drawn: result.value !== null,
    errors: result.success ? [] : result.errors, warnings: result.warnings ?? [],
  });
  const findings = requireDrawnFaults(result, evidence);
  assert.equal(result.success, false, evidence);
  assert.deepEqual((result.warnings ?? []).filter(({ path }) => !/\.(?:roughness|color)$/.test(path)), [], evidence);
  assert.ok(result.errors.every(({ severity }) => severity === "error"), evidence);
  return findings;
}

function mechanism(environment: IAutoMovieCompiledEnvironment): IAutoMovieEnvironmentMechanism & {
  readonly stops: readonly IAutoMovieEnvironmentMechanism.IStop[];
} {
  const fixture: IAutoMovieEnvironmentMechanism = requireFixture(environmentCompiler.environment.fixture({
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
      car !== undefined && "part" in car.model &&
      fill?.type === "model" && "part" in fill.model &&
      call !== undefined && "part" in call.model,
    );
    // Every later stop declares the same doors and the same call plate. The compiler joins equal definitions.
    assert.deepEqual(others.map(({ id }) => id), ["roof", "deck"]);
    for (const { id, doors, fittings } of others) {
      assert.deepEqual(doors?.fill, fill, id);
      assert.deepEqual(fittings, stop?.fittings, id);
    }
    const readDimensions = (carrier: IAutoMovieEnvironmentCarrier) => {
      const [cab] = carrier.cars;
      const [firstStop] = carrier.stops ?? [];
      const doors = firstStop?.doors?.fill;
      const plate = firstStop?.fittings?.[0];
      assert.ok(
        cab !== undefined && "part" in cab.model &&
        doors?.type === "model" && "part" in doors.model &&
        plate !== undefined && "part" in plate.model,
      );
      const catalogue = (use: IAutoMoviePartUse) => {
        assert.ok(use.part.type === "assembly");
        const draw = use.draw ?? use.part.draw;
        assert.ok(draw);
        assert.equal(use.seed ?? draw.seed, 31);
        return draw;
      };
      const carDraw = catalogue(cab.model);
      assert.deepEqual(catalogue(doors.model), carDraw);
      assert.deepEqual(catalogue(plate.model), carDraw);
      const dimensions = (model: IAutoMoviePartModel) =>
        requireFixture(environmentCompiler.model.product(model, { type: "dimensions" }));
      return {
        car: dimensions(AutoMovieArchetypePart.model("car", cab.model)),
        doors: dimensions(AutoMovieArchetypePart.model("doors", doors.model)),
        call: dimensions(AutoMovieArchetypePart.model("call", plate.model)),
      };
    };
    const stock = readDimensions(content);
    const key = AutoMovieGeometryRandom.deriveSeed("31", "elevator", "dimension", "door");
    const expected = 1.049 + (1.065 - 1.049) * AutoMovieGeometryRandom.createRandom(key).float(0);
    assert.ok(nclose(expected, 1.0509248302010175, 1e-9));
    for (const draw of [stock.car, stock.doors, stock.call]) {
      assert.ok(nclose(draw.door!, expected, 1e-9), JSON.stringify(draw));
      assert.ok(nclose(draw.callHeight!, 1.067, 1e-9), JSON.stringify(draw));
    }
    const reference = lift({ car: { mass: 750, wall: 0.05, leaf: 0.03, door: 1 } });
    const metre = readDimensions(reference);
    for (const draw of [metre.car, metre.doors, metre.call])
      assert.ok(nclose(draw.door!, 1, 1e-9), JSON.stringify(draw));
    assert.ok(nclose(stock.car.doorHeight!, 2.1, 1e-9), JSON.stringify(stock.car));
    assert.ok(nclose(stock.car.callHeight!, 1.067, 1e-9), JSON.stringify(stock.car));
    assert.ok(nclose(stock.doors.door!, stock.car.door!, 1e-9), JSON.stringify(stock.doors));
    assert.ok(nclose(stock.doors.doorHeight!, stock.car.doorHeight!, 1e-9), JSON.stringify(stock.doors));
    const larger = lift({ car: { mass: 750, wall: 0.05, leaf: 0.03, width: 2.6, door: 1.06, callHeight: 1.1, rear: true } });
    const wide = readDimensions(larger);
    assert.ok(nclose(wide.car.door!, 1.06, 1e-9), JSON.stringify(wide.car));
    assert.ok(nclose(wide.car.callHeight!, 1.1, 1e-9), JSON.stringify(wide.car));
    assert.ok(nclose(wide.doors.door!, 1.06, 1e-9), JSON.stringify(wide.doors));
    assert.ok(wide.car.door! > metre.car.door! && wide.doors.door! > metre.doors.door!);
    assert.ok(nclose(wide.call.door!, 1.06, 1e-9));
    assert.ok(nclose(wide.call.callHeight!, 1.1, 1e-9));
    assert.deepEqual(readDimensions(reference), metre);
    assert.deepEqual(readDimensions(lift()), stock);
    const place = compile(content);
    for (const { id, frame } of mechanism(place).stops) {
      const button = environmentAnchor(place, "lift", "stops", id, "call");
      assert.ok(nclose(button.position.y - frame.position.y, stock.car.callHeight!, 1e-9));
    }
    const widePlace = compile(larger);
    for (const { id, frame } of mechanism(widePlace).stops) {
      const button = environmentAnchor(widePlace, "lift", "stops", id, "call");
      assert.ok(nclose(button.position.y - frame.position.y, 1.1, 1e-9));
    }
  });

  test("distinguishes a lift entrance from a deck site", () => {
    const read = (compiler: AutoMovieCompiler, lift: IAutoMovieEnvironmentCarrier) => {
      const answer = compiler.environment.compile({
        type: "environment", id: "yard", entries: [{ type: "place", id: "lift", content: lift }],
      });
      const environment = answer.value;
      assert.ok(environment, JSON.stringify(answer.success ? [] : answer.errors));
      const paths = environment.placements.map(({ path }) => path.join("/"));
      for (const id of ["cab", "stops/lobby/landing", "stops/lobby/doors", "stops/lobby/call"])
        assert.ok(paths.includes("lift/" + id), JSON.stringify(paths));
      const call = requireFixture(compiler.environment.anchor({
        environment, path: ["lift", "stops", "lobby", "call"],
      }));
      const fixture = requireFixture(compiler.environment.fixture({ environment, path: ["lift"] }));
      assert.ok(fixture.stops && fixture.stops.some(({ id, occupied, open }) => id === "lobby" && occupied && open));
      return {
        findings: answer.success ? [] : answer.errors.map(({ segments, feasible, reason }) => ({ segments, feasible, reason })),
        car: environment.placements.map(({ path, frame, bounds }) => ({ path, frame, bounds })),
        stops: fixture.stops, call: call.frame, couplings: lift.couplings,
      };
    };
    const compiler = new AutoMovieCompiler();
    try {
      let original: ReturnType<typeof read> | undefined;
      for (const [width, door, callHeight] of [[2.4, 1.05, 1], [2.6, 1.06, 1.1], [2.4, 1.05, 1]] as const) {
        let ordered: ReturnType<typeof read> | undefined;
        const { entrances: { front, rear }, car, call } = AutoMovieArchetypeElevator.lift({
          width, door, callHeight, mass: 750, wall: 0.05, leaf: 0.03, rear: true,
        }, 31);
        assert.ok(rear);
        const lobby = { type: "height", entrance: "front", height: 0 } as const;
        const roof = { type: "height", entrance: rear.site, height: 8 } as const;
        for (const state of ["both", "absent", "missingSite", "reordered", "both"] as const) {
          const back = state === "missingSite" ? { ...rear, site: "missing" } : rear;
          const props = {
            car, call, runs: front.site,
            entrances: state === "absent" ? { front } : state === "reordered"
              ? { [rear.site]: back, front } : { front, [rear.site]: back },
            stops: { lobby, roof }, rest: { stop: "lobby", doors: "open" },
            gap: 0.05, landingDepth: 1.5, unlocking: 0.35,
            build: { wall: 0.05, slab: 0.05, shaft: { color: "#eeeeee" }, landing: { color: "#aaaaaa" } },
          } as const;
          const layout = AutoMovieEnvironmentLayout.lift(props);
          const direct = AutoMovieEnvironmentLift.lift(props);
          assert.deepEqual(direct, layout);
          const fresh = new AutoMovieCompiler();
          try {
            const result = read(compiler, layout);
            assert.deepEqual(read(fresh, direct), result);
            const at = result.stops.find(({ id }) => id === "lobby")!;
            assert.ok(nclose(result.call.position.y - at.frame.position.y, callHeight, 1e-9));
            if (state === "both" || state === "reordered") {
              ordered ??= result;
              assert.deepEqual(result, ordered);
              original ??= result;
              if (width === 2.4) assert.deepEqual(result, original);
              else {
                const extent = (lift: typeof result, path: string) => {
                  const box = lift.car.find((p) => p.path.join("/") === path)!.bounds!;
                  return box.max.x - box.min.x;
                };
                for (const path of ["lift/cab", "lift/stops/lobby/doors"])
                  assert.ok(extent(result, path) > extent(original, path), path);
              }
            }
            if (state === "absent") {
              assert.deepEqual(result.findings.map(({ segments }) => segments.slice(-3)), [["stops", "roof", "entrance"]]);
              assert.deepEqual(result.findings[0]!.feasible, { kind: "alternatives", values: ["front"] });
              assert.ok(result.findings[0]!.reason.includes(rear.site));
            } else if (state === "missingSite") {
              assert.ok(result.findings.some(({ segments }) => segments.at(-1) === "site" && segments.includes(rear.site)),
                JSON.stringify(result.findings));
            } else assert.deepEqual(result.findings, []);
            const good = state === "both" || state === "reordered";
            assert.deepEqual(result.stops.map(({ id }) => id), good ? ["lobby", "roof"] : ["lobby"]);
            assert.equal(result.car.some(({ path }) => path.join("/") === "lift/stops/roof/doors"), good);
            assert.equal(result.couplings?.length, state === "absent" ? front.joints.length : front.joints.length + rear.joints.length);
          } finally {
            fresh.close();
          }
        }
      }
    } finally {
      compiler.close();
    }
  });

  test("distinguishes a lift entrance from a deck site when opening the coupled leaves", () => {
    const read = (compiler: AutoMovieCompiler, stop: string, doors: "closed" | "open") => {
      const supplied = AutoMovieArchetypeElevator.lift({
        width: 2.4, door: 1.05, mass: 750, wall: 0.05, leaf: 0.03, rear: true,
      }, 31);
      const props = {
        ...supplied, rest: { stop, doors }, gap: 0.05, landingDepth: 1.5, unlocking: 0.35,
        stops: { lobby: 0, roof: { type: "height", height: 8, entrance: "rear" } },
        build: { wall: 0.05, slab: 0.05, shaft: { color: "#eeeeee" }, landing: { color: "#aaaaaa" } },
      } as const;
      const measure = (content: IAutoMovieEnvironmentCarrier) => {
        const environment = requireFixture(compiler.environment.compile({
          type: "environment", id: "yard", entries: [{ type: "place", id: "lift", content }],
        }));
        // The landing declares no physics. Compare the posed leaves in each doorway's local drawing.
        const drawings = requireFixture(compiler.environment.display(environment));
        const pair = (path: string, names: readonly string[]) => {
          const matches = drawings.filter(({ placement }) => placement === "yard/lift/" + path);
          assert.equal(matches.length, 1, path);
          const [drawing] = matches;
          assert.ok(drawing, path);
          return names.map((name) => {
            const member = name + "-leaf";
            const leaves = drawing.model.parts.filter(({ id }) => id === member + ":" + member);
            assert.equal(leaves.length, 1, path + "/" + member);
            const [leaf] = leaves;
            assert.ok(leaf?.transform, JSON.stringify({ path, name, ids: drawing.model.parts.map(({ id }) => id) }));
            return leaf.transform.translation.x;
          });
        };
        const front = ["rightDoor", "leftDoor"];
        return ["lobby", "roof"].map((level) => {
          const landing = pair("stops/" + level + "/doors", front);
          const car = pair("cab", level === "lobby" ? front : ["rearRightDoor", "rearLeftDoor"]);
          const distance = level === stop && doors === "open" ? 1.05 * 0.75 : 1.05 * 0.25;
          for (const centres of [landing, car])
            assert.ok(nclose(centres[0]!, -distance, 1e-9) && nclose(centres[1]!, distance, 1e-9),
              JSON.stringify({ stop, doors, level, landing, car, distance }));
          return { landing, car };
        });
      };
      const result = measure(AutoMovieEnvironmentLayout.lift(props));
      assert.deepEqual(measure(AutoMovieEnvironmentLift.lift(props)), result);
      return result;
    };
    const compiler = new AutoMovieCompiler();
    try {
      const supplied = AutoMovieArchetypeElevator.lift({
        width: 2.6, door: 1.05, mass: 750, wall: 0.05, leaf: 0.03,
        leaves: [{ width: 0.4, to: "right" }, { width: 0.6, to: "left" }],
      }, 31);
      const landing = supplied.entrances.front.doors.model;
      assert.ok("part" in landing);
      for (const model of [
        AutoMovieArchetypePart.model("cab", AutoMovieArchetypePart.use(supplied.car)),
        AutoMovieArchetypePart.model("landing", landing),
      ]) {
        const reader = requireFixture(compiler.model.prepare(model, { tables: ["pose"], sites: [] }));
        try {
          for (const share of [0, 0.5, 1, 0]) {
            const state = { rightDoor: [0.4 * 1.05 * share], leftDoor: [0.6 * 1.05 * share] };
            const pose = requireFixture(reader.read({ type: "pose", state }));
            for (const [name, x] of [["rightDoor", -0.3 - 0.4 * share], ["leftDoor", 0.2 + 0.6 * share]] as const) {
              const leaves = pose.parts.filter(({ id }) => id === `${name}-leaf:${name}-leaf`);
              assert.equal(leaves.length, 1, name);
              const transform = leaves[0]!.transform;
              assert.ok(transform && nclose(transform.translation.x, x * 1.05, 1e-9), JSON.stringify({ name, share, transform }));
            }
          }
        } finally {
          reader.close();
        }
      }
      for (const stop of ["lobby", "roof", "lobby"]) {
        const closed = read(compiler, stop, "closed");
        const open = read(compiler, stop, "open");
        assert.notDeepEqual(open, closed);
        assert.deepEqual(read(compiler, stop, "closed"), closed);
      }
    } finally {
      compiler.close();
    }
  });

  test("lets one leave a car with two doors at the end that each stop names", (): void => {
    const content = lift({
      stops: { lobby: 0, roof: { type: "height", height: 8, entrance: "rear" }, deck: 4 },
      gap: 0.09,
      car: LEFT_OPENING_CAR,
    });
    const car = content.cars[0]!;
    assert.equal(car.rest, "roof");
    const landing = content.stops?.find(({ id }) => id === car.rest);
    assert.ok(landing?.type === "entrance" && landing.entrance === "rear");
    assert.equal("site" in landing, false);
    assert.deepEqual(car.entrances?.[landing.entrance]?.joints, ["rearLeftDoor2", "rearLeftDoor"]);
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
      car: LEFT_OPENING_CAR });
    assert.deepEqual(pairs(rear)?.map(([, joint, , by]) => [joint, by]), [["rightDoor2", "rearLeftDoor2"], ["rightDoor", "rearLeftDoor"]]);
  });

  test("scales each landing door coupling's unlocking zone by unlocking", (): void => {
    const zones = (content: IAutoMovieEnvironmentCarrier): readonly number[][] => {
      const environment = compile(content);
      const track = requireFixture(environmentCompiler.environment.track({ environment, path: ["lift"] }));
      return (track.couplings ?? []).map((coupling) => {
        assert.ok(coupling.type === "sum");
        const table = coupling.terms[1]?.table;
        assert.ok(table);
        assert.deepEqual(table.rows.map(({ value }) => value), [0, 1, 1, 0]);
        return table.rows.map(({ at }) => at);
      });
    };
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
    const display = requireFixture(environmentCompiler.environment.display(place));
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
    const graph = requireFixture(environmentCompiler.environment.routeGraph(place));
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
    const environment = requireFixture(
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
    assert.deepEqual(requireFixture(environmentCompiler.environment.clearances(free)), []);
    const [car] = content.cars;
    assert.ok(car !== undefined && "part" in car.model);
    const { door } = requireFixture(environmentCompiler.model.product(
      AutoMovieArchetypePart.model("car", car.model),
      { type: "dimensions" },
    ));
    const { x, z } = environmentAnchor(free, "lift", "stops", "lobby").position;
    // The wall is lower than the next stop and stands 0.2 m beside the closed leaf.
    const walled = requireFixture(compileEnvironment({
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
    const [met, ...others] = requireFixture(environmentCompiler.environment.clearances(walled));
    assert.equal(others.length, 0);
    assert.deepEqual([met?.placement, met?.joint, met?.node], ["yard/lift/stops/lobby/doors", "leftDoor", "yard/wall/facade"]);
    assert.ok(met?.basis === "exact" && nclose(met.blockedAt, 0.2, 1e-9), JSON.stringify(met));
  });

  test("reports a gap under the car leaf's depth", (): void => {
    for (const gap of [0.03, 0.05]) compile(lift({ gap }));
    const errors = faultsOf(lift({ gap: 0.02 }));
    assert.deepEqual(errors.map(({ path }) => path), [
      "$.entries.lift.content.stops.lobby.gap",
      "$.entries.lift.content.stops.roof.gap",
      "$.entries.lift.content.stops.deck.gap",
    ], JSON.stringify(errors));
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
            type: "place", content: AutoMovieEnvironmentFeature.model({
                model: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
                  element: {
                    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
                    weight: { type: "density", kgPerM3: 500 },
                  },
                  ports: {},
                })),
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
    assert.deepEqual(paths, [
      "$.entries.lift.content.stops.lobby.gap",
      "$.entries.lift.content.stops.roof.gap",
      "$.entries.lift.content.stops.roof.at",
    ], JSON.stringify(errors));
  });

  test("draws an impossible car and names what is wrong", (): void => {
    const errors = faultsOf(lift({ car: { mass: 750, wall: 0.05, leaf: 0.03, door: -1 } }));
    assert.ok(
      errors.some(({ path, value }) => /door/.test(path) && value === -1),
      JSON.stringify(errors),
    );
  });
});
