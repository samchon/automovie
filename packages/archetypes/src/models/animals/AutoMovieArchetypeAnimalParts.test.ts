import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertAuthoredCount } from "../../internal/test/archetypes/assertAuthoredCount";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrab } from "./aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish } from "./aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeJellyfish } from "./aquatic/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeSquid } from "./aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeBird } from "./wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFrog } from "./wildlife/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeInsect } from "./wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeMyriapod } from "./wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeNematode } from "./wildlife/AutoMovieArchetypeNematode";
import { AutoMovieArchetypeSnake } from "./wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeSpider } from "./wildlife/AutoMovieArchetypeSpider";

for (const [name, make, target] of [
  ["bird", AutoMovieArchetypeBird.part, "trunk"],
  ["frog", AutoMovieArchetypeFrog.part, "trunk"],
  ["insect", AutoMovieArchetypeInsect.part, "thorax"],
  ["spider", AutoMovieArchetypeSpider.part, "foreBody"],
  ["myriapod", AutoMovieArchetypeMyriapod.part, "head"],
  ["nematode", AutoMovieArchetypeNematode.part, "link1"],
  ["snake", AutoMovieArchetypeSnake.part, "head"],
  ["crab", AutoMovieArchetypeCrab.part, "shell"],
  ["fish", AutoMovieArchetypeFish.part, "body1"],
] as const)
  test(`the ${name} carries its authored material and draws only the ${target} differently`, () => {
    const part = (inset: number, material = "rubber") => make({
      massKg: 0.125, material,
      drawing: { type: "bevel", width: 0.012, height: 0.008, depth: 0.016, inset },
    });
    const fixture = openPartFixture({
      plain: part(0.001),
      low: { part: part(0.002), detail: "low" },
      small: { part: part(0.001), detail: "high" },
      large: { part: part(0.002), detail: "high" },
      wood: part(0.001, "wood"),
    });
    try {
      const { compiler } = fixture;
      const physical = (id: string) => {
        const ref = { type: "reference", target: "part-model", id } as const;
        return {
          solids: requireArchetypeFixture(compiler.model.product(ref, { type: "solids" })),
          joints: requireArchetypeFixture(compiler.model.product(ref, { type: "joints" })),
          sites: requireArchetypeFixture(compiler.model.product(ref, { type: "affordances" })),
          properties: requireArchetypeFixture(compiler.model.product(ref, { type: "properties" })),
        };
      };
      const before = physical("plain");
      assertNear(before.properties!.mass, 0.125, name);
      for (const id of ["low", "small", "large"]) assert.deepEqual(physical(id), before);
      const wood = physical("wood");
      const materials = (state: typeof before) => Object.values(state.solids).flat().map((s) => s.material);
      const original = materials(before);
      assert.ok(original.includes("rubber"));
      assert.deepEqual(materials(wood), original.map((id) => id === "rubber" ? "wood" : id));
      const appearance = (id: string) => requireArchetypeFixture(compiler.parts.appearance(id)).parts;
      assert.deepEqual(appearance("plain"), appearance("low"));
      const small = appearance("small");
      const large = appearance("large");
      assert.equal(large.length, small.length);
      const changes: string[] = [];
      for (const [index, piece] of small.entries()) {
        const other = large[index]!;
        assert.equal(other.id, piece.id);
        assert.deepEqual(other.transform, piece.transform);
        if (!isDeepStrictEqual(other.geometry, piece.geometry)) changes.push(piece.id.split(":").at(-1)!);
      }
      assert.deepEqual(changes, [target]);
    } finally {
      fixture.close();
    }
  });

