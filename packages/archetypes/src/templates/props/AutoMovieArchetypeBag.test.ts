import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBag } from "./AutoMovieArchetypeBag";

test("holds measured bag walls at their seams and webbing by both ends", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 35 }, source: "panel test" };
  const cord = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "strap test" };
  assertObjectPart(AutoMovieArchetypeBag.part({ kind: "duffel", sheet, cord }), {
    kg: 1.62,
    size: [0.635, 0.433, 0.355],
    tolerance: 1e-3,
  });
  const rigid = AutoMovieGeometryModel.assemblePart({
    id: "case",
    root: { part: AutoMovieArchetypeBag.part({ kind: "suitcase" }) },
  });
  assert.ok(rigid.success, JSON.stringify(rigid.success ? null : rigid.errors));
  assert.deepEqual(Object.values(rigid.value.model.yields), []);
  for (const [kind, walls, loops] of [
    ["tote", 4, 2],
    ["backpack", 6, 3],
    ["duffel", 4, 1],
    ["handbag", 4, 1],
    ["suitcase", 6, 2],
  ] as const) {
    const part = AutoMovieArchetypeBag.part({ kind, sheet, cord, hoist: kind === "suitcase" });
    const result = AutoMovieGeometryModel.assemblePart({ id: kind, root: { part } });
    assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
    const yields = Object.values(result.value.model.yields);
    assert.equal(yields.filter((item) => item.type === "sheet").length, walls, kind);
    // The cells of a single length of webbing share its two fixed joins.
    const cords = yields.filter((item) => item.type === "cord");
    assert.equal(new Set(cords.map((item) => item.held.join("/"))).size, loops, kind);
    for (const item of yields) {
      if (item.type === "sheet") {
        assert.equal(item.along, "y");
        assert.deepEqual(item.fabric, sheet.fabric);
        assert.equal(item.source, sheet.source);
        assert.equal(new Set(item.held).size, 4);
      } else {
        assert.equal(item.type, "cord");
        assert.deepEqual(item.matter, cord);
        assert.equal(new Set(item.held).size, 2);
      }
    }
  }
});

test("carries the grip of measured webbing with the lid and leaves the pull rigid", () => {
  const cord = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "strap test" };
  readObjects({
    duffel: AutoMovieArchetypeBag.part({ kind: "duffel", cord, handleDiameter: 0.02, handleClearance: 0.06 }),
    pack: AutoMovieArchetypeBag.part({ kind: "backpack", cord, wear: { strapClearance: 0.06 } }),
    tote: AutoMovieArchetypeBag.part({
      kind: "tote", width: 0.4, height: 0.3, depth: 0.2, handleDiameter: 0.02,
      handleDrop: 0.14, strapDrop: 0.4, matter: "leather", cord,
    }),
    case: AutoMovieArchetypeBag.part({ model: "iata", pullHeight: 1.08, cord }),
  }, ({ site }) => {
    assertTriple(site("duffel", "grip").at, [0, 0.425, 0], "closed lid");
    assertTriple(site("duffel", "grip", { lid: 90 }).at, [0, 0.5305, -0.2495], "raised lid");
    assertTriple(site("pack", "leftStrapGrip").at, [-0.075, 0.231, -0.1625], "worn strap");
    assertTriple(site("tote", "grip").at, [0, 0.43, 0.097], "front handle");
    assertTriple(site("tote", "strapGrip").at, [0, 0.69, -0.097], "back loop");
    assertTriple(site("case", "pullGrip", { telescope: 0.5 }).at, [0, 1.08, -0.095], "pull");
  });
});

// A hand has 5 cm under a 28 mm handle, a backpack's loop 3 cm and 25 mm. The depth of a
// backpack has its flat straps. A tote's long strap rises 58 cm, and both of its 25 mm loops
// stand on the middles of its 6 mm walls.
test.each([
  ["suitcase", 3.6, [0.4, 0.55 + 0.078, 0.23]],
  ["briefcase", 2.6, [0.43, 0.37 + 0.078, 0.11]],
  ["toolbox", 1.5, [0.482, 0.25 + 0.078, 0.254]],
  ["duffel", 1.62, [0.635, 0.355 + 0.078, 0.355]],
  ["handbag", 0.3, [0.3, 0.28 + 0.115, 0.2]],
  ["tote", 0.6, [0.34, 0.32 + 0.58, 0.16 - 0.006 + 0.025]],
  ["backpack", 0.45, [0.3, 0.42 + 0.055, 0.18 + 0.025]],
] as const)("stands a %s at its size and mass", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeBag.part({ kind }), { kg, size, tolerance: 1e-3 }),
);

