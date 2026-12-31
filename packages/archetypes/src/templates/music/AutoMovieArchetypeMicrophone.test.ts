import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMicrophone } from "./AutoMovieArchetypeMicrophone";

const FREE = { heightClutch: 90, tiltKnob: 180 } as const;

const CABLE = { stretch: null, bend: 0, twist: 0, damping: 0.5, source: "limp lead test fixture" } as const;

test("lays the handheld microphone part on its grille", () =>
  assertObjectPart(AutoMovieArchetypeMicrophone.part({ kind: "handheld" }), {
    kg: 0.33,
    size: [0.1805, 0.0492, 0.0492],
    tolerance: 1e-4,
  }));

test("holds the handheld microphone part behind the mouth it points to", () =>
  readObjects({ it: AutoMovieArchetypeMicrophone.part({ kind: "handheld" }) }, ({ site }) => {
    const head = site("it", "head");
    assertTriple(head.at, [0.1805, 0.0246, 0], "mouth");
    assertTriple(head.out, [1, 0, 0], "toward the mouth");
    // Half of the 131.3 mm behind the grille.
    assertTriple(site("it", "grip").at, [0.06565, 0.0246, 0], "hand");
  }));

test("weighs a handheld microphone part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeMicrophone.part({ kind: "handheld", length: 0.1805 }), 0.33));

// Feet of 8 mm at 325 mm from the column, two of them 60 degrees from straight behind.
test("stands the boom stand part on its legs and frees its locks", () =>
  assertObjectPart(AutoMovieArchetypeMicrophone.part({ kind: "boomStand" }), {
    kg: 2,
    size: [0.578917, 0.954, 0.9855],
    tolerance: 2e-3,
    bare: ["heightClutch", "tiltKnob"],
    after: { height: { heightClutch: 90 }, tilt: { tiltKnob: 180 } },
  }));

test("weighs a boom stand part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeMicrophone.part({ kind: "boomStand", boom: 0.8 }), 2));

test("tilts the boom of the boom stand part about the height it is raised to", () =>
  readObjects({ it: AutoMovieArchetypeMicrophone.part({ kind: "boomStand" }) }, ({ site }) => {
    assertTriple(site("it", "mount").at, [0, 0.914, 0.8], "level");
    const at = (tilt: number) => site("it", "mount", { ...FREE, height: 0.686, tilt }).at;
    assertTriple(at(60), [0, 1.6 + 0.4 * Math.sqrt(3), 0.4], "up");
    assertTriple(at(-60), [0, 1.6 - 0.4 * Math.sqrt(3), 0.4], "down");
    const held = site("it", "shaftGrip", { ...FREE, height: 0.686, tilt: 60 }).at;
    // Midway from the hub to 10 cm under the lowest top.
    assertTriple(held, [0, 0.532, 0], "the lower tube stays");
  }));

test("binds the tilt of the boom stand part to an angle and refuses a length", () => {
  const source = { type: "estimate", reason: "a stage of the test" } as const;
  const leaned = (unit: "m" | "degrees") =>
    AutoMovieArchetypePart.use(portSites(AutoMovieArchetypeMicrophone.part({ kind: "boomStand", tilt: { dimension: "lean" } })), {
      draw: {
        family: "stage",
        units: { lean: unit },
        bands: { lean: AutoMovieArchetypeDraw.value(unit, 30, source) },
      },
    });
  // Half of the boom's 80 cm above and below its clamp.
  readPart(leaned("degrees"), (stand) => {
    stand.shifts("site:mount", { tiltKnob: 180, tilt: 30 }, [0, 0.4, 0.4 * Math.sqrt(3) - 0.8]);
    stand.refuses({ tiltKnob: 180, tilt: 30.1 });
  });
  refusePart(leaned("m"), /unit degrees, received m/);
});

test("holds the height and the tilt of the boom stand part until their locks are turned", () =>
  readObjects({ it: AutoMovieArchetypeMicrophone.part({ kind: "boomStand" }) }, ({ compiler }) => {
    for (const [lock, free, held] of [
      ["heightClutch", 90, { height: 0.3 }],
      ["tiltKnob", 180, { tilt: 20 }],
    ] as const) {
      const controls: readonly string[] = [lock, ...Object.keys(held)];
      const reader = requireArchetypeFixture(
        compiler.parts.prepare("it", { ports: [], controls }),
      );
      const goes = (turned: number): boolean =>
        reader.pose({ ...held, [lock]: turned }, { [lock]: turned }).success;
      assert.ok(!goes(0), `${lock} shut`);
      assert.ok(!goes(free / 2), `${lock} half turned`);
      assert.ok(goes(free), `${lock} open`);
      reader.close();
    }
  }));

test("refuses a boom stand part that ends lower than it starts", () =>
  assert.throws(() =>
    readObjects(
      { it: AutoMovieArchetypeMicrophone.part({ kind: "boomStand", minHeight: 1.2, maxHeight: 1 }) },
      ({ weigh }) => weigh("it"),
    ),
  ));

test("stands the straight stand part on its base", () =>
  assertObjectPart(AutoMovieArchetypeMicrophone.part({ kind: "straightStand" }), {
    kg: 3.6,
    size: [0.25, 0.91, 0.25],
    tolerance: 1e-4,
    bare: ["heightClutch"],
    after: { height: { heightClutch: 90 } },
  }));

test("weighs a straight stand part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeMicrophone.part({ kind: "straightStand", baseDiameter: 0.25 }), 3.6));

test("puts the boom of a stand part on a round base", () => {
  const part = AutoMovieArchetypeMicrophone.part({ kind: "boomStand", foot: "base" });
  assert.ok("tilt" in (part.controls ?? {}));
  readObjects({ it: part }, ({ site, extent }) => {
    assertTriple(site("it", "mount").at, [0, 0.914, 0.8], "the clip on the boom");
    const { min, max } = extent("it");
    assertTriple([min.x, min.y, min.z], [-0.125, 0, -0.125], "the base behind the boom");
    assertTriple([max.x, 0, 0], [0.125, 0, 0], "no leg beside the base");
  });
});

// The cable hangs 9 cm below a capsule of 18 mm, and the windscreen stands 11.2 mm over it.
test("hangs the lavalier part by its clip", () =>
  assertObjectPart(AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE }), {
    kg: 0.012,
    size: [0.016, 0.1192, 0.0265],
    foot: -0.099,
    tolerance: 1e-4,
  }));

test("weighs a lavalier part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE, cableLength: 0.09 }), 0.012));

test("shuts the lever of the lavalier part on its front jaw", () =>
  readObjects({ it: AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE }) }, ({ site }) => {
    assertTriple(site("it", "lever").at, [0, -0.011, -0.009], "at rest");
    // The lever's lower edge is 5.5 mm under the pin and 6.5 mm behind it, and the front jaw 1 mm
    // before it: atan(6.5 / 5.5) + asin(1 / 8.5147) degrees.
    const open = site("it", "lever", { jaw: 56.50825 });
    assertTriple(open.at, [0, -0.0152067, -0.0008277], "pressed");
    assert.throws(() => site("it", "lever", { jaw: 57 }), "past the front jaw");
  }));