test("the snake and nematode preserve each station radius and the full tail reach", () => {
  const fixture = openPartFixture({
    snake: AutoMovieArchetypeSnake.part({ length: 0.9, headRadius: 0.025, radii: [0.018, 0.02, 0.014, 0.006], massKg: 0.4 }),
    worm: AutoMovieArchetypeNematode.part({ length: 0.18, diameter: 0.008, taper: [0.5, 1, 0.25], massKg: 0.003 }),
  });
  try {
    for (const [id, length, kg, links, radii] of [
      ["snake", 0.9, 0.4, ["head", "body1", "body2"], [0.025, 0.02, 0.014, 0.006]],
      ["worm", 0.18, 0.003, ["link1", "link2", "link3"], [0.002, 0.004, 0.001, 0.001]],
    ] as const) {
      assertTriple(fixture.port(id, "tail").at, [0, 0, -length], id);
      assertNear(fixture.weigh(id).mass, kg, id);
      const publication = requireArchetypeFixture(fixture.compiler.model.compile({ target: "part-model", id }));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }));
      for (const [i, link] of links.entries()) {
        const piece = publication.model.parts.find(({ name }) => name === link);
        assert.ok(piece, link);
        const { positions } = requireArchetypeFixture(reader.read({ type: "mesh", part: piece.id, state: {} })).mesh;
        for (const station of [i, i + 1]) {
          const z = -length * station / 3;
          let radius = 0;
          for (let j = 0; j < positions.length; j += 3)
            if (Math.abs(positions[j + 2]! - z) < 1e-9)
              radius = Math.max(radius, Math.abs(positions[j]!));
          assertNear(radius, radii[station]!, link);
        }
      }
    }
  } finally {
    fixture.close();
  }
});

test("a moving, turned crab mount carries the palm and sole through local joint travel", () => {
  const crab = AutoMovieArchetypeCrab.part({ width: 0.12, legPairs: 3 });
  const mounted = (socket: string) => AutoMovieArchetypePart.assemble({
    base: "holder",
    uses: {
      holder: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        above: {
          accepts: "support",
          frame: { type: "turns", xyz: [1, 2, 3], turns: [{ axis: "y", degrees: 90 }] },
        },
      })),
      animal: AutoMovieArchetypePart.use(crab),
    },
    joins: { lift: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("holder", socket), AutoMovieArchetypePart.ref("animal", "base"), [0, 0.2]) },
    controls: {
      lift: { joint: "lift" },
      elbow: AutoMovieArchetypePart.ref("animal", "leftClawJoint2"),
      knee: AutoMovieArchetypePart.ref("animal", "rightLeg3Joint2"),
    },
    sites: {
      palm: AutoMovieArchetypePart.ref("animal", "leftClawTip"),
      sole: AutoMovieArchetypePart.ref("animal", "rightLeg3"),
    },
  });
  readObjects({ crab, carried: mounted("above") }, ({ site }) => {
    for (const [lift, elbow, knee] of [[0, -60, -85], [0.1, 0, -30], [0.2, 60, 25]] as const) {
      for (const [name, local] of [["palm", "leftClawTip"], ["sole", "rightLeg3"]] as const) {
        const own = site("crab", local, { leftClawJoint2: elbow, rightLeg3Joint2: knee });
        const placed = site("carried", name, { lift, elbow, knee });
        const [x, y, z] = own.at;
        const [i, j, k] = own.out;
        assertTriple(placed.at, [1 + z, 2 + lift + y, 3 - x], name);
        assertTriple(placed.out, [k, j, -i], name);
      }
    }
  });
  const broken = openPartFixture({ broken: mounted("missingSocket") });
  try {
    const result = broken.compiler.model.compile({ target: "part-model", id: "broken" });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ segments, reason, value }) =>
      segments.includes("lift") && (value === "missingSocket" || reason.includes("missingSocket"))));
  } finally {
    broken.close();
  }
});

test("the crab spaces three pairs of walking legs along the shell and limits both hinges", () => {
  readPart(AutoMovieArchetypeCrab.part({ width: 0.12, legPairs: 3 }), (crab) => {
    crab.omits("leftLeg4Joint1", "leftLeg4Joint2", "rightLeg4Joint1", "rightLeg4Joint2");
    assert.equal(crab.sites().filter((name) => name.includes("Leg")).length, 6);
    for (const side of ["left", "right"])
      for (const [index, z] of [0.03, 0, -0.03].entries()) {
        const foot = side + "Leg" + (index + 1);
        assertNear(crab.port(foot).at[2], z, foot);
        for (const [joint, low, high] of [["Joint1", -45, 45], ["Joint2", -85, 25]] as const) {
          for (const angle of [low, (low + high) / 2, high]) crab.port(foot, { [foot + joint]: angle });
          crab.refuses({ [foot + joint]: low - 1 }, { [foot + joint]: high + 1 });
        }
      }
  });
});

