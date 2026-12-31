import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readModelAndPart } from "../../../internal/test/archetypes/readModelAndPart";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeScenicShip } from "./AutoMovieArchetypeScenicShip";

/** The sites of every ship that is steered by a wheel. */
const STEERED: readonly string[] = ["aftTop", "boarding", "helm", "helmRim", "top"];

/** A longship: its own form of oars, a sail and a steering oar. */
const LONGSHIP = {
  kind: "own",
  form: { lines: "fine", built: "wood", helm: "oar", oars: true, sails: true },
  length: 20,
  beam: 4.4,
  draft: 0.8,
  freeboard: 0.65,
  masts: [{ at: 0, height: 8, yards: 1 }],
} as const;

function near(actual: number, expected: number, what: string, tolerance = 1e-6): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} instead of ${expected}`);
}

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** How far a place that `reach` lies astern of an upright hinge goes, trailing edge to port. */
function trailed(reach: number, turn: number): readonly [number, number, number] {
  return [reach * Math.sin(radians(turn)), 0, reach * (1 - Math.cos(radians(turn)))];
}

/** The mass of sea water under the lines of a hull whose stations have these mean widths. */
function displaced(length: number, draft: number, widths: readonly number[]): number {
  const [stern, quarter, middle, stem] = widths as readonly [number, number, number, number];
  const end: number = length / 6;
  const body: number = length / 3;
  const area: number =
    0.5 * end * (stern + quarter) +
    body * (quarter + middle) +
    0.5 * end * (quarter + stem);
  return 1025 * draft * area;
}

test("floats a square-rigged ship at the draft that its mass displaces", (): void =>
  readPart(AutoMovieArchetypeScenicShip.part(), (ship) => {
    const sails: readonly string[] = [0, 1, 2].flatMap((mast) =>
      [0, 1].flatMap((yard) =>
        ["head", "clewPort", "clewStarboard"].map((site) => `${site}-${mast}-${yard}`),
      ),
    );
    assert.deepEqual(ship.sites(), [...STEERED, ...sails].sort());
    // Down to the keel, up to the head of the middle mast, aft to the rudder and fore to the stem.
    ship.spans([-4.5, -2.4, -22.08 - 1.54], [4.5, 2.5 + 1.65 * 9, 22.035]);
    const mass: number = displaced(44, 2.4, [
      (0.035 * 9 + 0.2 * 9) / 2,
      (0.035 * 9 + 0.6 * 9) / 2,
      (0.35 * 9 + 0.87 * 9) / 2,
      0.035 * 9,
    ]);
    near(ship.weigh().mass, mass, "mass", 1e-3);
    ship.stands("top", [3.93, 2.5, 0], [0, 1, 0]);
    ship.stands("boarding", [3.93, 2.5, 0], [0, 1, 0]);
    assertTriple(ship.port("boarding").along, [0, 0, 1], "the gate runs along the ship");
    ship.stands("aftTop", [0, 2.5, -0.24 * 44], [0, 1, 0]);
    ship.stands("helm", [0, 2.5, -0.322 * 44], [0, 1, 0]);
  }));

test("turns a ship's rudder to port with its wheel", (): void =>
  readPart(AutoMovieArchetypeScenicShip.part(), (ship) => {
    ship.stands("helmRim", [0, 3.45, -0.322 * 44 + 0.44], [0, 0, -1]);
    ship.stands("rudderEdge", [0, -1.2, -22.08 - 1.54]);
    for (const [wheel, rudder] of [[-540, -35], [0, 0], [270, 17.5], [540, 35]] as const) {
      near(ship.follows("rudder", "helmWheel", wheel), rudder, `rudder at ${wheel}`);
      ship.shifts("rudderEdge", { helmWheel: wheel }, trailed(1.54, rudder));
    }
    // Counterclockwise for the helmsman, whose left is port.
    assertTriple(ship.port("helmRim", { helmWheel: 90 }).along, [0, -1, 0], "the rim turns");
    ship.refuses({ helmWheel: 541 }, { helmWheel: -541 });
  }));

test("hangs each sail from its yard down to the next edge", (): void => {
  readPart(AutoMovieArchetypeScenicShip.part(), (ship) => {
    // The aft mast of 1.25 beams with two yards up to 0.93 of its height.
    const step: number = (0.93 * 1.25 * 9 - 2.6) / 2;
    const z: number = -0.17 * 44 + 0.12 + 0.055 - 0.001;
    const half: number = (0.95 * 0.95 * 9) / 2;
    ship.stands("head-0-0", [0, 5.1 + step - 0.055 - 0.05, z], [0, 0, -1]);
    ship.stands("clewPort-0-0", [half - 0.05, 5.15, z], [0, 0, -1]);
    ship.stands("clewStarboard-0-0", [0.05 - half, 5.15, z], [0, 0, -1]);
    // The upper sail is shorter by the taper and hangs 0.1 m over the lower yard.
    ship.stands("clewPort-0-1", [0.73 * half - 0.05, 5.1 + step + 0.055 + 0.1 + 0.05, z]);
  });
  readPart(
    AutoMovieArchetypeScenicShip.part({ kind: "squareSail", masts: [{ at: 2, height: 10, yards: 1 }] }),
    (ship) => {
      assert.equal(ship.sites().length, STEERED.length + 3);
      ship.stands("clewPort-0-0", [(0.95 * 0.95 * 9) / 2 - 0.05, 5.15, 2.174]);
    },
  );
});

test("houses the helm of a powered vessel", (): void =>
  readPart(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse" }), (ship) => {
    assert.deepEqual(ship.sites(), STEERED);
    // Its roof stands highest.
    ship.spans([-2.7, -1.1, -9.58 - 0.665], [2.7, 1 + 2.15 + 0.14, 9.535]);
    ship.stands("helm", [0, 1, 0.16 * 19], [0, 1, 0]);
    ship.stands("helmRim", [0, 1.95, 0.16 * 19 + 0.44], [0, 0, -1]);
    ship.shifts("rudderEdge", { helmWheel: 540 }, trailed(0.665, 35));
  }));

test("rows a ship from benches on both sides of its passage", (): void =>
  readPart(AutoMovieArchetypeScenicShip.part({ kind: "oared" }), (ship) => {
    assert.equal(ship.sites().length, 5 + 2 * 4 * 3);
    ship.stands("top", [0, 0.65, 0], [0, 1, 0]);
    // The upper corner of a blade that lies 2.7 m out touches the water 1.1 m under the lock.
    const down: number = Math.asin(1.1 / Math.hypot(2.7, 0.075)) + Math.atan(0.075 / 2.7);
    const lift: number =
      ((down - Math.asin(0.95 / Math.hypot(3.3, 0.075)) + Math.atan(0.075 / 3.3)) * 180) / Math.PI;
    for (const [side, sign] of [["port", 1], ["starboard", -1]] as const)
      for (const [bench, middle] of [-4.2, -2.2, 2.2, 4.2].entries()) {
        const edge: number = middle - 0.17;
        ship.stands(`rower-${side}-${bench}`, [sign * 1.215, 1.08, edge], [0, 1, 0]);
        ship.stands(`oarTip-${side}-${bench}`, [
          sign * (2.165 + 3.3 * Math.cos(down)),
          1.1 - 3.3 * Math.sin(down),
          edge - 0.3,
        ]);
      }
    assertTriple(ship.port("rower-port-0").along, [-1, 0, 0], "a rower faces the stern");
    const { at, out } = ship.port("oarTip-port-2", { "oarDip-port-2": lift - 1e-9 });
    near(at[1] - 0.075 * Math.abs(out[0]), 0.15, "lower corner of the lifted blade");
    ship.shifts("oarTip-port-1", { "oarSweep-port-2": 50, "oarDip-port-2": 5 }, [0, 0, 0]);
    ship.refuses({ "oarSweep-port-2": 51 }, { "oarSweep-starboard-0": -51 }, { "oarDip-port-0": -1 });
  }));

test("steers a rowed ship by its tiller to both sides", (): void =>
  readPart(AutoMovieArchetypeScenicShip.part({ kind: "oared" }), (ship) => {
    const helm: number = -0.322 * 20;
    ship.stands("helm", [-1.1, 0.65, helm], [0, 1, 0]);
    ship.stands("tiller", [-1.1, 1.61, helm + 0.5], [0, 1, 0]);
    ship.stands("rudderEdge", [-2.25, -0.46, helm + 0.5 - 0.7]);
    for (const turn of [-20, 20]) {
      ship.shifts("rudderEdge", { rudder: turn }, trailed(0.7, turn));
      ship.shifts("tiller", { rudder: turn }, [
        1.15 * (Math.cos(radians(turn)) - 1),
        0,
        1.15 * Math.sin(radians(turn)),
      ]);
    }
    ship.refuses({ rudder: 21 }, { rudder: -21 });
    ship.omits("helmWheel");
  }));

test("a row or sail tier must be whole on both the ship and its part", () => {
  const seats = { ...LONGSHIP, benches: 2.5 };
  assertArchetypeFault(AutoMovieArchetypeScenicShip.create(seats), /benches/);
  refusePart(AutoMovieArchetypeScenicShip.part(seats), /benches/);
  const sails = { ...LONGSHIP, masts: [{ at: 0, height: 8, yards: 1.5 }] };
  assertArchetypeFault(AutoMovieArchetypeScenicShip.create(sails), /yards0/);
  refusePart(AutoMovieArchetypeScenicShip.part(sails), /yards0/);
});

test("an odd crew puts its extra bench forward of the gate on both sides", () => {
  const ship = {
    kind: "oared", length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65,
    benches: 3, benchFirst: 2.2, benchPitch: 1.7, benchDepth: 0.34,
  } as const;
  readModelAndPart(AutoMovieArchetypeScenicShip.create(ship), AutoMovieArchetypeScenicShip.part(ship), ({ model, site, source }) => {
    const rowers = model.affordances.filter(({ id }) => id.startsWith("rower-"));
    assert.equal(rowers.length, 6, source);
    for (const [side, x] of [["port", 1.215], ["starboard", -1.215]] as const)
      for (const [bench, edge] of [-2.37, 2.03, 3.73].entries()) {
        const rower = `rower-${side}-${bench}`;
        assertTriple(site(rower), [x, 1.08, edge], source + " " + rower);
        near(site(`oarTip-${side}-${bench}`)[2], edge - 0.3, source + " lock");
      }
  });
});

test("counts a rowed ship's benches", (): void =>
  readPart(AutoMovieArchetypeScenicShip.part({ kind: "oared", benches: 2 }), (ship) => {
    assert.equal(ship.sites().length, 5 + 2 * 2 * 3);
    ship.stands("rower-port-0", [1.215, 1.08, -2.37]);
    ship.stands("rower-port-1", [1.215, 1.08, 2.03]);
  }));

test("builds a ship of the author's own form by drawn sizes", (): void => {
  readPart(
    AutoMovieArchetypePart.use(AutoMovieArchetypeScenicShip.part({ ...LONGSHIP, beam: { dimension: "wide" } }), {
      draw: { family: "longship", units: { wide: "m" }, fixed: { wide: 5 } },
    }),
    (ship) => {
      assert.equal(ship.sites().length, 5 + 2 * 4 * 3 + 3);
      ship.stands("rower-port-0", [2.5 - 0.035 - 0.95, 1.08, -4.37]);
      ship.stands("clewPort-0-0", [(0.95 * 0.95 * 5) / 2 - 0.05, 3.3, 0.174]);
      const mass: number = displaced(20, 0.8, [
        (0.035 * 5 + 0.05 * 5) / 2,
        (0.035 * 5 + 0.45 * 5) / 2,
        (0.07 * 5 + 0.87 * 5) / 2,
        0.035 * 5,
      ]);
      near(ship.weigh().mass, mass, "mass", 1e-3);
    },
  );
  const { draft: _, ...rest } = LONGSHIP;
  refusePart(AutoMovieArchetypeScenicShip.part(rest), /draft/);
});

test("widens a ship's bottom until it carries the stated mass", (): void => {
  readPart(AutoMovieArchetypeScenicShip.part({ kind: "squareSail", mass: 350_000 }), (ship) =>
    near(ship.weigh().mass, 350_000, "mass", 1e-3),
  );
  refusePart(AutoMovieArchetypeScenicShip.part({ kind: "squareSail", mass: 1_000_000 }), /no more than a hull/);
  refusePart(AutoMovieArchetypeScenicShip.part({ kind: "squareSail", mass: 200_000 }), /no less than a hull/);
});

test("refuses a ship whose beam is a mass", (): void =>
  refusePart(
    AutoMovieArchetypePart.use(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse", beam: { dimension: "load" } }), {
      draw: { family: "ship", units: { load: "kg" }, fixed: { load: 5 } },
    }),
    /kg/,
  ));
