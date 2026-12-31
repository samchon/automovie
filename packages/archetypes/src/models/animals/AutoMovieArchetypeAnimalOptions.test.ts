import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCat } from "./domestic/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./domestic/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadrupedBody } from "./domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEars } from "./domestic/AutoMovieArchetypeQuadrupedEars";
import { AutoMovieArchetypeQuadrupedEquipment } from "./domestic/AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeQuadrupedLead } from "./domestic/AutoMovieArchetypeQuadrupedLead";
import { AutoMovieArchetypeEquid } from "./equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeGroomingBrush } from "./equid/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeHalter } from "./equid/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHobble } from "./equid/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeHorse } from "./equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeLoadMount } from "./equid/AutoMovieArchetypeLoadMount";
import { AutoMovieArchetypeLungeWhip } from "./equid/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypePony } from "./equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "./wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "./wildlife/AutoMovieArchetypeDeer";

type Triple = IPartFixture.Triple;
type AnimalParams = Omit<AutoMovieArchetypeQuadrupedBody.IAnimalPartParams, "colors">;

const X: Triple = [1, 0, 0];
const Y: Triple = [0, 1, 0];
const Z: Triple = [0, 0, 1];

const withParts = (
  parts: Parameters<typeof openPartFixture>[0],
  check: (fixture: IPartFixture) => void,
): void => {
  const fixture: IPartFixture = openPartFixture(parts);
  try {
    check(fixture);
  } finally {
    fixture.close();
  }
};

/** What is drawn of a part in one color, or under one name, along any direction. */
const drawn = (fixture: IPartFixture, id: string, pick: string | RegExp) => {
  const ref = { type: "reference", target: "part-model", id } as const;
  const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
  const painted = new Set(
    scene.materials.filter(({ baseColor }) => baseColor.hex === pick).map((entry) => entry.id),
  );
  const pieces = scene.parts.filter((piece) =>
    typeof pick === "string" ? painted.has(piece.material!) : pick.test(piece.id),
  );
  assert.ok(pieces.length > 0, `${id} draws no ${pick}: ${scene.parts.map((p) => p.id).join(" ")}`);
  const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }));
  const meshes = pieces.map(
    ({ id: part }) => requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} })).mesh.positions,
  );
  return (along: Triple): { size: number; middle: number } => {
    let [low, high] = [Infinity, -Infinity];
    for (const at of meshes)
      for (let i = 0; i < at.length; i += 3) {
        const value = at[i]! * along[0] + at[i + 1]! * along[1] + at[i + 2]! * along[2];
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
    return { size: high - low, middle: (low + high) / 2 };
  };
};

