import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { turnParent } from "../../internal/test/part-changes/turnParent";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";
import { AutoMovieArchetypeMagazine } from "./AutoMovieArchetypeMagazine";
import { AutoMovieArchetypePell } from "./AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";
import { AutoMovieArchetypeStageCasing } from "./AutoMovieArchetypeStageCasing";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";
import { AutoMovieArchetypeWeaponLoop } from "./AutoMovieArchetypeWeaponLoop";
import { AutoMovieArchetypeWeaponRack } from "./AutoMovieArchetypeWeaponRack";

function contact(part: IAutoMoviePart, name: string) {
  const fixture = openPartFixture({ prop: part });
  try {
    const rig = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "prop" }, { type: "statedRig" },
    ));
    const site = rig?.sites?.find(({ id }) => id === name);
    assert.ok(site, name);
    return site;
  } finally {
    fixture.close();
  }
}

test("carries the rack, belt loop, shield and striking grip into a turned frame", () => {
  const frame = { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] } as const;
  const rack = AutoMovieArchetypeWeaponRack.part({ slots: 4, height: 0.72 });
  const loop = AutoMovieArchetypePart.assemble({
    base: "loop",
    uses: { loop: AutoMovieArchetypePart.use(AutoMovieArchetypeWeaponLoop.part({ strapAt: "middle", aperture: 0.05, length: 0.12 })) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("loop", "base") },
    sites: { belt: AutoMovieArchetypePart.ref("loop", "belt"), mount: AutoMovieArchetypePart.ref("loop", "mount") },
  });
  const shield = AutoMovieArchetypeShield.part({ diameter: 0.6, thickness: 0.02, kg: 3 });
  const baton = AutoMovieArchetypePracticeBaton.part({ length: 0.7, diameter: 0.04, gripLength: 0.12, hold: 0.1, sweet: 0.06 });
  readObjects({
    rack, raised: turnParent(rack, frame), loop: turnParent(loop, frame),
    shield: turnParent(shield, frame), baton: turnParent(baton, frame),
  }, ({ site }) => {
    for (const slot of [1, 2, 3, 4])
      for (const name of [`rail${slot}`, `slot${slot}`]) {
        const [x, y, z] = site("rack", name).at;
        assertTriple(site("raised", name).at, [1 + z, 2 + x, 3 + y], name);
      }
    assertTriple(site("loop", "belt").at, [1, 1.975, 3.06], "belt");
    assertTriple(site("loop", "mount").at, [1, 2, 3.12], "mount");
    assertTriple(site("shield", "face").at, [1.01, 2, 3], "shield face");
    assertTriple(site("shield", "grip").at, [0.965, 2, 3], "handle");
    assertTriple(site("shield", "grip").out, [-1, 0, 0], "toward arm");
    assertTriple(site("baton", "face").at, [1.02, 2, 3.64], "blow");
    assertTriple(site("baton", "grip").at, [1, 2, 3.1], "grip");
  });
});

test("keeps the shield handle separate from the weighed board", () => {
  const shield = AutoMovieArchetypeShield.part({
    material: "steel", kg: 7, weight: { type: "measured", kg: 2 },
  });
  assert.equal(contact(shield, "face").material, "steel");
  readPart(shield, ({ weigh }) => assertNear(weigh().mass, 2.06125, "board and wooden bar"));
});

test("raises the rack rail above the slot by the chosen height", () => {
  const rack = AutoMovieArchetypeWeaponRack.part({
    height: 0.72, material: "steel", kg: 5, weight: { type: "measured", kg: 9 },
  });
  for (const name of ["rail1", "slot1"])
    assert.equal(contact(rack, name).material, "steel");
  readObjects({ rack }, ({ site, weigh }) => {
    assertNear(site("rack", "rail1").at[1] - site("rack", "slot1").at[1], 0.72, "rise");
    assertNear(weigh("rack").mass, 9, "overridden mass");
  });
});

test("fits the belt halfway along a longer loop", () => {
  const sizes = { strapAt: "middle", aperture: 0.05, length: 0.12, kg: 0.2, material: "rubber" } as const;
  const loop = AutoMovieArchetypeWeaponLoop.part(sizes);
  const belt = contact(loop, "belt");
  assert.equal(belt.material, "rubber");
  assert.equal(belt.on.type, "link");
  const { x, y, z } = belt.on.frame.position;
  assertTriple([x, y, z], [-0.025, 0.06, 0], "belt");
  readPart(loop, ({ stands, weigh }) => {
    stands("mount", [0, 0.12, 0]);
    assertNear(weigh().mass, 0.2, "stated mass");
  });
  readPart(AutoMovieArchetypeWeaponLoop.part({ ...sizes, weight: { type: "measured", kg: 0.3 } }),
    ({ weigh }) => assertNear(weigh().mass, 0.3, "overridden mass"));
});