test("a measured lavalier cable hangs from just the capsule end", () => {
  const cable = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "cord fixture" };
  const part = AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable, cableLength: 0.2 });
  const [lead, ...others] = Object.values(partYields(part, "cable"));
  assert.ok(lead && others.length === 0);
  assert.equal(lead.type, "cord");
  assert.deepEqual(lead.matter, cable);
  assert.equal(lead.held.length, 1);
  const [limp] = Object.values(partYields(AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE }), "cable"));
  assert.ok(limp?.type === "cord");
  assert.deepEqual(limp.matter, CABLE);
  assert.equal(limp.held.length, 1);
  readObjects({ part }, ({ site }) => {
    assertTriple(site("part", "cableRoot").at, [0, -0.009, 0.0105], "fixed end");
    assertTriple(site("part", "cableEnd").at, [0, -0.209, 0.0105], "free end");
  });
});

test("a wider clip moves both cable ends with the capsule and preserves the stated mass", () =>
  readObjects({
    mic: AutoMovieArchetypeMicrophone.part({
      kind: "lavalier", cable: CABLE, cableLength: 0.14, cableDiameter: 0.0024,
      clipHeight: 0.028, clipThickness: 0.002, clipWidth: 0.02, jawGap: 0.003,
      mountLength: 0.012, capsuleLength: 0.022, capsuleDiameter: 0.007,
      windscreenDiameter: 0.016, build: { mount: 1.5, bend: 0.2, lever: 0.25, foam: 0.9 }, kg: 0.018,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("mic", "cableRoot").at, [0, -0.011, 0.014], "clamped end");
    assertTriple(site("mic", "cableEnd").at, [0, -0.151, 0.014], "free end");
    assertTriple(site("mic", "wear").at, [0, 0.0056, -0.0015], "jaw opening");
    assertTriple(site("mic", "lever").at, [0, -0.014, -0.012], "back of lever");
    assert.ok(Math.abs(weigh("mic").mass - 0.018) <= 1e-9);
  }));

test("ends the cable of the lavalier part as far down as it is long", () =>
  readObjects(
    {
      short: AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE }),
      long: AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE, cableLength: 0.2 }),
    },
    ({ site }) => {
      for (const [id, y] of [["short", -0.099], ["long", -0.209]] as const) {
        assertTriple(site(id, "cableRoot").at, [0, -0.009, 0.0105], `${id} at the capsule`);
        assertTriple(site(id, "cableEnd").at, [0, y, 0.0105], `${id} at its end`);
      }
    },
  ));