test("moves every option of a suitcase and a backpack to its limits", () => {
  assertObjectPart(
    AutoMovieArchetypeBag.part({
      kg: 4,
      hoist: true,
      wheels: { diameter: 0.05, width: 0.02 },
      zip: { pullLength: 0.03 },
    }),
    { kg: 4 },
  );
  assertObjectPart(AutoMovieArchetypeBag.part({ kind: "backpack", kg: 1, wear: { strapClearance: 0.06 } }), {
    kg: 1,
  });
});

test("opens a suitcase like a book and a toolbox at its top", () =>
  readObjects({ suitcase: AutoMovieArchetypeBag.part(), toolbox: AutoMovieArchetypeBag.part({ kind: "toolbox" }) }, ({ site }) => {
    // The front fifth of the 23 cm depth turns about the right edge at x -0.2, z 0.069.
    assertTriple(site("suitcase", "lidEdge").at, [0.2, 0.275, 0.092], "shut edge");
    assertTriple(site("suitcase", "lidEdge", { lid: 90 }).at, [-0.223, 0.275, 0.469], "open edge");
    // The bar's axis stands 64 mm over the 25 cm body, and the lid turns about its lower back edge.
    assertTriple(site("toolbox", "grip").at, [0, 0.314, 0], "handle on the shut lid");
    assertTriple(
      site("toolbox", "grip", { lid: 90 }).at,
      [0, 0.248 + 0.127, -0.127 - 0.066],
      "handle on the open lid",
    );
  }));

test("pulls a suitcase's handle to the height of each pull", () =>
  readObjects(
    { pull100: AutoMovieArchetypeBag.part({ pull: "pull100" }), pull110: AutoMovieArchetypeBag.part({ pull: "pull110" }) },
    ({ site }) => {
      for (const [id, height] of [
        ["pull100", 1],
        ["pull110", 1.1],
      ] as const) {
        assertTriple(site(id, "pullGrip").at, [0, 0.57, -0.085], `${id} in`);
        // A nanometre short of the stop, whose sum the machine rounds.
        const { at } = site(id, "pullGrip", { telescope: height - 0.57 - 1e-9 });
        assertTriple(at, [0, height, -0.085], `${id} out`);
        assert.throws(() => site(id, "pullGrip", { telescope: height - 0.569 }));
      }
    },
  ));

test("rolls each wheel of a suitcase by itself on the floor", () =>
  readObjects({ bag: AutoMovieArchetypeBag.part({ wheels: { diameter: 0.05, width: 0.02 } }) }, ({ site }) => {
    const still = site("bag", "rightWheel", { leftWheel: 90 });
    const turned = site("bag", "leftWheel", { leftWheel: 90 });
    assert.equal(turned.at[1], 0.025);
    assert.ok(turned.along[1] ** 2 + turned.along[2] ** 2 > 0.99);
    assertTriple(still.along, site("bag", "rightWheel").along, "other wheel");
  }));

test("carries another lid by its hinge and its grip", () => {
  const lid: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.482, height: 0.01, depth: 0.254 },
      material: "wood",
      weight: { type: "measured", kg: 0.9 },
    },
    // The plate lies on the rim, its back edge at the hinge.
    ports: { base: { frame: { xyz: [0, -0.005, -0.127], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: {
        frame: { xyz: [0, 0.005, 0.1], xyzw: [0, 0, 0, 1] },
        surface: { type: "point" },
      },
    },
  });
  readObjects(
    { own: AutoMovieArchetypeBag.part({ kind: "toolbox", lid }), given: AutoMovieArchetypeBag.part({ kind: "toolbox", lid, kg: 2 }) },
    ({ site, weigh }) => {
      assertTriple(site("own", "grip").at, [0, 0.258, 0.1], "shut");
      assertTriple(site("own", "grip", { lid: 90 }).at, [0, 0.248 + 0.227, -0.137], "open");
      // Its floor and four walls of 2 mm polypropylene, 925 kg/m3, under the lid.
      const walls: number = 0.482 * 0.254 * 0.248 - 0.478 * 0.25 * 0.246;
      const { mass } = weigh("own");
      assert.ok(Math.abs(mass - 0.9 - 925 * walls) <= 1e-6, `${mass} kg`);
      assert.ok(Math.abs(weigh("given").mass - 2) <= 1e-9);
    },
  );
});