test("keeps a chosen baton grip while extending its shaft", () => {
  const baton = AutoMovieArchetypePracticeBaton.part({ length: 0.7, diameter: 0.04, gripLength: 0.12, hold: 0.1, sweet: 0.06 });
  const { surface } = contact(baton, "grip");
  assert.ok(surface?.type === "line");
  assert.deepEqual(surface.points.map(({ x }) => x), [-0.06, 0.06]);
  assert.equal(surface.radius, 0.02);
  readObjects({ baton }, ({ site }) =>
    assertTriple(site("baton", "face").at, [0, 0.64, 0.02], "blow"));
});

test("sets the pell into the ground or braces it on four wider feet", () => {
  readPartPieces(AutoMovieArchetypePell.part({ footing: "ground", buried: 0.38 }), (extent) =>
    assertNear(extent("post").y.low, -0.38, "buried end"));
  const stand = AutoMovieArchetypePell.part({ footSpan: 1.2, footWidth: 0.09, footHeight: 0.06, braceWidth: 0.045 });
  readPartPieces(stand, (extent) => {
    const foot = extent("footFront");
    assertNear(foot.z.high, 0.6, "foot end");
    assertNear(foot.x.size, 0.09, "foot width");
    assertNear(foot.y.high, 0.06, "foot top");
    assertNear(extent("braceFront").x.size, 0.045, "brace width");
    assertNear(extent("footBack").z.low, -0.6, "back foot");
    assertNear(extent("footLeft").x.high, 0.6, "left foot");
    assertNear(extent("footRight").x.low, -0.6, "right foot");
    for (const [name, axis] of [["Left", "z"], ["Right", "z"], ["Back", "x"]] as const) {
      const other = extent(`foot${name}`);
      assertNear(other[axis].size, 0.09, name);
      assertNear(other.y.high, 0.06, name);
      assertNear(extent(`brace${name}`)[axis].size, 0.045, name);
    }
  });
});

test("fits a broader sword blade and a longer hilt to the same shoulder", () => {
  readPartPieces(AutoMovieArchetypeSword.part({ bladeWidth: 0.06, hiltLength: 0.22 }), (extent, points) => {
    assertNear(extent("pommel").y.low, -0.22, "hilt end");
    const shoulder = points("blade").filter(([, y]) => Math.abs(y) < 1e-9).map(([, , z]) => z);
    assertNear(Math.max(...shoulder) - Math.min(...shoulder), 0.06, "guard width of blade");
  }, "high");
});

test.each(["low", "high"] as const)("keeps fitted mouths and tips at %s detail", (detail) => {
  const fixture = openPartFixture({
    arrow: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypeProjectile.part({ pinch: 0.04 })), { detail }),
    lance: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypePolearm.part({ kind: "lance", headLength: 0.277 })), { detail }),
    spear: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypePolearm.part({ model: "walesIron" })), { detail }),
    socket: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypeStageBayonet.part({
      socket: 0.12, blade: 0.45, crank: 0.03, barrelRadius: 0.012, gap: 0.001,
    })), { detail }),
    casing: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypeStageCasing.part({ length: 0.07, neck: 0.009, wall: 0.0005 })), { detail }),
  });
  try {
    assertTriple(fixture.port("arrow", "site:nockGrip").at, [0, 0.04, 0], "pinch");
    assertTriple(fixture.port("arrow", "site:tip").at, [0, 0.7845, 0], "arrow");
    assertTriple(fixture.port("lance", "site:tip").at, [0, 2.76, 0], "lance");
    assertTriple(fixture.port("spear", "site:tip").at, [0, 2.862, 0], "spear");
    assertTriple(fixture.port("socket", "site:grip").at, [0, -0.06, 0], "socket");
    assertTriple(fixture.port("socket", "site:tip").at, [0, 0.45, 0.03], "offset blade");
    assertTriple(fixture.port("casing", "site:mouth").at, [0, 0.07, 0], "case mouth");
    for (const [id, name, radius] of [["socket", "mount", 0.013], ["casing", "mouth", 0.004]] as const) {
      const rig = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "statedRig" },
      ));
      const surface = rig?.sites?.find((entry) => entry.id === name)?.surface;
      assert.ok(surface?.type === "patch");
      assert.equal(surface.outline.length, 24);
      for (const { x, z } of surface.outline) assertNear(Math.hypot(x, z), radius, name);
    }
  } finally {
    fixture.close();
  }
});

test("moves the pinch forward and thickens the fuze on the stage props", () => {
  readObjects({ arrow: AutoMovieArchetypeProjectile.part({ pinch: 0.04 }) }, ({ site }) =>
    assertTriple(site("arrow", "nockGrip").at, [0, 0.04, 0], "pinch"));
  readPartPieces(AutoMovieArchetypeProjectile.part({ kind: "grenade", fuzeRadius: 0.009 }), (extent) =>
    assertNear(extent("fuze").x.size, 0.018, "fuze diameter"));
});

