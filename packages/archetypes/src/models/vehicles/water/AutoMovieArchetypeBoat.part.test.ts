import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartReading } from "../../../internal/test/archetypes/IPartReading";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";

const INCH: number = 0.0254;
const POUND: number = 0.45359237;

/** A hull 4 m long whose gunwale stands 0.35 m over the water. */
const HULL = { length: 4, beam: 1.2, depth: 0.5, draft: 0.15, mass: 60 } as const;

/** Oars that reach 2 m outboard of their locks. */
const OARS = {
  oarLength: 2.6,
  oarInboard: 0.6,
  bladeLength: 0.5,
  bladeWidth: 0.12,
  bladeClear: 0.1,
} as const;

/** The sites of an open hull with two thwarts. */
const HULL_SITES: readonly string[] = ["bow", "gunwale", "inside", "stern", "thwart0", "thwart1"];

function near(actual: number, expected: number, what: string, tolerance = 1e-6): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} instead of ${expected}`);
}

/** The slope of an oar whose corner `above` its line, `out` from the lock, is `drop` under it, radians. */
function slope(out: number, above: number, drop: number): number {
  return Math.asin(drop / Math.hypot(out, above)) + Math.atan(above / out);
}

/** The height of a corner of the blade beside the line of the oar, metres. */
function corner(
  boat: IPartReading,
  tip: string,
  state: Readonly<Record<string, number>>,
  back: number,
  up: number,
): number {
  const { at, out } = boat.port(tip, state);
  return at[1] - back * out[1] + up * Math.abs(out[0]);
}

test("floats a bare hull on its waterline with its seats", (): void =>
  readPart(AutoMovieArchetypeBoat.part({ kind: "rowboat", oars: "none", ...HULL }), (boat) => {
    assert.deepEqual(boat.sites(), [
      "bow",
      "gunwale",
      "inside",
      "stern",
      "sternSeat",
      "thwart0",
      "thwart1",
    ]);
    // Its rails of 40 mm lie over its sides, its stem of 40 mm and transom of 30 mm over its ends.
    boat.spans([-0.62, -0.15, -2.015], [0.62, 0.37, 2.02]);
    near(boat.weigh().mass, 60, "mass");
    boat.stands("inside", [0, -0.1, 0], [0, 1, 0]);
    boat.stands("gunwale", [0.6, 0.35, 0], [0, 1, 0]);
    boat.stands("bow", [0, 0.35, 1.95], [0, 1, 0]);
    boat.stands("stern", [0, 0.35, -2], [0, 1, 0]);
    // The rower's thwart is 0.17 of the beam under the lower lock and 0.22 of it ahead.
    boat.stands("thwart0", [0, 0.206, 0.264], [0, 1, 0]);
    boat.stands("thwart1", [0, 0.206, 0.264 + 32 * INCH], [0, 1, 0]);
    boat.stands("sternSeat", [0, 0.206, -1.4], [0, 1, 0]);
    assertTriple(boat.port("thwart0").along, [-1, 0, 0], "the rower faces the stern");
    assertTriple(boat.port("sternSeat").along, [1, 0, 0], "the passenger faces the bow");
  }));

test("rests each oar with its blade just under the water", (): void =>
  readPart(AutoMovieArchetypeBoat.part({ kind: "rowboat", ...HULL, ...OARS }), (boat) => {
    for (const [side, sign, lock] of [["left", 1, 0.46], ["right", -1, 0.41]] as const) {
      const down: number = slope(1.5, 0.06, lock);
      boat.stands(
        `${side}Tip`,
        [sign * (0.6 + 2 * Math.cos(down)), lock - 2 * Math.sin(down), 0],
        [sign * Math.cos(down), -Math.sin(down), 0],
      );
      boat.stands(`${side}Grip`, [
        sign * (0.6 - 0.54 * Math.cos(down)),
        lock + 0.54 * Math.sin(down),
        0,
      ]);
      near(corner(boat, `${side}Tip`, {}, 0.5, 0.06), 0, `${side} upper corner of the blade`);
    }
  }));

test("turns, lifts and feathers each oar by itself", (): void =>
  readPart(AutoMovieArchetypeBoat.part({ kind: "rowboat", ...HULL, ...OARS }), (boat) => {
    for (const [side, sign, lock] of [["left", 1, 0.46], ["right", -1, 0.41]] as const) {
      const other = side === "left" ? "right" : "left";
      const down: number = slope(1.5, 0.06, lock);
      const lift: number = ((down - slope(2, -0.06, lock - 0.1)) * 180) / Math.PI;
      const reach: number = 2 * Math.cos(down);
      const sweep = (degrees: number): readonly [number, number, number] => [
        sign * reach * (Math.cos((degrees * Math.PI) / 180) - 1),
        0,
        reach * Math.sin((degrees * Math.PI) / 180),
      ];
      // A positive sweep swings the blade toward the bow.
      for (const degrees of [-70, 30, 70])
        boat.shifts(`${side}Tip`, { [`${side}Oarlock`]: degrees }, sweep(degrees));
      const lifted = { [`${side}Oar`]: lift - 1e-9 };
      near(corner(boat, `${side}Tip`, lifted, 0, -0.06), 0.1, `${side} lower corner lifted`);
      boat.shifts(`${other}Tip`, { ...lifted, [`${side}Oarlock`]: 70 }, [0, 0, 0]);
      // The drive face of the blade turns up, and the handle keeps still.
      const flat = { [`${side}Feather`]: 90 };
      boat.shifts(`${side}Tip`, flat, [0, 0, 0]);
      boat.shifts(`${side}Grip`, flat, [0, 0, 0]);
      assertTriple(boat.port(`${side}Tip`).along, [0, 0, 1], "a blade square in the water");
      assertTriple(
        boat.port(`${side}Tip`, flat).along,
        [-sign * Math.sin(down), -Math.cos(down), 0],
        "a blade flat over the water",
      );
      boat.refuses(
        { [`${side}Oarlock`]: 70.1 },
        { [`${side}Oar`]: -0.1 },
        { [`${side}Oar`]: lift + 0.1 },
        { [`${side}Feather`]: 90.1 },
      );
    }
  }));

test("takes each read rowboat whole", (): void => {
  for (const [model, length, beam, pounds] of [
    ["thamesSkiff", 168, 50, 85],
    ["whitehallSkiff", 186, 53.5, 95],
  ] as const)
    readPart(AutoMovieArchetypeRowboat.part({ model, oars: "none" }), (boat) => {
      near(boat.weigh().mass, pounds * POUND, model);
      near(boat.port("stern").at[2], -0.5 * length * INCH, model);
      near(boat.port("gunwale").at[0], 0.5 * beam * INCH, model);
    });
  assert.deepEqual(AutoMovieArchetypeRowboat.part(), AutoMovieArchetypeBoat.part());
  assert.deepEqual(AutoMovieArchetypeRowboat.part(), AutoMovieArchetypeRowboat.part({ model: "whitehallSkiff" }));
});

test("awaits the draft of a rowboat whose sheet gives none", (): void => {
  const boat = AutoMovieArchetypeRowboat.part({ model: "whitehall17", oars: "none" });
  refusePart(boat, /draft/);
  // The use of the part gives it.
  readPart(
    AutoMovieArchetypePart.use(boat, { draw: { family: "boat", units: { draft: "m" }, fixed: { draft: 0.15 } } }),
    (drawn) => drawn.stands("gunwale", [27 * INCH, 22 * INCH - 0.15, 0]),
  );
});

test("seats a canoe's crew toward both of its raised ends", (): void =>
  readPart(AutoMovieArchetypeCanoe.part(), (canoe) => {
    assert.deepEqual(canoe.sites(), HULL_SITES);
    // The Discovery 169 floats 4 in deep with its seats 8 in off its bottom.
    canoe.stands("thwart0", [0, 4 * INCH, 40 * INCH], [0, 1, 0]);
    canoe.stands("thwart1", [0, 4 * INCH, -50 * INCH], [0, 1, 0]);
    canoe.stands("gunwale", [18.5 * INCH, 11 * INCH, 0]);
    canoe.stands("bow", [0, 19 * INCH, 100.5 * INCH - 0.05]);
    canoe.stands("stern", [0, 19 * INCH, 0.05 - 100.5 * INCH]);
    for (const seat of ["thwart0", "thwart1"])
      assertTriple(canoe.port(seat).along, [1, 0, 0], `${seat} faces the bow`);
    near(canoe.weigh().mass, 91 * POUND, "mass");
  }));

test("the Discovery offers its own layup and refuses a Prospector layup at both entries", () => {
  const model = "discovery169";
  // @ts-expect-error A skiff is not one of the canoe hulls.
  refusePart(AutoMovieArchetypeBoat.part({ kind: "canoe", model: "thamesSkiff" }), /model|thamesSkiff/);
  // @ts-expect-error Stating every hull dimension cannot admit a canoe in the rowboat catalogue.
  refusePart(AutoMovieArchetypeBoat.part({ kind: "rowboat", ...HULL, model, oars: "none" }), /model|discovery169/);
  // @ts-expect-error A canoe cannot offer rowlocks.
  refusePart(AutoMovieArchetypeBoat.part({ kind: "canoe", oars: "fitted" }), /oars|fitted/);
  for (const make of [
    (layup: AutoMovieArchetypeBoat.Layup) => AutoMovieArchetypeCanoe.part({ model, layup }),
    (layup: AutoMovieArchetypeBoat.Layup) => AutoMovieArchetypeBoat.part({ kind: "canoe", model, layup }),
  ]) {
    readPart(make("polyethylene"), (canoe) => near(canoe.weigh().mass, 91 * POUND, model));
    refusePart(make("tuffStuff"), /layup|tuffStuff/);
  }
});

test("weighs a canoe by its layup and seats it anywhere in the band", (): void => {
  for (const [model, pounds] of [
    ["prospector16", 60], ["discovery169", 91], ["spiritII", 36.5], ["minnesotaII", 36.5],
  ] as const)
    readPart(AutoMovieArchetypeCanoe.part({ model }), (canoe) => near(canoe.weigh().mass, pounds * POUND, model));
  for (const [layup, pounds] of [["fiberglass", 64], ["tuffStuff", 54], ["aramidLite", 44]] as const)
    readPart(AutoMovieArchetypeCanoe.part({ model: "prospector16", layup }), (canoe) =>
      near(canoe.weigh().mass, pounds * POUND, layup),
    );
  for (const inches of [7, 9])
    readPart(AutoMovieArchetypeCanoe.part({ seatHeight: inches * INCH }), (canoe) =>
      canoe.stands("thwart0", [0, (inches - 4) * INCH, 40 * INCH]),
    );
});

test("rows a pulling boat with one oar a side at every thwart", (): void =>
  readPart(AutoMovieArchetypePullingBoat.part(), (boat) => {
    assert.equal(boat.sites().length, 4 + 5 + 5 * 4);
    for (let bench = 0; bench < 5; bench++) {
      const edge: number = (bench - 2) * 28 * INCH - 0.115;
      boat.stands(`thwart${bench}`, [0, (42 - 18 - 7) * INCH, edge], [0, 1, 0]);
      near(boat.port(`leftGrip${bench}`).at[2], edge - 0.3, `lock ${bench}`);
    }
    // Both locks of a thwart stand level, and neither handle passes the middle.
    const [left, right] = [boat.port("leftGrip2"), boat.port("rightGrip2")];
    assertTriple([-right.at[0], right.at[1], right.at[2]], left.at, "mirrored handles");
    assert.ok(left.at[0] - 0.06 * left.out[1] > 0);
    boat.shifts("leftTip3", { leftOarlock2: 40, leftOar2: 5, leftFeather2: 90 }, [0, 0, 0]);
  }));

test("counts the thwarts that the author states", (): void =>
  readPart(AutoMovieArchetypePullingBoat.part({ thwarts: 2, oars: "none" }), (boat) => {
    assert.deepEqual(boat.sites(), HULL_SITES);
    boat.stands("thwart0", [0, 17 * INCH, -14 * INCH - 0.115]);
    boat.stands("thwart1", [0, 17 * INCH, 14 * INCH - 0.115]);
    near(boat.weigh().mass, 38 * 112 * POUND, "mass");
  }));

test("sizes a pulling boat, its thwarts and its oars as stated", (): void => {
  const hull = {
    length: 6, beam: 1.8, depth: 0.7, draft: 0.25, mass: 640, transomWidth: 0.6,
    thwarts: 3, thwartRoom: 0.8, thwartBelow: 0.2,
  } as const;
  readPart(AutoMovieArchetypePullingBoat.part({ ...hull, oars: "none" }), (boat) =>
    near(boat.weigh().mass, 640, "empty hull"));
  readPart(
    AutoMovieArchetypePullingBoat.part({
      ...hull, oarLength: 3, oarInboard: 0.7, bladeLength: 0.5, bladeWidth: 0.12, oarSweep: 50,
    }),
    (boat) => {
      boat.stands("gunwale", [0.9, 0.45, 0], [0, 1, 0]);
      boat.stands("bow", [0, 0.45, 2.95], [0, 1, 0]);
      boat.stands("stern", [0, 0.45, -3], [0, 1, 0]);
      for (const bench of [0, 1, 2]) {
        boat.stands(`thwart${bench}`, [0, 0.25, 0.8 * (bench - 1) - 0.115], [0, 1, 0]);
        for (const side of ["left", "right"]) {
          const [tip, grip] = [`${side}Tip${bench}`, `${side}Grip${bench}`];
          const [from, to] = [boat.port(grip).at, boat.port(tip).at];
          // The hand holds the middle of a grip of 120 mm at the end of the oar.
          near(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), 2.94, "oar");
          near(corner(boat, tip, {}, 0.5, 0.06), 0, "upper corner of the blade");
          boat.refuses({ [`${side}Oarlock${bench}`]: 50.1 });
        }
      }
    },
  );
});

test("builds a boat of the author's own form", (): void => {
  const form = { stern: "sharp", rowing: "sweeps" } as const;
  // A double-ended whaleboat with one oar a side.
  readPart(
    AutoMovieArchetypeBoat.part({ kind: "own", form, ...HULL, ...OARS, endHeight: 0.7, thwarts: 1 }),
    (boat) => {
      boat.stands("stern", [0, 0.55, -1.95], [0, 1, 0]);
      boat.stands("bow", [0, 0.55, 1.95], [0, 1, 0]);
      boat.stands("thwart0", [0, 0.35 - 7 * INCH, -0.115]);
      near(corner(boat, "leftTip0", {}, 0.5, 0.06), 0, "upper corner of the blade");
    },
  );
  refusePart(AutoMovieArchetypeBoat.part({ kind: "own", form, ...HULL, ...OARS }), /endHeight/);
});

/** How many relations a declaration holds. */
function relations(thing: unknown): number {
  return JSON.stringify(thing).match(/"(operator|function)":/g)?.length ?? 0;
}

test("states each size of a boat once, however long the relation that gives it", (): void => {
  type Beam = AutoMovieArchetypeBoat.IPartParams["beam"];
  // The beam of twice its half, wrapped in eight additions of nothing.
  const wrapped = (count: number): Beam =>
    Array.from({ length: count }).reduce<NonNullable<Beam>>(
      (left) => ({ operator: "+", left, right: 0 }),
      { operator: "*", left: 2, right: { dimension: "half" } },
    );
  const boat = (beam: Beam) => AutoMovieArchetypeBoat.part({ kind: "rowboat", ...HULL, ...OARS, beam });
  assert.equal(relations(boat(wrapped(8))) - relations(boat(wrapped(0))), 8);
  // The laws of the oars, their angles and the solids read the size by its name.
  readPart(boat(1.2), (stated) =>
    readPart(
      AutoMovieArchetypePart.use(boat(wrapped(8)), {
        draw: { family: "boat", units: { half: "m" }, fixed: { half: 0.6 } },
      }),
      (bound) => {
        for (const name of ["leftTip", "rightGrip", "gunwale", "thwart1"])
          assertTriple(bound.port(name).at, stated.port(name).at, name);
      },
    ),
  );
});

test("refuses a boat whose sizes do not fit each other", (): void => {
  refusePart(AutoMovieArchetypeBoat.part({ kind: "rowboat", ...HULL, draft: 0.5 }), /gunwale stands over the water/);
  refusePart(
    AutoMovieArchetypeBoat.part({ kind: "rowboat", ...HULL, ...OARS, oarInboard: 2.2 }),
    /blade stands outboard of the lock/,
  );
});

test("refuses a hull with no plank and one whose mass is a length", (): void => {
  refusePart(AutoMovieArchetypeBoat.part({ kind: "rowboat", oars: "none", ...HULL, post: 0 }), /positive/);
  refusePart(
    AutoMovieArchetypePart.use(AutoMovieArchetypeBoat.part({ kind: "rowboat", oars: "none", ...HULL, mass: { dimension: "load" } }), {
      draw: { family: "boat", units: { load: "m" }, fixed: { load: 60 } },
    }),
    /kg/,
  );
});
