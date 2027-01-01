import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWindInstrument } from "./AutoMovieArchetypeWindInstrument";

type Triple = readonly [number, number, number];

/**
 * Degrees a key turns from its rest to its hole: its far edge starts `travel` over the rim, which
 * lies `drop` inside the axis of the rod, and ends on it, `edge` away from the rod. The limit of the
 * hinge is this angle, so the reading stays a rounding error inside it.
 */
const press = (travel: number, drop: number, edge: number): number =>
  ((Math.asin((travel - drop) / Math.hypot(drop, edge)) + Math.atan2(drop, edge)) * 180) / Math.PI -
  1e-12;

const UP: Triple = [0, 1, 0];

// Rims 0.06 and rods 0.12 of a tube of 19 mm over it, keys of 17 mm that reach 1.1 of their size.
const FLUTE_KEYS: Readonly<Record<string, { out: Triple; turn: number }>> = {
  ...Object.fromEntries(
    [
      ...["leftKey1", "leftKey2", "leftKey3", "leftLittleKey1", "rightKey1", "rightTrillKey1"],
      ...["rightKey2", "rightTrillKey2", "rightKey3"],
      ...["rightLittleKey1", "rightLittleKey2", "rightLittleKey3"],
    ].map((id) => [id, { out: UP, turn: press(0.003, 0.00114, 0.0187) }]),
  ),
  leftThumbKey: { out: [0, 0, -1], turn: press(0.003, 0.00114, 0.01309) },
};

// The body's radius falls from 45 mm to 12.5 mm over 0.55 m, and every rod leans with it.
const SLANT: number = Math.hypot(1, 0.0325 / 0.55);
const leaned = (x: number, z: number): Triple => [x / SLANT, 0.0325 / 0.55 / SLANT, z / SLANT];
const SAXOPHONE_KEYS: Readonly<Record<string, Triple>> = {
  ...Object.fromEntries(
    ["leftKey1", "leftKey2", "leftKey3", "rightKey1", "rightKey2", "rightKey3"].map((id) => [
      id,
      leaned(0, 1),
    ]),
  ),
  leftThumbKey: leaned(0, -1),
  ...Object.fromEntries([1, 2, 3].map((n) => [`leftPalmKey${n}`, leaned(1, 0)])),
  ...Object.fromEntries([1, 2, 3].map((n) => [`rightSideKey${n}`, leaned(-1, 0)])),
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`leftLittleKey${n}`, leaned(1, 0)])),
  ...Object.fromEntries([1, 2].map((n) => [`rightLittleKey${n}`, leaned(-1, 0)])),
};

/** Close each key alone, and find its pad flat on its hole and the next key still open. */
function assertKeysAlone(
  site: IPartFixture["port"],
  keys: Readonly<Record<string, { out: Triple; turn: number }>>,
): void {
  const names: readonly string[] = Object.keys(keys);
  for (const [index, name] of names.entries()) {
    const { out, turn } = keys[name]!;
    const next: string = names[(index + 1) % names.length]!;
    const closed = { [`${name}Hinge`]: turn };
    assertTriple(site("it", name, closed).out, out, `${name} lies flat`);
    const [rest, beside] = [site("it", next), site("it", next, closed)];
    assertTriple(beside.at, rest.at, `${next} by ${name}`);
    assertTriple(beside.out, rest.out, `${next} by ${name}`);
    assert.ok(
      rest.out.reduce((sum, value, axis) => sum + value * keys[next]!.out[axis]!, 0) < 0.99,
      `${next} rests open`,
    );
  }
}

test("lays the flute part on its joint rings", () =>
  assertObjectPart(AutoMovieArchetypeWindInstrument.part({ kind: "flute" }), {
    kg: 0.4,
    size: [0.66, undefined, undefined],
    tolerance: 1e-4,
  }));