test("moves the balance toward a heavier socket without shifting the head", () => {
  const sizes = {
    length: 1.6, gripLength: 0.25, headLength: 0.4, headMass: 0.5, headWidth: 0.06,
    socketLength: 0.12, neckWidth: 0.024, bladeWidest: 0.2, headThickness: 0.014, pointWidth: 0.002,
  };
  const light = AutoMovieArchetypePolearm.part({ ...sizes, socketShare: 0.2 });
  const heavy = AutoMovieArchetypePolearm.part({ ...sizes, socketShare: 0.6 });
  const { surface } = contact(light, "grip");
  assert.ok(surface?.type === "line");
  assert.deepEqual(surface.points.map(({ x }) => x), [-0.125, 0.125]);
  readObjects({ light, heavy }, ({ weigh, site }) => {
    assertNear(weigh("light").mass, weigh("heavy").mass, "same overall mass");
    assert.ok(weigh("heavy").centre[1] < weigh("light").centre[1]);
    for (const name of ["light", "heavy"])
      assertTriple(site(name, "tip").at, [0, 2, 0], name);
  });
  readPartPieces(light, (extent, points) => {
    assertNear(extent("head").x.size, 0.014, "rib");
    assertNear(extent("socket").y.size, 0.12, "socket");
    const blade = points("head");
    for (const [at, half] of [[1.72, 0.012], [1.8, 0.03], [2, 0.001]] as const)
      assert.ok(blade.some(([, y, z]) =>
        Math.abs(at - y) <= 1e-9 && Math.abs(z - half) <= 1e-9,
      ), `section at ${at}`);
  });
});

test("splits a bow's stated mass between a fixed riser and longer limbs", () => {
  const long = AutoMovieArchetypeBow.part({ length: 2, material: "plastic", kg: 1.4 });
  assert.equal(contact(long, "grip").material, "plastic");
  const weighed = AutoMovieArchetypeBow.part({ partWeight: { type: "measured", kg: 0.5 }, totalKg: 1.2 });
  readObjects({ long, weighed }, ({ compiler, weigh, extent }) => {
    assertNear(weigh("long").mass, 1.4, "long bow");
    assertNear(extent("long").max.y, 1, "upper limb");
    assertNear(extent("long").min.y, -1, "lower limb");
    assertNear(weigh("weighed").mass, 1.2, "mass budget");
    const masses = requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "weighed" }, { type: "masses" },
    ));
    const riser = Object.entries(masses).filter(([id]) => id.includes("riser"));
    assert.equal(riser.length, 1);
    assertNear(riser[0]![1], 0.5, "measured riser");
  });
});

test("mirrors the thumb pivot and respects the four armour travel limits", () => {
  const hand = AutoMovieArchetypeArmour.part({
    kind: "gauntlet", side: "right", width: 0.18, height: 0.2, depth: 0.12,
    fingerBend: 42, thumbBend: 27, material: "leather", kg: 0.4, totalKg: 0.7,
  });
  assert.equal(contact(hand, "wear").material, "leather");
  readObjects({ hand }, ({ port, weigh }) => {
    assertNear(weigh("hand").mass, 0.7, "gauntlet");
    assertTriple(port("hand", "joint:thumb").at, [0.09, 0, 0.03], "right thumb");
    assertTriple(port("hand", "base").at, [0, -0.1, 0], "base");
  });
  for (const [part, name, limit] of [
    [hand, "fingers", 42], [hand, "thumb", 27],
    [AutoMovieArchetypeArmour.part({ kind: "closedHelmet", visorLift: 54 }), "visor", 54],
    [AutoMovieArchetypeArmour.part({ kind: "greave", openTravel: 65 }), "open", 65],
  ] as const)
    readPart(part, ({ port, refuses }) => {
      assert.deepEqual(port("base", { [name]: limit }), port("base"));
      refuses({ [name]: limit + 1 });
    });
});

test("uses the selected helmet drawing independently of its weighed shell", () => {
  const helmet = AutoMovieArchetypeArmour.part({
    kg: 3, weight: { type: "measured", kg: 1.5 },
    drawing: { type: "revolve", profile: [{ x: 0, y: -0.14 }, { x: 0.11, y: -0.14 }, { x: 0, y: 0.14 }] },
  });
  readPart(helmet, ({ weigh }) => assertNear(weigh().mass, 1.5, "shell"));
  readPartPieces(helmet, (extent, points) => {
    assertNear(extent("shell").x.size, 0.24, "solid");
    assertNear(Math.max(...points("shell").map(([x, , z]) => Math.hypot(x, z))), 0.11, "drawing");
  }, "high");
});