test("the fish carries its paired fins and tail beyond the stated body sections", () => {
  const fixture = openPartFixture({ fish: AutoMovieArchetypeFish.part({
    length: 0.36, peduncle: 0.27, caudalSpread: 0.06, dorsalHeight: 0.04,
    pectoralLength: 0.03, finThickness: 0.003, finBeat: 25,
    sections: [0.03, 0.04, 0.02, 0.01].map((width) => ({ width, depth: width * 2 })),
  }) });
  try {
    const parts = requireArchetypeFixture(fixture.compiler.parts.appearance("fish")).parts;
    const size = (name: string) => {
      const pieces = parts.filter(({ id }) => id.split(":").at(-1) === name);
      assert.ok(pieces.length, name);
      const { min, max } = AutoMovieGeometryModel.restExtent(pieces);
      return [max.x - min.x, max.y - min.y, max.z - min.z] as const;
    };
    assertTriple(size("caudal"), [0.003, 0.06, 0.09], "tail");
    assertTriple(size("dorsal"), [0.003, 0.04, 0.135], "dorsal fin");
    assertTriple(fixture.port("fish", "tailTip").at, [0, 0, -0.36], "tail tip");
    assert.deepEqual(fixture.sites("fish"), ["rest"]);
    for (const name of ["leftPectoral", "rightPectoral"]) {
      assertTriple(size(name), [0.03, 0.003, 0.018], name);
      for (const angle of [-25, 0, 25])
        assertNear(fixture.port("fish", name + "Tip", { [name]: angle }).at[2], -0.09, name);
    }
  } finally {
    fixture.close();
  }
});

test("the crab top and fish belly publish contacts at the measured surfaces", () => {
  const crab = AutoMovieArchetypeCrab.part({ width: 0.12, legPairs: 3 });
  const fish = AutoMovieArchetypeFish.part({
    length: 0.36, peduncle: 0.27,
    sections: [0.03, 0.04, 0.02, 0.01].map((width) => ({ width, depth: width * 2 })),
  });
  readObjects({ crab, fish }, ({ compiler, site }) => {
    const surface = (id: string, name: string) => {
      const sites = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id },
        { type: "affordances" },
      ));
      return sites.find((entry) => entry.id === name)?.surface;
    };
    assertTriple(site("crab", "top").at, [0, 0.0624, 0], "shell roof");
    assertTriple(site("crab", "top").out, [0, 1, 0], "out of the roof");
    const top = surface("crab", "top");
    assert.ok(top?.type === "patch");
    assert.equal(top.outline.length, 4);
    for (const { x, z } of top.outline) {
      assertNear(Math.abs(x), 0.06, "shell half width");
      assertNear(Math.abs(z), 0.0456, "shell half length");
    }
    assertTriple(site("fish", "rest").at, [0, -0.03, -0.045], "first link");
    assertTriple(site("fish", "rest").out, [0, -1, 0], "below the belly");
    assertTriple(site("fish", "rest").along, [0, 0, -1], "toward the tail");
    const rest = surface("fish", "rest");
    assert.ok(rest?.type === "line");
    assertNear(rest.radius, 0.03, "belly radius");
    assert.equal(rest.points.length, 2);
    const [a, b] = rest.points;
    assertNear(Math.hypot(a!.x - b!.x, a!.y - b!.y, a!.z - b!.z), 0.09, "belly span");
  });
});