test("sets a tote's handle on its feet and pulls the tab of its pocket", () =>
  readObjects(
    {
      tote: AutoMovieArchetypeBag.part({ kind: "tote", handleLength: 0.12, zip: { pullLength: 0.03 } }),
      suitcase: AutoMovieArchetypeBag.part({ zip: { pullLength: 0.03 } }),
    },
    ({ site }) => {
      // The feet stand 12 cm apart on the middle of the 6 mm front wall of a bag 16 cm deep.
      assertTriple(site("tote", "leftHandleFoot").at, [0.06, 0.32, 0.077], "left foot");
      assertTriple(site("tote", "rightHandleFoot").at, [-0.06, 0.32, 0.077], "right foot");
      const { out, along } = site("tote", "zipPull");
      assertTriple(out, [0, 0, 1], "away from the pocket");
      assertTriple(along, [0, -1, 0], "down the tab");
      assertTriple(site("suitcase", "zipPull").along, [0, 0, 1], "along the top");
    },
  ));

test("hangs a backpack's straps where its wearer has them", () =>
  readObjects(
    { bag: AutoMovieArchetypeBag.part({ kind: "backpack", wear: { strapClearance: 0.06 } }) },
    ({ site }) => {
      // The wearer's back lies on the bag's, so the wearer's left arm takes the strap at -X.
      assertTriple(site("bag", "wear").out, [0, 0, -1], "back");
      const loop = site("bag", "leftShoulderLoop").at;
      assertTriple(loop, [-0.075, 0.95 * 0.42, -0.09 - 0.0725], "left loop");
      assertTriple(site("bag", "leftStrapMouth").out, [-1, 0, 0], "left opening", 1);
    },
  ));

test("supports custom form, specimen sizes, build, colors, load and grossLimit", () => {
  const satchel = AutoMovieArchetypeBag.part({
    form: { ...AutoMovieArchetypeBag.FORMS.duffel, name: "satchel", shoulderStrap: true },
    build: AutoMovieArchetypeBag.BUILDS.duffel,
    colors: { cover: "#223344", webbing: "#556677" },
    width: 0.38,
    height: 0.28,
    depth: 0.12,
    strapDrop: 0.5,
    handleDiameter: 0.02,
    handleClearance: 0.05,
    kg: 1.1,
  });
  assert.equal(satchel.totalKg, 1.1);
  assert.ok(satchel.sites?.strapGrip && satchel.sites.leftStrapFoot && satchel.sites.rightStrapFoot);
  const strapBar = satchel.uses.strapBar?.part;
  assert.ok(strapBar && typeof strapBar === "object" && "type" in strapBar && strapBar.type === "leaf");
  assert.equal(strapBar.element.color, "#556677");

  const withPull = AutoMovieArchetypeBag.part({
    form: { ...AutoMovieArchetypeBag.FORMS.duffel, name: "satchel", shoulderStrap: true },
    build: AutoMovieArchetypeBag.BUILDS.duffel,
    width: 0.38,
    height: 0.28,
    depth: 0.12,
    pullHeight: 1,
  });
  assert.equal(withPull.draw?.limits?.pullHeight?.maximum, -1);

  const withDrop = AutoMovieArchetypeBag.part({
    form: { ...AutoMovieArchetypeBag.FORMS.duffel, name: "satchel", shoulderStrap: true },
    build: AutoMovieArchetypeBag.BUILDS.duffel,
    width: 0.38,
    height: 0.28,
    depth: 0.12,
    handleDrop: 0.1,
  });
  assert.equal(withDrop.draw?.limits?.handleDrop?.maximum, -1);

  const specimen = AutoMovieArchetypeBag.part({
    kind: "suitcase",
    sizes: "specimen",
    width: 0.36,
    height: 0.5,
    depth: 0.2,
    build: { seam: 0.6, wall: 0.004 },
    kg: 1.5,
    load: 20,
    grossLimit: 18,
  });
  assert.ok(typeof specimen.totalKg === "object" && specimen.totalKg !== null);
  assert.ok(
    (specimen.draw?.constraints ?? []).some((row) => row.reason === "The bag's walls fit before its seam."),
  );
  assert.ok(
    (specimen.draw?.constraints ?? []).some((row) => row.reason === "The packed bag stays within its gross limit."),
  );
});