test("fits the magazine follower and display round within a bent shell", () => {
  const sizes = {
    loaded: true, length: 0.204, width: 0.036, depth: 0.06, wall: 0.002,
    basePlate: 0.008, flange: 0.003, curve: 0.01, upperCurve: 0.004,
    lip: 0.006, lipLength: 0.024, front: 0.014, follower: 0.005, followerDrop: 0.004,
    roundDiameter: 0.012, roundLength: 0.04, noseLength: 0.01, tipDiameter: 0.004,
    build: { nose: { along: 0.6, closed: 0.5 } },
  } as const;
  const mag = AutoMovieArchetypeMagazine.part(sizes);
  readObjects({ empty: AutoMovieArchetypeMagazine.part({ ...sizes, loaded: false }) }, ({ site }) =>
    assertTriple(site("empty", "follower").at, [0, 0.198, -0.00484], "empty follower"));
  for (const tipDiameter of [0.004, 0.006])
    readPartPieces(AutoMovieArchetypeMagazine.part({ ...sizes, tipDiameter }), (_, points) => {
      const tip = points("round").filter(([, , z]) => Math.abs(z - 0.01264) <= 1e-9);
      const radius = Math.max(...tip.map(([x, y]) => Math.hypot(x, y - 0.192)));
      assertNear(radius, tipDiameter / 2, "nose end");
    }, "high");
  readObjects({ mag }, ({ site }) => {
    assertTriple(site("mag", "feed").at, [0, 0.204, -0.005], "feed");
    assertTriple(site("mag", "grip").at, [0, 0.102, -0.001], "bend");
    assertTriple(site("mag", "follower").at, [0, 0.186, -0.00436], "seat");
  });
  readPartPieces(mag, (extent, points) => {
    const foot = extent("basePlate");
    assertTriple([foot.x.size, foot.y.size, foot.z.size], [0.036, 0.008, 0.05], "foot");
    assertNear(extent("leftLip").x.size, 0.008, "lip");
    assertNear(extent("leftWall").y.size, 0.014, "front");
    assertNear(extent("follower").y.size, 0.005, "follower thickness");
    assertNear(extent("follower").x.size, 0.026, "inside width");
    // The display round starts at the back wall. Its nose is half closed 36 mm from there.
    const nose = points("round").filter(([, , z]) => Math.abs(z - 0.00864) <= 1e-9);
    assert.ok(nose.some(([x, y]) => Math.abs(Math.hypot(x, y - 0.192) - 0.004) <= 1e-9));
  }, "high");
});

test("keeps the stage blade offset from a thicker, longer socket", () => {
  const prop = AutoMovieArchetypeStageBayonet.part({
    socket: 0.12, crank: 0.03, crankHeight: 0.016, width: 0.024, back: 0.004, ridge: 0.007,
    barrelRadius: 0.012, wall: 0.002, gap: 0.001, slot: 0.008, slotEnd: 0.03,
  });
  readPartPieces(prop, (extent, points) => {
    const blade = extent("blade");
    assertNear(blade.x.size, 0.024, "blade width");
    assertNear(blade.z.low, 0.026, "back");
    assertNear(blade.z.high, 0.037, "ridge");
    assertNear(extent("crank").y.size, 0.016, "neck");
    assertNear(extent("crank").z.low, 0.015, "neck sits on socket");
    const cut = extent("socket-slotted");
    assertNear(cut.y.low, -0.12, "socket mouth");
    assertNear(cut.y.high, -0.03, "slot end");
    const lip = points("socket-slotted").filter(([, , z]) => z < -0.012);
    assertNear(Math.min(...lip.map(([x]) => Math.abs(x))), 0.004, "half slot");
  });
});

test("shows the rim, groove, shoulder and open neck of an empty stage case", () => {
  const casing = AutoMovieArchetypeStageCasing.part({
    diameter: 0.014, lip: 0.002, head: 0.007, groove: 0.01, grooveLength: 0.001,
    base: 0.013, shoulder: 0.012, neck: 0.009, wall: 0.0005,
    length: 0.07, shoulderLength: 0.005, neckLength: 0.01,
  });
  readPartPieces(casing, (extent, points) => {
    assertNear(extent("rim").x.size, 0.014, "rim diameter");
    assertNear(extent("rim").y.high, 0.002, "lip");
    assertNear(extent("head").y.high, 0.007, "head");
    for (const [piece, y, radius] of [
      ["head", 0.003, 0.005], ["head", 0.004, 0.0065], ["body", 0.055, 0.006],
      ["body", 0.06, 0.0045], ["body", 0.07, 0.004],
    ] as const)
      assert.ok(points(piece).some(([x, h, z]) =>
        Math.abs(h - y) <= 1e-9 && Math.abs(Math.hypot(x, z) - radius) <= 1e-9,
      ), `${piece} at ${y} m`);
  });
});