test("each crab palm exposes its own end face while all three hinges move", () => {
  const crab = AutoMovieArchetypeCrab.part({ width: 0.12, legPairs: 3 });
  readObjects({ crab }, ({ compiler, site, port }) => {
    const contacts = requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "crab" }, { type: "affordances" },
    ));
    for (const side of ["left", "right"]) {
      for (const pair of [1, 2, 3]) {
        const foot = side + "Leg" + pair;
        const contact = contacts.find(({ id }) => id === foot);
        assert.deepEqual(contact?.holds, { turnY: { type: "open" } }, foot);
        assert.ok(contact?.surface?.type === "patch" && contact.surface.outline.length > 0, foot);
        for (const { x, z } of contact.surface.outline)
          assertNear(Math.hypot(x, z), 0.00495, foot + " pad radius");
      }
      const tip = side + "ClawTip";
      const face = contacts.find(({ id }) => id === tip)?.surface;
      assert.ok(face?.type === "patch");
      assert.equal(face.outline.length, 4);
      for (const { x, z } of face.outline) {
        assertNear(Math.abs(x), 0.009, "palm half width");
        assertNear(Math.abs(z), 0.0072, "palm half depth");
      }
      assertTriple(site("crab", tip).at, [side === "left" ? 0.048 : -0.048, 0.0432, 0.126], tip);
      assertTriple(site("crab", tip).out, [0, 0, 1], tip);
      for (const [index, low, high] of [[1, -45, 45], [2, -60, 60], [3, 0, 50]] as const) {
        const joint = side + "ClawJoint" + index;
        for (const angle of [low, (low + high) / 2, high]) {
          const pose = { [joint]: angle };
          const end = site("crab", tip, pose);
          assert.deepEqual(end, port("crab", tip, pose));
          const radians = angle * Math.PI / 180;
          const x = side === "left" ? 0.048 : -0.048;
          if (index === 3) {
            assert.deepEqual(end, site("crab", tip));
            // The 29.4 mm finger swings on a pin 10.8 mm below the palm axis.
            const finger = port("crab", side + "FingerTip", pose);
            assertTriple(finger.at, [
              x, 0.0324 - 0.0294 * Math.sin(radians), 0.1134 + 0.0294 * Math.cos(radians),
            ], joint);
            assertTriple(finger.out, [0, -Math.sin(radians), Math.cos(radians)], joint);
          } else {
            // Each of the two straight links is 42 mm long. Only the first
            // hinge turns both of them about the front of the shell.
            const reach = index === 1 ? 0.084 : 0.042;
            assertTriple(end.at, [
              x, 0.0432 - reach * Math.sin(radians), 0.126 - reach + reach * Math.cos(radians),
            ], joint);
            assertTriple(end.out, [0, -Math.sin(radians), Math.cos(radians)], joint);
          }
        }
        readPart(crab, (part) => part.refuses({ [joint]: low - 1 }, { [joint]: high + 1 }));
      }
    }
  });
});

test("a drawn crab width reaches the claw, toes and shell of a three-pair animal", () => {
  const fixture = openPartFixture({
    small: AutoMovieArchetypePart.use(AutoMovieArchetypeCrab.part({ width: { dimension: "width" }, legPairs: 3 }), {
      draw: { family: "shell", units: { width: "m" }, fixed: { width: 0.12 } },
    }),
    large: AutoMovieArchetypePart.use(AutoMovieArchetypeCrab.part({ width: { dimension: "width" }, legPairs: 3 }), {
      draw: { family: "shell", units: { width: "m" }, fixed: { width: 0.18 } },
    }),
  });
  try {
    for (const [id, reach, station] of [["small", 0.126, 0.03], ["large", 0.189, 0.045]] as const) {
      assertNear(fixture.weigh(id).mass, 0.15, id);
      assertNear(fixture.port(id, "leftClawTip").at[2], reach, id);
      assertNear(fixture.port(id, "rightLeg1").at[2], station, id);
      assertNear(fixture.port(id, "leftLeg3").at[2], -station, id);
      assert.equal(fixture.sites(id).length, 9);
    }
  } finally {
    fixture.close();
  }
});

test("a crab reports an impossible leg count without substituting a walking pair", () => {
  assertAuthoredCount({
    part: (legPairs) => AutoMovieArchetypeCrab.part({ legPairs }),
    input: "legPairs", least: 1, built: (count) => 6 * count,
    group: /Leg\d/, named: /Leg\d/, kg: 0.15,
  });
});