test("weighs a flute part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeWindInstrument.part({ kind: "flute", length: 0.66 }), 0.4));

test("closes each key of the flute part on its own hole and leaves the others open", () =>
  readObjects({ it: AutoMovieArchetypeWindInstrument.part({ kind: "flute" }) }, ({ site }) => {
    assertKeysAlone(site, FLUTE_KEYS);
    // The rim lies 1.12 tubes over the ground, the pad is a quarter of a tube thick.
    const { turn } = FLUTE_KEYS["leftKey2"]!;
    assertTriple(site("it", "leftKey2", { leftKey2Hinge: turn }).at, [0.0396, 0.02603, 0], "closed");
    // At rest the lower edge across from the rod stands 3 mm over the rim. The pad's face runs
    // along X and square to `out`, so its way across rises by `out`'s way back.
    const { at, out } = site("it", "leftKey2");
    const edge: number = at[1] - 0.00475 * out[1] - 0.0085 * out[2];
    assert.ok(Math.abs(edge - 0.02428) <= 1e-9, `the edge stands at ${edge}`);
    assert.throws(() => site("it", "leftKey2", { leftKey2Hinge: turn + 1 }));
  }));

// The neck's middle lies 0.6925 m high, and the mouthpiece round it is 1.2 necks wide.
test("stands the saxophone part on its bow", () =>
  assertObjectPart(AutoMovieArchetypeWindInstrument.part({ kind: "saxophone" }), {
    kg: 2.5,
    size: [undefined, 0.7075, 0.39],
    tolerance: 2e-3,
  }));

test("weighs a saxophone part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeWindInstrument.part({ kind: "saxophone", bodyLength: 0.55 }), 2.5));

test("closes each key of the saxophone part toward the body and leaves the others open", () =>
  readObjects({ it: AutoMovieArchetypeWindInstrument.part({ kind: "saxophone" }) }, ({ site }) => {
    const turn: number = press(0.007, 0.003, 0.033);
    assertKeysAlone(
      site,
      Object.fromEntries(Object.entries(SAXOPHONE_KEYS).map(([id, out]) => [id, { out, turn }])),
    );
    // A rod stands 6 mm out of the wall, and a closed pad's face 9 mm over the rod's axis.
    const closed = (id: string): Triple => site("it", id, { [`${id}Hinge`]: turn }).at;
    assertTriple(closed("leftKey2"), [0, 0.56003089, 0.03268433], "front key", 1e-7);
    assertTriple(closed("leftPalmKey1"), [0.02992183, 0.60678089, -0.018], "palm key", 1e-7);
    assertTriple(site("it", "bell").at, [0, 0.3475, 0.105], "bell");
    assertTriple(site("it", "mouthpiece").at, [0, 0.6925, -0.225], "mouthpiece");
    assertTriple(site("it", "mouthpiece").out, [0, 0, -1], "toward the player");
  }));

// The bell's middle lies 16 mm to the left and 71 mm high, the mouthpiece's 16 mm to the right. The
// bell of 123 mm reaches past both sides of everything else.
test("stands the trumpet part on its caps and draws its tuning slide", () =>
  assertObjectPart(AutoMovieArchetypeWindInstrument.part({ kind: "trumpet" }), {
    kg: 1.1,
    size: [0.123, 0.1325, 0.48],
    tolerance: 2e-3,
    bare: ["tuningSlide"],
  }));

test("weighs a trumpet part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", length: 0.48 }), 1.1));

test("presses each valve of the trumpet part alone and leaves its lips and bell", () =>
  readObjects({ it: AutoMovieArchetypeWindInstrument.part({ kind: "trumpet" }) }, ({ site }) => {
    const valves = ["valve1", "valve2", "valve3"] as const;
    for (const pressed of valves)
      for (const [index, valve] of valves.entries())
        assertTriple(
          site("it", valve, { [pressed]: 0.017 }).at,
          [0, valve === pressed ? 0.098 : 0.115, 0.027 * (index - 1)],
          `${valve} by ${pressed}`,
        );
    const all = { valve1: 0.017, valve2: 0.017, valve3: 0.017, tuningSlide: 0.024 };
    for (const pose of [{}, all]) {
      assertTriple(site("it", "mouthpiece", pose).at, [-0.016, 0.071, -0.24], "lips");
      assertTriple(site("it", "bell", pose).at, [0.016, 0.071, 0.24], "bell");
    }
    assert.throws(() => site("it", "bell", { tuningSlide: 0.025 }));
  }));