// The band round the grille is 1.12 grille radii wide.
test("stands the desk microphone part on its rubber and bends its neck", () =>
  assertObjectPart(AutoMovieArchetypeMicrophone.part({ kind: "deskStand" }), {
    kg: 0.85,
    size: [0.14, 0.21992, 0.211],
    tolerance: 1e-4,
  }));

test("weighs a desk microphone part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeMicrophone.part({ kind: "deskStand", neckRise: 0.18 }), 0.85));

test("bends the neck of the desk microphone part a quarter turn either way", () =>
  readObjects({ it: AutoMovieArchetypeMicrophone.part({ kind: "deskStand" }) }, ({ site }) => {
    const rest = site("it", "head");
    assertTriple(rest.at, [0, 0.202, 0.141], "at rest");
    assertTriple(rest.out, [0, 0, 1], "to the front");
    // Seven of the eight links turn on the one below.
    assertTriple(site("it", "head", { neck: 90 / 7 }).out, [0, 1, 0], "up");
    assertTriple(site("it", "head", { neck: -90 / 7 }).out, [0, -1, 0], "down");
  }));

test("mutes one of two desk microphone parts whose buttons have one name", () => {
  const seat = (): ReturnType<typeof AutoMovieArchetypeMicrophone.part> =>
    AutoMovieArchetypeMicrophone.part({ kind: "deskStand" });
  const identity = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
  const table = AutoMovieArchetypePart.assemble({
    base: "table",
    uses: {
      table: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: AutoMovieArchetypeLocalFrame.port(identity, "base"),
        left: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([-0.3, 0, 0], [0, 0, 0, 1]), "support"),
        right: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0.3, 0, 0], [0, 0, 0, 1]), "support"),
      })),
      left: AutoMovieArchetypePart.use(seat()),
      right: AutoMovieArchetypePart.use(seat()),
    },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("table", "left"), AutoMovieArchetypePart.ref("left", "base")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("table", "right"), AutoMovieArchetypePart.ref("right", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("table", "base") },
    sites: {
      leftButton: AutoMovieArchetypePart.ref("left", "muteButton"),
      rightButton: AutoMovieArchetypePart.ref("right", "muteButton"),
    },
    controls: {
      leftMute: AutoMovieArchetypePart.ref("left", "muteButton"),
      rightMute: AutoMovieArchetypePart.ref("right", "muteButton"),
    },
  });
  readObjects({ table }, ({ site }) => {
    const pressed = { leftMute: 0.002 };
    assertTriple(site("table", "leftButton", pressed).at, [-0.3, 0.0235, 0.0392], "pressed");
    assertTriple(site("table", "rightButton", pressed).at, [0.3, 0.0255, 0.0392], "its sibling");
  });
});

test("mutes the desk microphone part without moving its head", () =>
  readObjects({ it: AutoMovieArchetypeMicrophone.part({ kind: "deskStand" }) }, ({ site }) => {
    assertTriple(site("it", "muteButton").at, [0, 0.0255, 0.0392], "up");
    assertTriple(site("it", "muteButton", { muteButton: 0.002 }).at, [0, 0.0235, 0.0392], "in");
    assertTriple(site("it", "head", { muteButton: 0.002 }).at, [0, 0.202, 0.141], "head");
  }));

test("a desktop microphone carries its grille and button at separate stated heights", () =>
  readObjects({
    mic: AutoMovieArchetypeMicrophone.part({
      kind: "deskStand", baseHeight: 0.04, baseDiameter: 0.18,
      neckReach: 0.11, neckRise: 0.24, capsuleLength: 0.045, grilleLength: 0.025,
      muteHeight: 0.006, muteTravel: 0.003, muteReach: 0.055, muteDiameter: 0.02,
      build: { bandPlace: 0.25 }, kg: 0.92,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("mic", "head").at, [0, 0.28, 0.18], "front of grille");
    assertTriple(site("mic", "muteButton").at, [0, 0.046, 0.055], "raised");
    assertTriple(site("mic", "muteButton", { muteButton: 0.003 }).at, [0, 0.043, 0.055], "pressed");
    assert.ok(Math.abs(weigh("mic").mass - 0.92) <= 1e-9);
  }));

test("accepts published and specimen size selection on microphone part params", () => {
  const specimen = AutoMovieArchetypeMicrophone.part({ kind: "handheld", size: "specimen", length: 0.2 });
  assert.ok(specimen.type === "assembly");
});

test("reports dimensions belonging only to an unselected microphone kind", () => {
  refusePart(
    AutoMovieArchetypeMicrophone.part({ kind: "lavalier", ...{ baseDiameter: 0.14 } }),
    /Only an option that is not chosen has this measurement\./,
  );
  refusePart(
    AutoMovieArchetypeMicrophone.part({ kind: "deskStand", ...{ length: 0.18 } }),
    /Only an option that is not chosen has this measurement\./,
  );
});