test("each walking pad meets the floor below its mounting port and follows the moving foot", () => {
  readObjects({
    crab: AutoMovieArchetypeCrab.part({ legPairs: 3 }),
    bird: AutoMovieArchetypeBird.part(),
    frog: AutoMovieArchetypeFrog.part(),
    insect: AutoMovieArchetypeInsect.part({ legPairs: 2, wingPairs: 0 }),
    spider: AutoMovieArchetypeSpider.part({ legPairs: 3 }),
    myriapod: AutoMovieArchetypeMyriapod.part({ segments: 4 }),
  }, ({ site, port, sites }) => {
    for (const [id, feet] of [
      ["bird", ["Foot"]],
      ["frog", ["Fore", "Hind"]],
      ["crab", ["Leg1", "Leg2", "Leg3"]],
      ["insect", ["Leg1", "Leg2"]],
      ["spider", ["Leg1", "Leg2", "Leg3"]],
      ["myriapod", ["Foot2", "Foot3", "Foot4"]],
    ] as const) {
      const soles = feet.flatMap((foot) => ["left" + foot, "right" + foot]);
      assert.deepEqual(sites(id).filter((name) => soles.includes(name)).sort(), soles.sort());
      for (const name of soles) {
        const pad = site(id, name);
        assertTriple(pad.at, port(id, name).at, id + name);
        assertNear(pad.at[1], 0, id + name);
        assertTriple(pad.out, [0, -1, 0], id + name);
      }
    }
    const bent = { leftLeg1Joint2: -30 };
    const lifted = port("crab", "leftLeg1", bent);
    const [x, y, z] = lifted.out;
    const sole = site("crab", "leftLeg1", bent);
    assert.notDeepEqual(sole.at, site("crab", "leftLeg1").at);
    assertTriple(sole.at, lifted.at, "moving sole");
    assertTriple(sole.out, [-x, -y, -z], "facing away from the pad");
  });
});

test("each tapered link publishes a belly span running aft on its own segment", () => {
  readObjects({
    snake: AutoMovieArchetypeSnake.part({ length: 0.9, radii: [0.018, 0.02, 0.014, 0.006] }),
    worm: AutoMovieArchetypeNematode.part({ length: 0.18, diameter: 0.008, taper: [0.5, 1, 0.25] }),
  }, ({ site, sites }) => {
    for (const [id, pitch, names, radii] of [
      ["snake", 0.3, ["headRest", "body1Rest", "body2Rest"], [0.018, 0.02, 0.014]],
      ["worm", 0.06, ["link1Rest", "link2Rest", "link3Rest"], [0.002, 0.004, 0.001]],
    ] as const) {
      assert.deepEqual([...sites(id)].sort(), [...names].sort());
      for (const [index, name] of names.entries()) {
        const rest = site(id, name);
        assertTriple(rest.at, [0, -radii[index]!, -(index + 0.5) * pitch], name);
        assertTriple(rest.out, [0, -1, 0], name);
        assertTriple(rest.along, [0, 0, -1], name);
      }
    }
  });
});

test("incomplete animal sections report their count and never invent a segment", () => {
  const fixture = openPartFixture({
    fish: AutoMovieArchetypeFish.part({ sections: AutoMovieArchetypeFish.REFERENCE.sections.slice(0, 1) }),
    snake: AutoMovieArchetypeSnake.part({ radii: [0.01] }),
    nematode: AutoMovieArchetypeNematode.part({ taper: [] }),
  });
  try {
    for (const [id, field, count] of [
      ["fish", "sections", 1], ["snake", "radii", 1], ["nematode", "taper", 0],
    ] as const) {
      const result = fixture.compiler.model.compile({ target: "part-model", id });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.filter(({ path }) => path.endsWith("." + field)).map(({ value }) => value), [count]);
      assert.deepEqual(result.value?.model.parts ?? [], []);
      assert.deepEqual(result.value?.model.affordances ?? [], []);
    }
  } finally {
    fixture.close();
  }
});