test("custom woodwinds place the lip plate and bell from independent tube sizes", () =>
  readObjects({
    flute: AutoMovieArchetypeWindInstrument.part({
      kind: "flute", length: 0.67, diameter: 0.02, keyDiameter: 0.014, kg: 0.46,
      build: { flute: { lip: { ...AutoMovieArchetypeWindInstrument.BUILD.flute.lip, at: 0.32, height: 0.16 } } },
    }),
    sax: AutoMovieArchetypeWindInstrument.part({
      kind: "saxophone", bodyDiameter: 0.06, bodyLength: 0.47,
      bellDiameter: 0.14, bellLength: 0.19, neckLength: 0.14, kg: 2.7,
      build: { saxophone: { neck: { ...AutoMovieArchetypeWindInstrument.BUILD.saxophone.neck, bend: 0.25 } } },
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("flute", "embouchure").at, [0.2144, 0.0244, 0], "lip plate");
    assertTriple(site("sax", "bell").at, [0, 0.27, 0.1], "bell");
    assertTriple(site("sax", "mouthpiece").at, [0, 0.585, -0.21], "neck and mouthpiece");
    assert.ok(Math.abs(weigh("flute").mass - 0.46) <= 1e-9);
    assert.ok(Math.abs(weigh("sax").mass - 2.7) <= 1e-9);
  }));

test("a trumpet valve stops on its cap at the specified travel", () =>
  readObjects({
    trumpet: AutoMovieArchetypeWindInstrument.part({
      kind: "trumpet", length: 0.5, tubeDiameter: 0.012, valveDiameter: 0.02,
      valveHeight: 0.09, valveSpacing: 0.03, valveTravel: 0.016, kg: 1.16,
      build: { trumpet: { bend: 1.9 } },
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("trumpet", "valve3").at, [0, 0.114, 0.03], "button up");
    assertTriple(site("trumpet", "valve3", { valve3: 0.016 }).at, [0, 0.098, 0.03], "button down");
    assertTriple(site("trumpet", "mouthpiece").at, [-0.016, 0.0698, -0.25], "bent lead pipe");
    assert.ok(Math.abs(weigh("trumpet").mass - 1.16) <= 1e-9);
  }));

test("wind instruments enforce kind-specific fit constraints and typed build overrides", () => {
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "flute", keyDiameter: 0.02 }),
    /The tone hole under each key lies in the tube\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "flute", keyTravel: 0.012 }),
    /An open key still lies under the finger\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "saxophone", neckDiameter: 0.1 }),
    /The wall is thick enough at the neck to root what stands on the body\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "saxophone", bellDiameter: 0.08 }),
    /The bow to the bell turns wider than the body's radius\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "saxophone", bellLength: 0.35 }),
    /The keys lie above the bell\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "saxophone", neckLength: 0.03 }),
    /The neck bends wider than its own radius\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", bellLength: 0.23 }),
    /The valves fit behind the bell\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", valveTravel: 0.05 }),
    /A pressed piston stays guided in its casing\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", valveHeight: 0.05 }),
    /The tubes meet the valves between their caps\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", tubeDiameter: 0.02 }),
    /The bell's rear bend stays ahead of the mouthpiece\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", build: { trumpet: { bend: 3.5 } } }),
    /The tubes meet the valves between their caps\./,
  );
  refusePart(
    AutoMovieArchetypeWindInstrument.part({ kind: "trumpet", ...{ keyDiameter: 0.017 } /* an extra dimension from an inactive option must reach the compiler */ }),
    /Only an option that is not chosen has this measurement\./,
  );
});

test("trumpet body finish is independent of flute finish and mass", () => {
  const trumpet = AutoMovieArchetypeWindInstrument.part({
    kind: "trumpet", colors: { trumpet: { body: "#d8dbe0" }, flute: { tube: "#a83c32" } },
  });
  const lead = trumpet.uses.leadPipe!.part;
  assert.ok(lead.type === "leaf");
  assert.equal(lead.element.color, "#d8dbe0");
  readObjects({ trumpet }, ({ weigh }) => assert.ok(Math.abs(weigh("trumpet").mass - 1.1) < 1e-9));
});

test("each main saxophone key must independently clear the bell", () => {
  for (const name of ["leftKey1", "leftKey2", "leftKey3", "rightKey1", "rightKey2", "rightKey3"] as const)
    refusePart(
      AutoMovieArchetypeWindInstrument.part({ kind: "saxophone", build: { saxophone: { keys: { [name]: 0.45 } } } }),
      /The keys lie above the bell\./,
    );
});
