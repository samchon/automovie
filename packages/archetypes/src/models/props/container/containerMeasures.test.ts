import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { type IObjectFixture, readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBag } from "./AutoMovieArchetypeBag";
import { AutoMovieArchetypeBeverageSingleUse } from "./AutoMovieArchetypeBeverageSingleUse";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";
import { AutoMovieArchetypeCargoPod } from "./AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeCarryBasket } from "./AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeFeedingBottle } from "./AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeLiddedCase } from "./AutoMovieArchetypeLiddedCase";
import { AutoMovieArchetypeMoldedCrate } from "./AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "./AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeSqueezeTube } from "./AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";
import { AutoMovieArchetypeZipperPouch } from "./AutoMovieArchetypeZipperPouch";

function radius(read: IObjectFixture, id: string, name: string): number {
  const sites = requireArchetypeFixture(read.compiler.model.product(
    { target: "part-model", id }, { type: "affordances" },
  ));
  const surface = sites.find((site) => site.id === name)?.surface;
  if (surface?.type === "patch") {
    assert.ok(surface.outline.length >= 3);
    const radii = surface.outline.map(({ x, z }) => Math.hypot(x, z));
    for (const value of radii) assertNear(value, radii[0]!, name);
    return radii[0]!;
  }
  assert.ok(surface && "radius" in surface && typeof surface.radius === "number", JSON.stringify(surface));
  return surface.radius;
}

function size(read: IObjectFixture, id: string, expected: readonly [number, number, number]): void {
  const { min, max } = read.extent(id);
  assertTriple([max.x - min.x, max.y - min.y, max.z - min.z], expected, id, 1e-6);
}

function beyondStop(read: IObjectFixture, id: string, control: string, value: number, from = {}): void {
  const reader = requireArchetypeFixture(read.compiler.parts.prepare(id, {
    ports: [], controls: [control, ...Object.keys(from)],
  }));
  try {
    const result = reader.pose({ ...from, [control]: value });
    assert.ok(!result.success);
    assert.ok(result.errors.some((error) =>
      error.domain === "compiler" && error.kind === "range" && error.value === value &&
      error.segments.at(-1) === control), JSON.stringify(result.errors));
  } finally {
    reader.close();
  }
}

test("a measured bowl keeps its floor and rim when only the mass changes", () => {
  const dimensions = { diameter: 0.2, height: 0.08, wall: 0.006 };
  readObjects({ light: AutoMovieArchetypeBowl.part({ ...dimensions, kg: 0.25 }), heavy: AutoMovieArchetypeBowl.part({ ...dimensions, kg: 0.6 }) }, (read) => {
    for (const [id, mass] of [["light", 0.25], ["heavy", 0.6]] as const) {
      assertNear(read.weigh(id).mass, mass, id);
      assertTriple(read.site(id, "inside").at, [0, 0.006, 0], "floor");
      assertTriple(read.site(id, "edge").at, [0, 0.08, 0], "rim");
    }
    assert.deepEqual(read.extent("light"), read.extent("heavy"));
  });
});