const near = (actual: number, expected: number, what: string, tolerance: number = 1e-6): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} instead of ${expected}`);

const KINDS = {
  cat: AutoMovieArchetypeCat.part,
  dog: AutoMovieArchetypeDog.part,
  horse: AutoMovieArchetypeHorse.part,
  equid: AutoMovieArchetypeEquid.part,
  ox: AutoMovieArchetypeOx.part,
  camel: AutoMovieArchetypeCamel.part,
  deer: AutoMovieArchetypeDeer.part,
} satisfies Record<string, (params?: AnimalParams) => IAutoMoviePartAssembly>;

const box = (thickness: number, kg: number, color: string): IAutoMoviePartLeaf =>
  AutoMovieArchetypeLoadMount.loadBox({ length: 0.1, height: 0.08, thickness, kg, color });

for (const [kind, make] of Object.entries(KINDS))
  test(`a ${kind} takes a stated height, girth, mass, build, tack and three attachments`, () => {
    const plain: IAutoMoviePartAssembly = make();
    withParts({ plain }, (stock) => {
      const tall: number = 1.1 * stock.port("plain", "head").at[1];
      const girth: number = 5 * stock.port("plain", "leftFlank").at[0];
      const height: number = HEIGHTS[kind as keyof typeof KINDS] * 1.1;
      const kilograms: number = 1.5 * stock.weigh("plain").mass;
      const own = { withersHeight: height, girth, massKg: kilograms } as const;
      withParts(
        {
          slim: make(own),
          wide: make({ ...own, girth: 1.2 * girth }),
          built: make({
            ...own,
            build: {
              body: { track: { flank: 0.5 } },
              ranges: { neck: { flexion: { least: -4, most: 4 } } },
            },
          }),
          loaded: make({
            ...own,
            saddleBehind: 0.06,
            tack: { reins: { grip: 0.2, width: 0.016 } },
            saddleAttachment: box(0.05, 1, "#102031"),
            neckAttachment: box(0.06, 2, "#102032"),
            headAttachment: box(0.04, 0.5, "#102033"),
          }),
        },
        (fixture) => {
          near(fixture.port("slim", "head").at[1], tall, "poll of a taller animal");
          near(fixture.weigh("slim").mass, kilograms, "stated mass");
          const flank = (id: string): number => fixture.port(id, "leftFlank").at[0];
          near(flank("wide"), 1.2 * flank("slim"), "flank by girth");

          near(fixture.port("built", "leftForeHumerus").at[0], flank("built") / 2, "track");
          near(fixture.port("built", "rightHindFemur").at[0], -flank("built") / 2, "hind track");
          fixture.port("built", "head", { neck: 4 });
          for (const neck of [-5, 5])
            assert.throws(() => fixture.port("built", "head", { neck }), /lies outside/);

          near(fixture.weigh("loaded").mass, kilograms + 3.5, "attached loads weigh on their own");
          const saddle = fixture.port("loaded", "saddle").at;
          const shoulder: number = fixture.port("loaded", "leftForeHumerus").at[2];
          near(saddle[2], shoulder - 0.06, "saddle behind the shoulder joints");
          const head = fixture.port("loaded", "head");
          for (const [color, thickness, at, out] of [
            ["#102031", 0.05, saddle, Y],
            ["#102032", 0.06, [0, saddle[1], shoulder], Z],
            ["#102033", 0.04, head.at, head.out],
          ] as const) {
            const load = drawn(fixture, "loaded", color);
            near(load(out).size, thickness, `${color} thickness`);
            assertTriple(
              [load(X).middle, load(Y).middle, load(Z).middle],
              at.map((value, k) => value + (thickness / 2) * out[k]!) as [number, number, number],
              `${color} on its mount`,
            );
          }

          const [left, right] = ["leftBit", "rightBit"].map((bit) => fixture.port("loaded", bit).at);
          assertTriple(right!, [-left![0], left![1], left![2]], "rings of the bit");
          const nod = { head: 4 };
          assert.ok(
            Math.abs(fixture.port("loaded", "leftBit", nod).at[1] - left![1]) > 1e-3,
            "the bit goes with the head",
          );
          assertTriple(
            fixture.port("loaded", "leftRein", nod).at,
            fixture.port("loaded", "leftRein").at,
            "the held rein stays",
          );
        },
      );
    });
  });

/** The stock height at the withers of each kind, metres. */
const HEIGHTS: Readonly<Record<keyof typeof KINDS, number>> = {
  cat: 0.2709,
  dog: 0.6022,
  horse: 1.72,
  equid: 1.72,
  ox: 1.1932,
  camel: 1.847,
  deer: 0.836,
};

for (const [name, make, targets] of [
  ...Object.entries(KINDS).map(
    ([kind, part]) => [kind, (drawing: Drawing) => part({ drawing }), [/trunk.*bar0/]] as const,
  ),
  ["halter", (drawing: Drawing) => AutoMovieArchetypeHalter.part({ drawing }), [/noseband/]],
  ["hobble", (drawing: Drawing) => AutoMovieArchetypeHobble.part({ drawing }), [/leftCuff/, /rightCuff/]],
  ["whip", (drawing: Drawing) => AutoMovieArchetypeLungeWhip.part({ drawing }), [/stock/]],
] as const)
  test(`a drawing stated for the ${name} replaces its own surface in high detail alone`, () => {
    const part = (inset: number): IAutoMoviePartAssembly =>
      make({ type: "bevel", width: 0.012, height: 0.008, depth: 0.016, inset });
    withParts(
      {
        plain: part(0.001),
        low: part(0.002),
        small: { part: part(0.001), detail: "high" },
        large: { part: part(0.002), detail: "high" },
      },
      (fixture) => {
        const appearance = (id: string) => requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts;
        assert.deepEqual(appearance("low"), appearance("plain"));
        const [small, large] = [appearance("small"), appearance("large")];
        assert.equal(large.length, small.length);
        const changes = small.flatMap((piece, k) => {
          assert.equal(large[k]!.id, piece.id);
          assert.deepEqual(large[k]!.transform, piece.transform);
          return isDeepStrictEqual(large[k]!.geometry, piece.geometry) ? [] : [piece.id];
        });
        assert.equal(changes.length, targets.length, changes.join(" "));
        for (const target of targets)
          assert.ok(changes.some((id) => target.test(id)), `${target}: ${changes.join(" ")}`);
        for (const id of ["low", "small", "large"]) {
          assert.deepEqual(fixture.weigh(id), fixture.weigh("plain"), id);
          assert.deepEqual(fixture.sites(id), fixture.sites("plain"), id);
        }
      },
    );
  });

type Drawing = IAutoMoviePartLeaf["drawing"];

test("a donkey, a mule and a pony stand at their reference girths and ears", () => {
  for (const [name, make, girth, ear] of [
    ["donkey", AutoMovieArchetypeDonkey.part, 1.212, 0.28],
    ["mule", AutoMovieArchetypeMule.part, 1.4785, 0.24],
    ["pony", AutoMovieArchetypePony.part, 1.6256, undefined],
  ] as const)
    withParts(
      { stock: make(), same: make({ girth }), wide: make({ girth: 1.1 * girth }) },
      (fixture) => {
        const flank = (id: string): number => fixture.port(id, "leftFlank").at[0];
        near(flank("stock"), flank("same"), `${name} girth`, 1e-9);
        near(flank("wide"), 1.1 * flank("stock"), `${name} wider`);
        if (ear === undefined) return;
        for (const side of ["leftEar", "rightEar"]) {
          const plate = drawn(fixture, "stock", new RegExp(side));
          near(plate(fixture.port("stock", side).out).size, ear, `${name} ${side}`);
        }
      },
    );
});

test("both measured mule cohorts wear the same stated plates through a nod", () => {
  for (const [withersHeight, girth, massKg] of [[1.304, 1.4785, 275.36], [1.3528, 1.5258, 298.88]] as const) {
    withParts({ mule: AutoMovieArchetypeMule.part({ withersHeight, girth, massKg, earLength: 0.26 }) }, (fixture) => {
      for (const name of ["leftEar", "rightEar"]) {
        const root = fixture.port("mule", name);
        const ear = drawn(fixture, "mule", new RegExp(name));
        near(ear(root.out).size, 0.26, name + " plate");
        const side = name === "leftEar" ? 1 : -1;
        const head = fixture.port("mule", "head").at;
        const radius = Math.hypot(root.at[0] - head[0], root.at[1] - head[1], root.at[2] - head[2]);
        assert.ok(side * root.at[0] > 0);
        for (const angle of [-20, 10]) {
          const moved = fixture.port("mule", name, { head: angle });
          assert.notDeepEqual(moved.out, root.out);
          near(Math.hypot(moved.at[0] - head[0], moved.at[1] - head[1], moved.at[2] - head[2]), radius, name);
        }
      }
    });
  }
});

test("an ox, a camel and a deer are led by a collar from either side", () => {
  const lead = {
    width: 0.05, thickness: 0.004, leadLength: 1.2, leadRadius: 0.01,
    colors: { collar: "#102034", lead: "#102035" },
  };
  for (const [name, make, handHeight] of [
    ["ox", AutoMovieArchetypeOx.part, 1],
    ["camel", AutoMovieArchetypeCamel.part, 1.8],
    ["deer", AutoMovieArchetypeDeer.part, 0.8],
  ] as const)
    withParts(
      {
        level: make({ lead }),
        thick: make({ lead: { ...lead, thickness: 0.014, along: 0.25 } }),
        held: make({ lead: { ...lead, side: "right", handHeight } }),
      },
      (fixture) => {
        const at = (id: string, site: string): Triple => fixture.port(id, site).at;
        const [ring, hand] = [at("level", "leadRing"), at("level", "lead")];
        assertTriple(hand, [ring[0] + 0.6, ring[1], ring[2]], `${name} level lead`);
        near(at("thick", "leadRing")[0], ring[0] + 0.01, `${name} collar thickness`);
        const [neck, head] = [at("level", "neck"), at("level", "head")];
        const down: number = (head[1] - neck[1]) / 4;
        near(at("thick", "leadRing")[1], ring[1] - down, `${name} collar along the neck`);
        const collar = drawn(fixture, "level", "#102034");
        near(collar(fixture.port("level", "neck").out).size, 0.05, `${name} collar width`);
        const rope = drawn(fixture, "level", "#102035");
        near(rope(X).size, 1.2, `${name} lead length`);
        near(rope(Y).size, 0.02, `${name} lead radius`, 1e-3);

        const taken = at("held", "lead");
        near(taken[1], handHeight, `${name} hand`);
        near(at("held", "leadRing")[0], -ring[0], `${name} other side`);
        assert.ok(taken[0] < -ring[0], `${name} to the right`);
        const turned = fixture.port("level", "leadRing", { neck: 4 }).at;
        assert.ok(turned[1] < ring[1] - 1e-3, `${name} lead stoops with the neck`);
      },
    );
});

test("an ox carries ears of the stated length and radius", () => {
  withParts(
    { ox: AutoMovieArchetypeOx.part({ ears: { length: 0.3, radius: 0.02 }, colors: { ears: "#102036" } }) },
    (fixture) => {
      const ears = drawn(fixture, "ox", "#102036");
      // Each root lies one radius inside a skull 0.1693 m wide.
      near(ears(X).size, 2 * (0.1693 / 2 - 0.02 + 0.3), "ear tips");
      near(ears(Y).size, 0.04, "ear depth", 1e-3);
      near(ears(X).middle, 0, "even");
    },
  );
});

test("a camel paints its coat, tail, humps and pack in the stated colors", () => {
  const equipment = {
    pack: {
      length: 0.7, width: 0.4, thickness: 0.05, railRadius: 0.02, clearance: 0.03,
      hook: { radius: 0.01, opening: 0.06, depth: 0.08 },
    },
    colors: { frame: "#102041", hook: "#102042" },
  };
  withParts(
    {
      camel: AutoMovieArchetypeCamel.part({
        colors: { coat: "#102043", tail: "#102044" },
        humps: [{ radius: 0.1, behind: 0.25, rise: 0.05, color: "#102045" }, { radius: 0.08, behind: -0.25 }],
        equipment,
      }),
    },
    (fixture) => {
      const colors = tallyPartColors(fixture, "camel");
      assert.deepEqual(
        Object.keys(colors).sort(),
        ["#102041", "#102042", "#102043", "#102044", "#102045"],
      );
      assert.equal(colors["#102044"], 3, "the three bars of the tail");
      assert.equal(colors["#102045"], 1, "one hump of its own color");
      const hump = drawn(fixture, "camel", "#102045");
      near(hump(Y).size, 2 * 0.1 * 1.847, "hump", 0.01);
      near(
        hump(Y).middle,
        fixture.port("camel", "saddle").at[1] + 0.05 * 1.847,
        "hump over the back",
        0.005,
      );
    },
  );
});

test("a deer grows antlers of every stated size", () => {
  const form = {
    curve: 0.5, tipWidth: 0.4, baseLong: 0.04, baseShort: 0.02,
    rootLean: 0, tines: 1, tineLength: 0.3, tineRadius: 0.5, tineLean: 30,
  };
  withParts(
    {
      straight: AutoMovieArchetypeDeer.part({ antlerForm: form }),
      splayed: AutoMovieArchetypeDeer.part({ antlerForm: { ...form, rootLean: 90 } }),
    },
    (fixture) => {
      const poll = fixture.port("straight", "head").at;
      const rise: number = Math.sqrt(0.5 * 0.5 - 0.2 * 0.2);
      const beam = drawn(fixture, "straight", /leftAntler(?!Tine)/);
      near(beam([0.4, rise / 0.5, 0]).size, 0.5, "beam length");
      near(beam(Z).size, 0.03, "mean diameter of the base", 1e-3);
      near(beam(X).middle, 0.1, "from the median plane to half the tip width");
      const seat = fixture.port("straight", "poll").at;
      const skull: number = Math.sqrt(seat.reduce((sum, value, k) => {
        const delta = value - poll[k]!;
        return sum + delta * delta;
      }, 0));
      near(beam(Y).middle, poll[1] + skull - 0.015 + rise / 2, "rooted inside the skull");

      const tine = drawn(fixture, "straight", /leftAntlerTine1/);
      near(tine([0, Math.sqrt(3) / 2, 0.5]).size, 0.15, "tine length");
      near(tine(X).size, 0.015, "tine radius", 1e-3);
      near(tine(X).middle, 0.1, "tine at the middle of its beam");
      near(tine(Z).middle, poll[2] + 0.15 / 4, "tine leans ahead");

      const splayed = drawn(fixture, "splayed", /leftAntler(?!Tine)/);
      near(splayed(X).middle, (skull - 0.015 + 0.2) / 2, "beam rooted at the side");
    },
  );
});

test("a pair of ears takes its plate's width, thickness and material", () => {
  const sizes = { length: 0.2, width: 0.07, plateThickness: 0.02, spacing: 0.1 };
  withParts({ hide: AutoMovieArchetypeQuadrupedEars.part(sizes), wool: AutoMovieArchetypeQuadrupedEars.part({ ...sizes, material: "wool" }) }, (fixture) => {
    const { min, max } = fixture.extent("hide");
    near(max.x, 0.05 + 0.07 / 2, "half the spacing and half a plate to the left");
    near(min.x, -max.x, "as far to the right");
    near(max.y - min.y, 0.2, "upright plates");
    near(max.z - min.z, 0.02, "plate thickness");
    assert.deepEqual(materials(fixture, "hide"), ["hide"]);
    assert.deepEqual(materials(fixture, "wool"), ["wool"]);
  });
});

/** Every matter that a part's solids are made of, each once. */
const materials = (fixture: IPartFixture, id: string): readonly (string | null)[] => {
  const ref = { type: "reference", target: "part-model", id } as const;
  const solids = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "solids" }));
  return [
    ...new Set(Object.values(solids).flatMap((all) => all.map((solid) => solid.material ?? null))),
  ].sort();
};

test("an equid places the nursing and aim sites along its own trunk and wears the stated ears", () => {
  const mare = AutoMovieArchetypeEquid.part({
    udder: { station: 0.25, drop: 0.12 }, earLength: 0.22,
    body: { track: { shoulders: 0.13 } }, aims: { aimBarrel: 0.5, aimShoulder: 0.75 },
  });
  withParts({ stock: AutoMovieArchetypeEquid.part(), mare, high: AutoMovieArchetypePart.use(mare, { detail: "high" }) }, (fixture) => {
    assert.ok(!fixture.sites("stock").includes("udder"));
    assert.notEqual(fixture.port("stock", "leftForeHumerus").at[0], 1.72 * 0.13);
    for (const id of ["mare", "high"]) {
      const [side, , front] = fixture.port(id, "leftForeHumerus").at;
      const [, bottom] = fixture.port(id, "sternum").at;
      const [, axis] = fixture.port(id, "leftFlank").at;
      near(side, 1.72 * 0.13, "new track");
      assertTriple(fixture.port(id, "udder").at, [0, bottom - 0.12, -front / 2], "udder");
      assertTriple(fixture.port(id, "aimShoulder").at, [0, axis, front / 2], "shoulder");
      assertTriple(fixture.port(id, "aimBarrel").at, [0, axis, 0], "barrel");
      for (const name of ["leftEar", "rightEar"])
        near(drawn(fixture, id, new RegExp(name))(fixture.port(id, name).out).size, 0.22, name);
    }
    assert.deepEqual(fixture.weigh("mare"), fixture.weigh("high"));
  });
});

test("a bare quadruped separates foot material, mass, girth and neck travel", () => {
  const own = { withersHeight: 1.6, girth: 1.9, massKg: 540, material: "leather", footMaterial: "rubber",
    build: { ranges: { neck: { flexion: { least: -7, most: 9 } } } } };
  withParts({
    plain: AutoMovieArchetypeQuadrupedBody.part(own), wide: AutoMovieArchetypeQuadrupedBody.part({ ...own, girth: 2.09 }),
    light: AutoMovieArchetypeQuadrupedBody.part({ ...own, massKg: 510 }), hard: AutoMovieArchetypeQuadrupedBody.part({ ...own, footMaterial: "wood" }),
  }, (fixture) => {
    const flank = (id: string) => fixture.port(id, "leftFlank").at[0];
    near(flank("wide"), 1.1 * flank("plain"), "girth");
    near(flank("light"), flank("plain"), "independent of mass");
    near(fixture.weigh("light").mass, 510, "light");
    near(fixture.weigh("plain").mass, 540, "plain");
    for (const [id, foot] of [["plain", "rubber"], ["hard", "wood"]] as const) {
      const solids = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "solids" },
      ));
      const digits = Object.entries(solids).filter(([part]) => /Pastern/.test(part));
      assert.equal(digits.length, 4);
      for (const [, shapes] of digits) assert.deepEqual([...new Set(shapes.map((s) => s.material))], [foot]);
      assert.ok(Object.values(solids).flat().some((s) => s.material === "leather"));
    }
    const at = (neck: number) => fixture.port("plain", "head", { neck }).at;
    assert.notDeepEqual(at(-7), at(0));
    assert.notDeepEqual(at(9), at(0));
    for (const neck of [-8, 10]) assert.throws(() => at(neck), /lies outside/);
  });
});

test("a loose lead keeps the grip on the rope with its own span and radius", () => {
  for (const [side, sign] of [["left", 1], ["right", -1]] as const)
    for (const [leadLength, leadRadius] of [[1, 0.008], [2, 0.008], [2, 0.012]] as const)
      readObjects({ rope: AutoMovieArchetypeQuadrupedLead.part({
        side, leadLength, leadRadius, width: 0.05, thickness: 0.01, neckRadius: 0.09, massKg: 0.4, material: "nylon",
      }) }, (fixture) => {
        near(fixture.weigh("rope").mass, 0.4, "lead mass");
        assert.deepEqual(materials(fixture, "rope"), ["nylon", "rope"]);
        const sites = requireArchetypeFixture(fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "rope" }, { type: "affordances" },
        ));
        const line = sites.find(({ id }) => id === "lead")?.surface;
        assert.ok(line?.type === "line");
        near(line.radius, leadRadius, "grip radius");
        const [a, b] = line.points;
        near(Math.hypot(a!.x - b!.x, a!.y - b!.y, a!.z - b!.z), 0.15 * leadLength, "grip length");
        near(drawn(fixture, "rope", /collar/)(Y).size, 0.05, "collar width");
        for (const leadSwivel of [0, 90, 180]) {
          const grip = fixture.site("rope", "lead", { leadSwivel });
          assertTriple(grip.at, [sign * (0.1 + 0.8 * leadLength), 0, 0], "hand");
          assertTriple(grip.along, [sign, 0, 0], "rope axis");
          assertTriple(fixture.port("rope", "leadEnd", { leadSwivel }).at,
            [sign * (0.1 + leadLength), 0, 0], "end");
        }
      });
});

test("each pack rail meets the pad and the suspended hook as pad sizes change", () => {
  const pack = { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 };
  const yoke = { width: 0.9, radius: 0.04, hookOpening: 0.06, massKg: 4 };
  for (const size of [pack, { ...pack, length: 0.68 }, { ...pack, width: 0.4 },
    { ...pack, thickness: 0.06 }, { ...pack, halfSpan: 0.33 }])
    withParts({ frame: AutoMovieArchetypeQuadrupedEquipment.part({ pack: size, yoke, material: "oak" }) }, (fixture) => {
      near(fixture.weigh("frame").mass, 10, "complete frame");
      assert.deepEqual(materials(fixture, "frame"), ["oak", "steel"]);
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const piece = (name: string) => drawn(fixture, "frame", new RegExp(side + name));
        const pad = piece("Pad");
        const rail = piece("Rail");
        const link = piece("HookLink");
        const foot = piece("HookFoot");
        near(pad(Z).size, size.length, "pad length");
        near(pad(Y).size, size.width, "pad height");
        near(pad(X).size, size.thickness, "pad thickness");
        near(rail(Z).size, size.length, "rail ends");
        near(rail(X).middle, pad(X).middle, "rail over pad");
        near(rail(Y).middle - rail(Y).size / 2, size.width / 2, "rail touches pad");
        near(link(Y).middle, rail(Y).middle, "hook height");
        near(link(X).middle - sign * link(X).size / 2, rail(X).middle, "link leaves rail");
        near(link(X).middle + sign * link(X).size / 2, foot(X).middle, "link meets hook");
        assertTriple(fixture.port("frame", side + "Load").at,
          [sign * (size.halfSpan + size.thickness), 0, 0], "outer face");
      }
      assertTriple(fixture.port("frame", "hitch").at, [0, 0.01, size.length / 2 + 0.13], "hitch");
    });
});

test("a halter fits a longer head with wider straps and opens no further than stated", () => {
  readObjects(
    {
      halter: AutoMovieArchetypeHalter.part({
        length: 0.6, radius: 0.12, strapWidth: 0.04, strapThickness: 0.006,
        openAngle: 90, massKg: 0.8, material: "nylon",
      }),
    },
    (fixture) => {
      const at = (site: string, open: number = 0): Triple =>
        fixture.site("halter", site, { open }).at;
      near(fixture.weigh("halter").mass, 0.8, "mass");
      assertTriple(at("seat"), [0, 0, 0], "seat at the poll");
      const ring = fixture.port("halter", "leadRing").at;
      assertTriple(ring, [0, 0.65 * 0.6, -0.126], "ring under the noseband");
      assertTriple(at("grip"), [0, 0, -0.126], "crown");
      near(drawn(fixture, "halter", /noseband/)(Y).size, 0.04, "strap width");
      // The crown turns about its buckled end at the right side of the head.
      const open = at("grip", 90);
      near(open[1], 0, "level crown");
      const dx = open[0] + 0.126;
      const dz = open[2] + 0.123;
      near(dx * dx + dz * dz, 0.126 * 0.126 + 0.003 * 0.003, "crown swings");
      near(Math.abs(open[0] + 0.126), 0.003, "a quarter turn");
      assert.throws(() => at("grip", 91), /lies outside/);
      assert.deepEqual(materials(fixture, "halter"), ["nylon", "steel"]);
    },
  );
});

test("a hobble and a lunge whip are made of the stated material and radii", () => {
  withParts(
    {
      hobble: AutoMovieArchetypeHobble.part({ material: "nylon" }),
      whip: AutoMovieArchetypeLungeWhip.part({
        handleRadius: 0.02, stockRadius: 0.008, lashRadius: 0.005, popperRadius: 0.002, material: "wood",
      }),
    },
    (fixture) => {
      assert.deepEqual(materials(fixture, "hobble"), ["nylon", "rope"]);
      assert.deepEqual(materials(fixture, "whip"), ["rope", "wood"]);
      for (const [piece, radius] of [
        [/handle/, 0.02],
        [/stock/, 0.008],
        [/lashUpper/, 0.005],
        [/lashLower/, 0.004],
        [/popper/, 0.002],
      ] as const)
        near(drawn(fixture, "whip", piece)(X).size, 2 * radius, `${piece}`, 0.05 * radius);
    },
  );
});

test("a pack box states its faces, matter, weight, fit and drawing", () => {
  const sizes = { length: 0.45, height: 0.35, thickness: 0.2, kg: 12 };
  const drawing = { type: "bevel", width: 0.4, height: 0.2, depth: 0.3, inset: 0.01 } as const;
  const boxed = AutoMovieArchetypeLoadMount.loadBox({
    ...sizes,
    material: "leather",
    color: "#102046",
    weight: { type: "density", kgPerM3: 500 },
  });
  const shaped = AutoMovieArchetypeLoadMount.loadBox({ ...sizes, drawing });
  const held = AutoMovieArchetypePart.assemble({
    base: "box",
    uses: { box: AutoMovieArchetypePart.use(boxed) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("box", "base") },
    sites: { rest: AutoMovieArchetypePart.ref("box", "rest"), grip: AutoMovieArchetypePart.ref("box", "grip") },
  });
  readObjects({ held }, ({ site }) => {
    for (const [name, y] of [["rest", -1], ["grip", 1]] as const) {
      const { at, out } = site("held", name);
      assertTriple(at, [0, 0.1 * y, 0], name);
      assertTriple(out, [0, y, 0], `${name} faces`);
    }
  });
  withParts(
    { boxed, stock: AutoMovieArchetypeLoadMount.loadBox(sizes), shaped, high: { part: shaped, detail: "high" } },
    (fixture) => {
      near(fixture.weigh("boxed").mass, 500 * 0.45 * 0.35 * 0.2, "by density");
      assert.deepEqual(materials(fixture, "boxed"), ["leather"]);
      assert.deepEqual(tallyPartColors(fixture, "boxed"), { "#102046": 1 });
      assert.deepEqual(materials(fixture, "stock"), ["wood"]);
      near(fixture.weigh("stock").mass, 12, "as measured");
      const { min, max } = fixture.extent("shaped");
      near(max.x - min.x, 0.45, "plain box");
      assert.deepEqual(fixture.extent("high"), fixture.extent("shaped"));
      near(drawn(fixture, "shaped", /./)(X).size, 0.45, "plain surface");
      near(drawn(fixture, "high", /./)(X).size, 0.4, "drawn box");
      assert.deepEqual(fixture.weigh("high"), fixture.weigh("shaped"));
    },
  );
  const mount = (spec: string) =>
    AutoMovieArchetypeLoadMount.part({
      halfSpan: 0.28,
      padLength: 0.55,
      loadFit: { spec: "pack-pin", radius: 0.02, clearance: [0, 0.002] },
      leftLoad: AutoMovieArchetypeLoadMount.loadBox({ ...sizes, fit: { spec, radius: 0.021, clearance: [0, 0.002] } }),
    });
  withParts({ mount: mount("pack-pin") }, (fixture) =>
    assertNear(fixture.weigh("mount").mass, 12, "a load that fits"));
  refusePart(mount("other-pin"), /other-pin/);
});

test("brush, hobble and whip publish their fitted faces at the measured ports", () => {
  const brush = AutoMovieArchetypeGroomingBrush.part({
    model: "specimen", length: 0.18, width: 0.09, bristle: 0.028, backThickness: 0.016, massKg: 0.22,
  });
  const held = AutoMovieArchetypePart.assemble({
    base: "brush",
    uses: { brush: AutoMovieArchetypePart.use(brush) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("brush", "base"), top: AutoMovieArchetypePart.ref("brush", "top") },
    sites: { grip: AutoMovieArchetypePart.ref("brush", "grip"), face: AutoMovieArchetypePart.ref("brush", "face") },
  });
  readObjects({
    brush: held,
    hobble: AutoMovieArchetypeHobble.part({ cannon: 0.035, strap: 0.48, cuffThickness: 0.004 }),
    whip: AutoMovieArchetypeLungeWhip.part({ handle: 0.32, handleRadius: 0.019, shaft: 1.65, stockRadius: 0.008 }),
  }, ({ compiler, site, port, weigh }) => {
    const contact = (id: string, name: string) => {
      const places = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "affordances" },
      ));
      const entry = places.find((item) => item.id === name);
      assert.ok(entry?.surface, id + " " + name);
      const { x, y, z } = entry.frame.translation;
      assertTriple([x, y, z], site(id, name).at, id + " " + name);
      return entry;
    };
    near(weigh("brush").mass, 0.22, "brush");
    for (const [name, end, sign] of [["grip", "top", 1], ["face", "base", -1]] as const) {
      const patch = contact("brush", name).surface;
      assert.ok(patch?.type === "patch");
      assert.equal(patch.outline.length, 4);
      for (const { x, z } of patch.outline) {
        near(Math.abs(x), 0.045, name);
        near(Math.abs(z), 0.09, name);
      }
      const face = site("brush", name);
      assertTriple(face.at, port("brush", end).at, name);
      assertTriple(face.out, [0, sign, 0], name);
    }
    near(site("brush", "grip").at[1] - site("brush", "face").at[1], 0.044, "brush depth");
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const cuff = contact("hobble", side + "Cuff");
      assert.ok(cuff.surface?.type === "patch");
      assert.deepEqual(cuff.holds, { turnY: { type: "open" } });
      for (const { x, z } of cuff.surface.outline) near(Math.hypot(x, z), 0.035, side);
      const centre = site("hobble", side + "Cuff");
      assertTriple(centre.at, [sign * 0.24, 0, 0], side);
      assert.deepEqual(centre, port("hobble", side + "Cannon"));
    }
    const grip = contact("whip", "grip");
    assert.ok(grip.surface?.type === "line");
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    near(grip.surface.radius, 0.019, "grip radius");
    assertTriple(site("whip", "grip").along, Y, "handle axis");
    assertTriple(site("whip", "grip").at, [0, 0.16, 0], "handle midpoint");
    near(grip.surface.points[0]!.x, -0.16, "butt");
    near(grip.surface.points[1]!.x, 0.16, "end");
    const tip = contact("whip", "tip");
    assert.ok(tip.surface?.type === "patch");
    for (const { x, z } of tip.surface.outline) near(Math.hypot(x, z), 0.004, "stock tip");
    for (const lash of [0, 90, 180])
      assertTriple(site("whip", "tip", { lash }).at, [0, 1.65, 0], "fixed keeper");
  });
});