test("incomplete body profiles have a count finding and no invented skeleton", () => {
  for (const [field, count, declaration] of [
    ["sections", 2, AutoMovieArchetypeFish.create({ ...AutoMovieArchetypeFish.REFERENCE, sections: AutoMovieArchetypeFish.REFERENCE.sections.slice(0, 2) })],
    ["stations", 1, AutoMovieArchetypeSnake.create({ ...AutoMovieArchetypeSnake.REFERENCE, radii: [0.01] })],
    ["links", 0, AutoMovieArchetypeNematode.create({ ...AutoMovieArchetypeNematode.REFERENCE, build: { taper: [] } })],
    ["segments", 1.5, AutoMovieArchetypeMyriapod.create({ ...AutoMovieArchetypeMyriapod.REFERENCE, build: { segments: 1.5 } })],
    ["mantleStations", 0, AutoMovieArchetypeSquid.create({ ...AutoMovieArchetypeSquid.REFERENCE, build: { mantle: [] } })],
  ] as const) {
    assert.deepEqual(declaration.parts, [], field);
    assert.equal(declaration.physics, null, field);
    const result = archetypeFamilyCompiler.model.compile(declaration);
    assert.ok(!result.success, field);
    assert.ok(result.errors.some(({ segments, value }) => segments.includes(field) && value === count), field);
    assert.deepEqual(result.value?.model.parts ?? [], [], field);
    assert.deepEqual(result.value?.model.affordances ?? [], [], field);
  }
});

test("removing the arms leaves the tentacles free to bend", () => {
  readPart(AutoMovieArchetypeSquid.part({ arms: 0, tentacleLength: 0.4 }), (squid) => {
    squid.omits("arm1", "arm8");
    assertNear(squid.port("leftTentacleTip").at[2], -0.454, "straight tentacle");
    assertNear(squid.port("leftTentacleTip", { leftTentacle: 90 }).at[2], -0.054, "turned tentacle");
  });
  readPart(AutoMovieArchetypeJellyfish.part({ arms: 0, tentacleLinks: 2, tentacleLength: 0.4 }), (jelly) => {
    jelly.omits("arm1", "arm1Link2", "tentacle1Link3");
    assertNear(jelly.port("tentacle1Tip").at[2], -0.4, "straight strand");
    const bent = { tentacle1Link2: 90 };
    assertNear(jelly.port("tentacle1Tip", bent).at[2], -0.2, "bent strand");
    assertNear(jelly.port("tentacle2Tip", bent).at[2], -0.4, "independent neighbour");
  });
});

test("invalid limb counts preserve the other rows and omit every dependent joint", () => {
  for (const [field, count, declaration, absent, present] of [
    ["arms", 2.5, AutoMovieArchetypeSquid.create({ ...AutoMovieArchetypeSquid.REFERENCE, build: { arms: 2.5 } }), /^arm/, "leftTentacle"],
    ["tentacleLinks", 0, AutoMovieArchetypeSquid.create({ ...AutoMovieArchetypeSquid.REFERENCE, build: { tentacleLinks: 0 } }), /Tentacle/, "arm1"],
    ["tentacles", 1.5, AutoMovieArchetypeJellyfish.create({ ...AutoMovieArchetypeJellyfish.REFERENCE, build: { tentacles: 1.5 } }), /^(margin|tentacle)/, "arm1"],
    ["armLinks", 0, AutoMovieArchetypeJellyfish.create({ ...AutoMovieArchetypeJellyfish.REFERENCE, build: { armLinks: 0 } }), /^arm/, "tentacle1"],
    ["legless", 5, AutoMovieArchetypeMyriapod.create({ ...AutoMovieArchetypeMyriapod.REFERENCE, build: { segments: 4, legless: 5 } }), /Leg/, "segment2"],
  ] as const) {
    const result = archetypeFamilyCompiler.model.compile(declaration);
    assert.ok(!result.success, field);
    assert.ok(result.errors.some(({ segments, value }) => segments.includes(field) && value === count), field);
    assert.ok(result.value, field);
    const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(result.value, {
      tables: ["pose"], sites: [],
    }));
    const ids = reader.joints.map(({ id }) => id);
    assert.ok(ids.includes(present), field);
    assert.ok(!ids.some((id) => absent.test(id)), field);
    assert.ok(!result.value.model.affordances.some(({ id }) => absent.test(id)), field);
  }
});