test("a right carton strap replaces just the right grip", () => {
  const strap = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.15, height: 0.006, depth: 0.035 },
      material: "fabric", weight: { type: "measured", kg: 0.04 },
    },
    ports: { base: { frame: { xyz: [0, -0.003, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: { grip: { frame: { xyz: [0, 0.003, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
  });
  readObjects({ carton: AutoMovieArchetypeBox.part({ sideHandles: true, rightHandle: strap }) }, ({ site }) => {
    assertTriple(site("carton", "rightGrip").at, [-0.221, 0.165, 0], "strap");
    assertTriple(site("carton", "rightGrip").out, [-1, 0, 0], "outside");
    assertTriple(site("carton", "leftGrip").at, [0.28, 0.165, 0], "original bar");
  });
});

test("a taller cargo pod swings its hatch about the deeper front edge", () => {
  const tall = { height: 0.5, kg: 2.8 };
  readObjects({ tall: AutoMovieArchetypeCargoPod.part(tall), deep: AutoMovieArchetypeCargoPod.part({ ...tall, depth: 0.4 }) }, (read) => {
    for (const [id, front] of [["tall", 0.15], ["deep", 0.2]] as const) {
      assertNear(read.weigh(id).mass, 2.8, id);
      assertTriple(read.site(id, "top").at, [0, 0.5, 0], "cap");
      assertTriple(read.site(id, "mouth").at, [0, 0.24, front], "opening");
      for (const hatch of [0, 45, 90]) {
        const a = hatch * Math.PI / 180;
        const x = 0.45 * Math.cos(a) - 0.04 * Math.sin(a);
        const z = 0.45 * Math.sin(a) + 0.04 * Math.cos(a);
        assertTriple(read.site(id, "grip", { hatch }).at, [x - 0.25, 0.24, front + z], id);
      }
    }
  });
});

test("a basket changes its box material without changing its wooden bail", () => {
  const box = { width: 0.32, height: 0.2, depth: 0.28, wall: 0.01, grip: 0.02, clearance: 0.15, fold: 90 };
  readObjects({
    wood: AutoMovieArchetypeCarryBasket.part({ ...box, matter: "wood" }),
    plastic: AutoMovieArchetypeCarryBasket.part({ ...box, matter: "plastic" }),
    measured: AutoMovieArchetypeCarryBasket.part({ ...box, matter: "plastic", kg: 1.25 }),
  }, (read) => {
    const volume = 0.32 * 0.2 * 0.28 - 0.3 * 0.19 * 0.26;
    assertNear(read.weigh("plastic").mass - read.weigh("wood").mass, (925 - 800) * volume, "open box");
    assertNear(read.weigh("measured").mass, 1.25, "tare");
    for (const id of ["wood", "plastic", "measured"]) {
      size(read, id, [0.32, 0.36, 0.32]);
      assertNear(radius(read, id, "grip"), 0.01, "bar");
      assertTriple(read.site(id, "inside").at, [0, 0.01, 0], "floor");
      for (const fold of [0, 45, 90]) {
        const a = fold * Math.PI / 180;
        assertTriple(read.site(id, "grip", { fold }).at, [-0.15 * Math.sin(a), 0.2 + 0.15 * Math.cos(a), 0], id);
      }
    }
  });
});

test("a feeding bottle keeps the teat mass separate from the barrel material", () => {
  const bottle = { height: 0.2, diameter: 0.08, teatLength: 0.04, teatDiameter: 0.024, teatMass: 0.01 };
  readObjects({
    glass: AutoMovieArchetypeFeedingBottle.part({ ...bottle, matter: "glass" }),
    plastic: AutoMovieArchetypeFeedingBottle.part({ ...bottle, matter: "plastic" }),
  }, (read) => {
    for (const id of ["glass", "plastic"]) {
      assertNear(radius(read, id, "grip"), 0.04, "barrel");
      assertNear(radius(read, id, "teat"), 0.0078, "teat");
      assertTriple(read.site(id, "grip").at, [0, 0.08, 0], "barrel centre");
      assertTriple(read.site(id, "teat").at, [0, 0.2, 0], "tip");
    }
    assertNear((read.weigh("glass").mass - 0.01) / (read.weigh("plastic").mass - 0.01), 2600 / 925, "density");
  });
});

test("a case carries a replacement lid to its own opening stop after both catches release", () => {
  const lid = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.5, height: 0.01, depth: 0.4 },
      material: "wood", weight: { type: "measured", kg: 0.8 },
    },
    ports: { base: { frame: { xyz: [0, -0.005, -0.2], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: { frame: { xyz: [0, 0, 0.2], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      top: { frame: { xyz: [0, 0.005, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  const box = { width: 0.5, height: 0.3, depth: 0.4, wall: 0.01, opening: 60, lid };
  readObjects({
    plain: AutoMovieArchetypeLiddedCase.part(box), plastic: AutoMovieArchetypeLiddedCase.part({ ...box, matter: "plastic" }),
    marked: AutoMovieArchetypeLiddedCase.part({ ...box, kg: 7.5 }),
  }, (read) => {
    const volume = 0.5 * 0.29 * 0.4 - 0.48 * 0.28 * 0.38;
    assertNear(read.weigh("plastic").mass - read.weigh("plain").mass, volume * (925 - 800), "body alone");
    assertNear(read.weigh("marked").mass, 7.5, "marked case");
    const released = { leftLatch: 120, rightLatch: 120 };
    for (const lid of [0, 30, 60]) {
      const a = lid * Math.PI / 180;
      const y = 0.29 + 0.4 * Math.sin(a) + 0.005 * Math.cos(a);
      const z = -0.2 + 0.4 * Math.cos(a) - 0.005 * Math.sin(a);
      assertTriple(read.site("marked", "lidGrip", { ...released, lid }).at, [0, y, z], "edge");
    }
    beyondStop(read, "marked", "lid", 60.1, released);
  });
});

test("a crate without hand holds loses all four grips and keeps its stated size and mass", () => {
  const box = { width: 0.5, height: 0.3, depth: 0.4, kg: 2.3 };
  readObjects({ open: AutoMovieArchetypeMoldedCrate.part(box), plain: AutoMovieArchetypeMoldedCrate.part({ ...box, handHolds: false }) }, (read) => {
    for (const id of ["open", "plain"]) {
      size(read, id, [0.5, 0.3, 0.4]);
      assertNear(read.weigh(id).mass, 2.3, id);
      assertTriple(read.site(id, "inside").at, [0, 0.036, 0], "base");
    }
    const grips = ["frontLeftGrip", "frontRightGrip", "rearLeftGrip", "rearRightGrip"];
    assert.deepEqual(read.sites("open").filter((name) => name.endsWith("Grip")).sort(), grips);
    assert.deepEqual(read.sites("plain").slice().sort(), read.sites("open").filter((name) => !grips.includes(name)).sort());
    assertTriple(read.site("open", "frontLeftGrip").at, [0.238, 0.285, 0.135], "front corner");
  });
});

test("a wider coffer carries the lid past the back of its deeper body", () => {
  const box = { width: 0.62, height: 0.4, depth: 0.4, opening: 120, kg: 13 };
  readObjects({ chest: AutoMovieArchetypePlankCoffer.part(box) }, (read) => {
    size(read, "chest", [0.62, 0.4, 0.4]);
    assertNear(read.weigh("chest").mass, 13, "tare");
    for (const lid of [0, 60, 120]) {
      const a = lid * Math.PI / 180;
      const y = 0.34 + 0.38 * Math.sin(a) + 0.018 * Math.cos(a);
      const z = -0.18 + 0.38 * Math.cos(a) - 0.018 * Math.sin(a);
      assertTriple(read.site("chest", "lidGrip", { lid }).at, [0, y, z], "front of skirt");
    }
    beyondStop(read, "chest", "lid", 120.1);
  });
});

test("a larger woven basket leaves its rim behind when the cover rises", () => {
  const basket = { diameter: 0.5, height: 0.6 };
  readObjects({ whole: AutoMovieArchetypeScenicBasket.part(basket), open: AutoMovieArchetypeScenicBasket.part({ ...basket, piece: "open" }) }, (read) => {
    const { min, max } = read.extent("whole");
    assert.ok(Math.abs(max.x - min.x - 0.5) <= 0.001);
    assertTriple(read.site("open", "edge").at, [0, 0.516, 0], "rim");
    for (const lid of [0, 0.075, 0.15]) {
      assertTriple(read.site("whole", "top", { lid }).at, [0, 0.6 + lid, 0], "cover");
      assertTriple(read.site("whole", "edge", { lid }).at, [0, 0.516, 0], "rim");
    }
    beyondStop(read, "whole", "lid", 0.3);
  });
});

test("a wider tube changes only its barrel material and stops the cap at a half turn", () => {
  const tube = { width: 0.04, length: 0.16, capDiameter: 0.024, capLength: 0.02, capTravel: 180 };
  readObjects({
    light: AutoMovieArchetypeSqueezeTube.part({ ...tube, matter: "plastic" }),
    metal: AutoMovieArchetypeSqueezeTube.part({ ...tube, matter: "aluminium" }),
  }, (read) => {
    const volume = Math.PI * 0.02 ** 2 * 0.14;
    assertNear(read.weigh("metal").mass - read.weigh("light").mass, volume * (2712 - 925), "barrel");
    assertNear(radius(read, "metal", "grip"), 0.02, "barrel radius");
    assertNear(radius(read, "metal", "capGrip"), 0.012, "cap radius");
    assertTriple(read.site("metal", "face").at, [0, 0, 0.158], "nozzle");
    const shut = read.site("metal", "capGrip");
    for (const cap of [0, 90, 180]) {
      const grip = read.site("metal", "capGrip", { cap });
      assertTriple(grip.at, [0, 0, 0.15], "axis");
      const dot = grip.out[0] * shut.out[0] + grip.out[1] * shut.out[1];
      assertNear(dot, Math.cos(cap * Math.PI / 180), "cap turn");
    }
    beyondStop(read, "metal", "cap", 180.1);
  });
});

test("a broad vase takes the mass of its ceramic wall unless weighed", () => {
  const vase = { diameter: 0.24, height: 0.4, wall: 0.005, matter: "ceramic" } as const;
  readObjects({ hollow: AutoMovieArchetypeVase.part(vase), weighed: AutoMovieArchetypeVase.part({ ...vase, kg: 4.2 }) }, (read) => {
    const volume = Math.PI * (0.12 ** 2 * 0.4 - 0.115 ** 2 * 0.395);
    assertNear(read.weigh("hollow").mass, 2400 * volume, "porcelain");
    assertNear(read.weigh("weighed").mass, 4.2, "tare");
    assertNear(radius(read, "weighed", "body"), 0.12, "belly");
    assert.deepEqual(read.extent("weighed"), read.extent("hollow"));
  });
});

test("another can places the tab and shoulder on the stated neck", () => {
  const can = AutoMovieArchetypeBeverageSingleUse.part({
    height: 0.15, diameter: 0.08, neckDiameter: 0.06, shoulderHeight: 0.02, recessDepth: 0.006,
    wallThickness: 0.001, tabLength: 0.026, tabWidth: 0.012, tabThickness: 0.001,
  });
  readObjects({ can }, (read) => {
    assertNear(radius(read, "can", "body"), 0.04, "can body");
    assertNear(radius(read, "can", "rest"), 0.03, "foot");
    const sites = requireArchetypeFixture(read.compiler.model.product(
      { target: "part-model", id: "can" }, { type: "affordances" },
    ));
    const rim = sites.find(({ id }) => id === "lidEdge")?.surface;
    assert.ok(rim?.type === "line" && rim.closed && rim.points.length >= 3);
    assertNear(rim.radius, 0.0005, "half wall");
    for (const { x, z } of rim.points) assertNear(Math.hypot(x, z), 0.0295, "rim");
    const contact = sites.find(({ id }) => id === "body")?.surface;
    assert.ok(contact?.type === "line" && !contact.closed);
    assertNear(contact.points[1]!.x - contact.points[0]!.x, 0.11, "between shoulders");
    const tab = sites.find(({ id }) => id === "tabEdge")?.surface;
    assert.ok(tab?.type === "patch");
    assertNear(Math.max(...tab.outline.map(({ x }) => x)), 0.006, "half tab width");
    assertTriple(read.site("can", "body").at, [0, 0.075, 0], "middle");
    for (const pullTab of [0, 30, 60]) {
      const a = pullTab * Math.PI / 180;
      const y = 0.1455 + 0.0005 * Math.cos(a) + 0.026 * Math.sin(a);
      const z = -0.026 * Math.cos(a) + 0.0005 * Math.sin(a);
      assertTriple(read.site("can", "tabEdge", { pullTab }).at, [0, y, z], "tab");
    }
  });
});

test("a thicker straw changes the tare without shifting the cup or its sleeve", () => {
  const cup = {
    kind: "takeawayCup", lid: false, height: 0.14, baseDiameter: 0.06, lowerDiameter: 0.07,
    upperDiameter: 0.09, rimDiameter: 0.1, wallThickness: 0.002,
    sleeveBase: 0.035, sleeveHeight: 0.06, sleeveThickness: 0.003,
  } as const;
  const straw = { diameter: 0.008, length: 0.2 };
  readObjects({
    thin: AutoMovieArchetypeBeverageSingleUse.part({ ...cup, straw: { ...straw, wall: 0.0005 } }),
    thick: AutoMovieArchetypeBeverageSingleUse.part({ ...cup, straw: { ...straw, wall: 0.001 } }),
  }, (read) => {
    for (const id of ["thin", "thick"]) {
      assertNear(radius(read, id, "rest"), 0.03, "base");
      assertNear(radius(read, id, "body"), 0.043, "sleeve");
      assertTriple(read.site(id, "strawTip").at, [0, 0.202, 0], "straw");
      assertTriple(read.site(id, "body").at, [0, 0.065, 0], "middle");
      assertTriple(read.site(id, "lip").at, [0, 0.14, 0.049], "lip");
    }
    const volume = Math.PI * (0.0035 ** 2 - 0.003 ** 2) * 0.2;
    assertNear(read.weigh("thick").mass - read.weigh("thin").mass, 925 * volume, "extra plastic");
  });
});

test("a handled cup and stemmed glass retain their own grip and rim measurements", () => {
  const glass = {
    kind: "wineGlass", height: 0.2, stemLength: 0.07, stemDiameter: 0.01, baseDiameter: 0.08,
    diameter: 0.08, rimDiameter: 0.06, floorDiameter: 0.03, wall: 0.002,
  } as const;
  readObjects({
    low: AutoMovieArchetypeDrinkware.part({ ...glass, belly: 0.3 }),
    high: AutoMovieArchetypeDrinkware.part({ ...glass, belly: 0.7 }),
    cup: AutoMovieArchetypeDrinkware.part({
      kind: "cup", diameter: 0.11, floorDiameter: 0.07, height: 0.09,
      handleLoop: 0.05, handleOpening: 0.03, handleDiameter: 0.012,
    }),
    bottle: AutoMovieArchetypeDrinkware.part({ kind: "waterBottle", neckHeight: 0.04, neckDiameter: 0.03, height: 0.24 }),
  }, (read) => {
    for (const [id, y] of [["low", 0.1545], ["high", 0.1805]] as const) {
      assertTriple(read.site(id, "body").at, [0, y, 0], "hold above the belly");
      assertTriple(read.site(id, "stem").at, [0, 0.036, 0], "stem");
      assertNear(radius(read, id, "stem"), 0.005, "stem radius");
      assertNear(radius(read, id, "inside"), 0.013, "floor");
      assertNear(radius(read, id, "rest"), 0.04, "foot");
      assertTriple(read.site(id, "lip").at, [0, 0.2, 0.029], "rim");
    }
    assertNear(radius(read, "bottle", "neck"), 0.015, "neck");
    assertTriple(read.site("bottle", "neck").at, [0, 0.22, 0], "neck");
    assertTriple(read.site("cup", "grip").at, [0.081, 0.045, 0], "bar");
    const sites = requireArchetypeFixture(read.compiler.model.product(
      { target: "part-model", id: "cup" }, { type: "affordances" },
    ));
    const grip = sites.find(({ id }) => id === "grip")?.surface;
    assert.ok(grip?.type === "line" && !grip.closed);
    assertNear(grip.radius, 0.006, "bar");
    assertNear(grip.points[1]!.x - grip.points[0]!.x, 0.05, "finger clearance");
  });
});

test("a serving cup carries the supplied handle opposite its lip", () => {
  const handle = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.05, height: 0.03, depth: 0.02 },
      material: "wood", weight: { type: "measured", kg: 0.04 },
    },
    ports: { base: { frame: { xyz: [0, -0.015, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: { grip: { frame: { xyz: [0, 0.015, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
  });
  const cup = { kind: "cup", handle, diameter: 0.1, height: 0.08, wall: 0.004 } as const;
  readObjects({
    glass: AutoMovieArchetypePourVessel.part({ ...cup, matter: "glass" }),
    ceramic: AutoMovieArchetypePourVessel.part({ ...cup, matter: "ceramic" }),
    measured: AutoMovieArchetypePourVessel.part({ ...cup, kg: 0.28 }),
  }, (read) => {
    assertNear((read.weigh("glass").mass - 0.04) / (read.weigh("ceramic").mass - 0.04), 2600 / 2400, "wall");
    assertNear(read.weigh("measured").mass, 0.28, "whole cup");
    assertTriple(read.site("measured", "inside").at, [0, 0.004, 0], "floor");
    assertTriple(read.site("measured", "lip").at, [0, 0.08, 0.048], "rim");
    assertTriple(read.site("measured", "grip").at, [0, 0.04, -0.0775], "back of handle");
    assertTriple(read.site("measured", "grip").out, [0, 0, -1], "out of wall");
  });
});

test("a longer pouch opens each pair of lips only behind the travelling tab", () => {
  const pouch = AutoMovieArchetypeZipperPouch.part({
    width: 0.26, depth: 0.11, height: 0.14, skin: 0.002, seam: 0.03, tab: 0.012,
    tabRise: 0.009, tabThickness: 0.004, tabDepth: 0.028, stemDepth: 0.008,
    stopDepth: 0.018, stopHeight: 0.006, lipRun: 0.016, opening: 54, travel: 0.22, brace: 0.04, kg: 0.12,
  });
  readObjects({ pouch }, (read) => {
    assertNear(read.weigh("pouch").mass, 0.12, "tare");
    size(read, "pouch", [0.26, 0.151, 0.11]);
    const lips = ["front", "back"].flatMap((side) => [1, 2, 3, 4].map((i) => side + "Lip" + i));
    const reader = requireArchetypeFixture(read.compiler.parts.prepare("pouch", {
      ports: [], controls: ["zipper", ...lips],
    }));
    try {
      // The four mouths end at -50, 0, 50 and 100 mm. The tab trails its centre by 6 mm.
      for (const zipper of [0, 0.066, 0.074, 0.082, 0.124, 0.174, 0.216, 0.22]) {
        const { values } = requireArchetypeFixture(reader.pose({ zipper }));
        for (const [i, edge] of [-0.05, 0, 0.05, 0.1].entries()) {
          const beyond = zipper - 0.116 - edge;
          const degrees = 54 * Math.min(1, Math.max(0, beyond / 0.016));
          for (const side of ["front", "back"])
            assertNear(values[side + "Lip" + (i + 1)]!, degrees, side);
        }
        assertTriple(read.site("pouch", "brace", { zipper }).at, [-0.122, 0.14, 0.04], "brace");
        assertTriple(read.site("pouch", "thumb", { zipper }).at, [zipper - 0.11, 0.151, 0.01], "thumb");
        assertTriple(read.site("pouch", "index", { zipper }).at, [zipper - 0.11, 0.147, 0.01], "finger");
      }
      const failed = reader.pose({ zipper: 0.221 });
      assert.ok(!failed.success);
      assert.ok(failed.errors.some(({ kind, value }) => kind === "range" && value === 0.221));
    } finally {
      reader.close();
    }
  });
});

test("a tote changes wall material without moving its handles or loading the straps", () => {
  const tote = {
    kind: "tote", width: 0.4, height: 0.3, depth: 0.2, handleDiameter: 0.02, handleDrop: 0.14, strapDrop: 0.4,
  } as const;
  readObjects({
    wood: AutoMovieArchetypeBag.part({ ...tote, matter: "wood" }), plastic: AutoMovieArchetypeBag.part({ ...tote, matter: "plastic" }),
    suitcase: AutoMovieArchetypeBag.part({ model: "iata", pullHeight: 1.08 }),
    duffel: AutoMovieArchetypeBag.part({ kind: "duffel", handleDiameter: 0.02, handleClearance: 0.06 }),
  }, (read) => {
    const shell = 0.4 * 0.3 * 0.2 - 0.388 * 0.294 * 0.188;
    assertNear(read.weigh("plastic").mass - read.weigh("wood").mass, shell * (925 - 800), "wall mass");
    for (const id of ["wood", "plastic"]) {
      assertTriple(read.site(id, "grip").at, [0, 0.43, 0.097], "front loop");
      assertTriple(read.site(id, "strapGrip").at, [0, 0.69, -0.097], "rear loop");
      assertNear(radius(read, id, "grip"), 0.01, "handle radius");
    }
    for (const telescope of [0, 0.25, 0.5])
      assertTriple(read.site("suitcase", "pullGrip", { telescope }).at, [0, 0.58 + telescope, -0.095], "pull");
    assertTriple(read.site("duffel", "grip").at, [0, 0.425, 0], "handle");
    assertTriple(read.site("duffel", "grip", { lid: 90 }).at, [0, 0.5305, -0.2495], "raised handle");
  });
});

test("all sixteen pouch supports stay on the sewn walls throughout a return stroke", () => {
  const sheet = { fabric: { bending: 0.000015, damping: 0.05 }, source: "woven panel specimen" };
  const pouch = AutoMovieArchetypeZipperPouch.part({
    width: 0.26, depth: 0.11, height: 0.14, skin: 0.002, sheet,
    stopDepth: 0.018, stopHeight: 0.006, travel: 0.22, tab: 0.012, seam: 0.03, kg: 0.12,
  });
  readObjects({ pouch }, ({ compiler }) => {
    const model = { target: "part-model", id: "pouch" } as const;
    const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
    for (const name of ["leftStop", "rightStop"]) {
      const part = scene.parts.find(({ id }) => id === name || id.startsWith(name + ":"));
      assert.ok(part?.geometry.type === "primitive" && part.geometry.shape.type === "box", name);
      const { width, height, depth } = part.geometry.shape;
      assertTriple([width, height, depth], [0.002, 0.006, 0.018], name);
    }
    const panels = Object.values(requireArchetypeFixture(compiler.model.product(model, { type: "yields" })));
    assert.equal(panels.length, 4);
    const sites = panels.flatMap((panel) => {
      assert.equal(panel.type, "sheet");
      assert.equal(panel.held.length, 4);
      return panel.held;
    });
    assert.equal(new Set(sites).size, 16);
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["site"], sites }));
    const placement = {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    };
    // The front and back span the full width. The side panels stop at their inside faces.
    const expected = [];
    for (const y of [2, 138])
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          expected.push([130 * x, y, 54 * z].join(), [129 * x, y, 53 * z].join());
    for (const zipper of [0, 0.11, 0.22, 0.11, 0]) {
      const corners = sites.map((id) => {
        const pose = requireArchetypeFixture(reader.read({ type: "site", id, state: { zipper: [zipper] }, placement }));
        const { x, y, z } = pose.frame.translation;
        return [x, y, z].map((v) => {
          const mm = Math.round(v * 1000);
          assertNear(v, mm / 1000, id);
          return mm;
        }).join();
      });
      assert.deepEqual(corners.sort(), expected.slice().sort());
    }
  });
});
