import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePartAssembly, IAutoMoviePartRef } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { partPort } from "../../../internal/part-templates/partPort";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBin } from "./AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "./AutoMovieArchetypeBoard";
import { AutoMovieArchetypeBollard } from "./AutoMovieArchetypeBollard";
import { AutoMovieArchetypeCrosstie } from "./AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeKerb } from "./AutoMovieArchetypeKerb";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";
import { AutoMovieArchetypeLampPost } from "./AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeLoadingTower } from "./AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeSignPost } from "./AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeTrafficCone } from "./AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeValve } from "./AutoMovieArchetypeValve";

/** Install on an elevated surface with local +Z pointing in world +X. */
function mounted(part: IAutoMoviePartAssembly, ports: string[], controls: string[] = []) {
  const pad = partPort([1, 0.2, 3], "support", [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  return AutoMovieArchetypePart.assemble({
    base: "floor",
    uses: { floor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ pad })), item: AutoMovieArchetypePart.use(part) },
    joins: { fixed: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("floor", "pad"), AutoMovieArchetypePart.ref("item", "base")) },
    ports: Object.fromEntries(ports.map((key) => [key, AutoMovieArchetypePart.ref("item", key)])),
    controls: Object.fromEntries(controls.map((key) => [key, AutoMovieArchetypePart.ref("item", key)])),
  });
}

test("rotates both edges of a crosstie and the light on a post with the mounting surface", () => {
  const tie = AutoMovieArchetypeCrosstie.part({ length: 2.7, height: 0.15, width: 0.21, mass: 98 });
  readPart(mounted(tie, ["top", "edge"]), (part) => {
    part.stands("top", [1.105, 0.35, 3], [0, 1, 0]);
    part.stands("edge", [1.21, 0.35, 3], [0, 1, 0]);
    assertTriple(part.port("edge").along, [0, 0, -1], "length axis");
    part.spans([1, 0.2, 1.65], [1.21, 0.35, 4.35]);
  });
  const post = AutoMovieArchetypeLampPost.part({
    height: 4, base: 0.32, baseHeight: 0.4, diameter: 0.18, top: 0.12,
    head: 0.64, headHeight: 0.6, mass: 43,
  });
  readPart(mounted(post, ["light", "post"]), (part) => {
    part.stands("light", [1, 4.5, 3], [0, 1, 0]);
    part.stands("post", [1, 2.4, 3], [1, 0, 0]);
  });
});

test("aligns neighbouring barrier rails while keeping their feet on the same ground", () => {
  const fence = AutoMovieArchetypeCrowdBarrier.part({ height: 1.2, length: 2.2, tube: 0.04, foot: 0.7, mass: 21 });
  const row = AutoMovieArchetypePart.assemble({
    base: "road",
    uses: {
      road: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        west: partPort([-1.1, 0, 0], "support"), east: partPort([1.1, 0, 0], "support"),
      })),
      west: AutoMovieArchetypePart.use(fence), east: AutoMovieArchetypePart.use(fence),
    },
    joins: {
      west: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("road", "west"), AutoMovieArchetypePart.ref("west", "base")),
      east: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("road", "east"), AutoMovieArchetypePart.ref("east", "base")),
    },
    ports: { west: AutoMovieArchetypePart.ref("west", "rail"), east: AutoMovieArchetypePart.ref("east", "rail") },
  });
  readPart(row, (part) => {
    part.spans([-2.2, 0, 0], [2.2, 1.2, 0.7]);
    part.stands("west", [-1.1, 1.18, 0.35]);
    part.stands("east", [1.1, 1.18, 0.35]);
    assert.deepEqual(part.port("west").along, part.port("east").along);
    assertNear(part.weigh().mass, 42, "joined mass");
  });
});

test("preserves top height across the smallest and largest published bollard pipes", () => {
  for (const [model, inches] of [["R-1007-04", 4.5], ["R-1007-10", 10.75]] as const)
    readPart(AutoMovieArchetypeBollard.part({ model }), (post) => {
      const r = inches * 0.0254 / 2;
      post.spans([-r, 0, -r], [r, 0.9144, r]);
      post.stands("top", [0, 0.9144, 0], [0, 1, 0]);
      post.stands("post", [0, 0.4572, 0]);
    });
});

test("removes the tray lip from a plain board without shifting the writing face", () => {
  for (const tray of [true, false])
    readPart(AutoMovieArchetypeBoard.part({
      form: { name: "notice", tray, color: "#534523" }, width: 1.6, height: 0.9, depth: 0.025,
      mount: 0.8, mass: 26, ...(tray ? { tray: 0.08, trayHeight: 0.02 } : {}),
    }), (part) => {
      part.stands("face", [0, 1.25, 0.025]);
      assert.equal(part.sites().includes("top"), tray);
      if (tray) part.stands("top", [0, 0.81, 0.08]);
      part.spans([-0.8, tray ? 0.79 : 0.8, 0], [0.8, 1.7, tray ? 0.08 : 0.025]);
    });
});

test("keeps the wheelie bin handle and wheel contacts fixed while the lid swings", () => {
  const bin = AutoMovieArchetypeBin.part({
    kind: "wheelieBin", model: "240L", wall: 0.006, bar: 0.032,
    wheelWidth: 0.05, axle: 0.018, lidTravel: 110,
  });
  readPart(bin, (part) => {
    part.stands("grip", [0, 0.974, -0.384]);
    part.stands("mouth", [0, 0.99, 0]);
    for (const lid of [27.5, 55, 110]) {
      const state = { lid, "wheel-left": 90, "wheel-right": -90 };
      part.shifts("grip", state, [0, 0, 0]);
      part.shifts("mouth", state, [0, 0, 0]);
    }
  });
  const fixture = openPartFixture({ bin });
  try {
    const ref = { target: "part-model", id: "bin" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const lid = reader.joints.find(({ id }) => id.endsWith("lid"));
    assert.ok(lid);
    for (const side of ["left", "right"]) {
      const wheels = scene.parts.filter(({ id }) => id.includes(`wheel-${side}`)).map(({ id }) => id);
      assert.ok(wheels.length);
      const bounds = archetypeExtent(reader, "y", wheels, { [lid.id]: [55] });
      assertNear(bounds.low, 0, "contact");
      assertNear(bounds.high, 0.2, "tread");
    }
  } finally {
    fixture.close();
  }
});

test("lets a hydrant nut turn past the limited version without moving any outlet", () => {
  const size = {
    height: 0.92, diameter: 0.21, mass: 154, nut: 0.058, nutHeight: 0.06, nozzleHeight: 0.54,
    pumperBore: 0.11, pumperReach: 0.24, hoseBore: 0.07, hoseReach: 0.22,
  };
  readPart(AutoMovieArchetypeFireHydrant.part(size), (part) => {
    for (const nut of [-720, 810]) {
      assertTriple(part.port("pumper", { nut }).at, [0, 0.54, 0.24], "pumper");
      assertTriple(part.port("leftHoseMouth", { nut }).at, [0.22, 0.54, 0], "left");
      assertTriple(part.port("rightHoseMouth", { nut }).at, [-0.22, 0.54, 0], "right");
      part.shifts("nut", { nut }, [0, 0, 0]);
    }
  });
  readPart(AutoMovieArchetypeFireHydrant.part({ ...size, nutTurn: 540 }), (part) => part.refuses({ nut: 810 }, { nut: -720 }));
});

test("sets a triangular sign forward of its post by the blank thickness", () => {
  for (const blankThickness of [0.006, 0.014])
    readPart(AutoMovieArchetypeSignPost.part({
      source: "specimen", head: 1, height: 2.2, blankThickness, diameter: 0.08, mass: 15,
      outline: [{ x: -0.4, y: -0.2 }, { x: 0.4, y: -0.2 }, { x: 0, y: 0.5 }],
    }), (part) => {
      part.stands("face", [0, 2.55, 0.04 + blankThickness]);
      part.spans([-0.4, 0, -0.04], [0.4, 2.9, 0.04 + blankThickness]);
    });
});

test("joins touching traffic cone collars without a zero-height shell between them", () => {
  const size = {
    source: "specimen", height: 0.9, base: 0.45, baseHeight: 0.06, foot: 0.36, tip: 0.07,
    wall: 0.008, mass: 5.4,
    collars: [{ below: 0.125, height: 0.125 }, { below: 0.25, height: 0.125 }],
  } as const;
  const cone = prepareArchetype(AutoMovieArchetypeTrafficCone.create(size));
  const strips = cone.model.parts.filter(({ id }) => id.startsWith("cone-"));
  assert.equal(strips.length, 4);
  const edges = strips.map(({ id }) => archetypeExtent(cone.reader, "y", [id]))
    .sort((a, b) => b.high - a.high);
  const expected = [0.9, 0.775, 0.65, 0.525, 0.06];
  for (const [i, { low, high }] of edges.entries()) {
    assertNear(high, expected[i]!, "top of strip");
    assertNear(low, expected[i + 1]!, "bottom of strip");
  }
  readPart(AutoMovieArchetypeTrafficCone.part(size), (part) => {
    assertNear(part.weigh().mass, 5.4, "mass with adjoining collars");
    assertNear(part.port("top").at[1], 0.9, "top with adjoining collars");
  });
});

test("omits or separates the cone collars without altering its tip", () => {
  for (const collars of [[], [{ below: 0.1, height: 0.12 }, { below: 0.35, height: 0.08 }]]) {
    const cone = AutoMovieArchetypeTrafficCone.part({
      source: "specimen", height: 0.9, base: 0.45, baseHeight: 0.06, foot: 0.36, tip: 0.07,
      wall: 0.008, mass: 5.4, collars, colors: { collar: "#dfdfdf" },
    });
    const fixture = openPartFixture({ cone });
    try {
      const ref = { target: "part-model", id: "cone" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const white = scene.materials.find(({ baseColor }) => baseColor.hex === "#dfdfdf");
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      // A hollow collar is split into convex cells. Group them by the solid they came from.
      const cells = scene.parts.filter(({ material }) => white && material === white.id);
      const stripes = new Map<string, string[]>();
      for (const { id } of cells) {
        const solid = id.match(/cone-\d+/)?.[0];
        assert.ok(solid, id);
        const group = stripes.get(solid) ?? [];
        group.push(id);
        stripes.set(solid, group);
      }
      assert.equal(stripes.size, collars.length);
      const bounds = [...stripes.values()].map((ids) => archetypeExtent(reader, "y", ids))
        .sort((a, b) => b.high - a.high);
      for (const [i, { low, high }] of bounds.entries()) {
        assertNear(low, i === 0 ? 0.68 : 0.47, "lower edge");
        assertNear(high, i === 0 ? 0.8 : 0.55, "upper edge");
      }
      assertNear(fixture.port("cone", "top").at[1], 0.9, "tip");
    } finally {
      fixture.close();
    }
  }
});

test("changes the tread of an unbedded kerb and stops a bag at its last upright edge", () => {
  for (const batterWidth of [0.02, 0.06])
    readPart(AutoMovieArchetypeKerb.part({
      form: { name: "raised", bedded: false }, length: 1.2, height: 0.16,
      depth: 0.2, batterWidth, batterHeight: 0.11, mass: 92,
    }), (part) => {
      part.spans([-0.6, 0, 0], [0.6, 0.16, 0.2]);
      part.stands("top", [0, 0.16, (0.2 - batterWidth) / 2]);
      part.stands("edge", [0, 0.16, 0.2 - batterWidth]);
    });
  for (const mass of [18, 28])
    readPart(AutoMovieArchetypeSandbag.part({ width: 0.36, edge: 0.079, height: 0.16, mass }), (part) => {
      assertNear(part.weigh().mass, mass, "fill");
      part.stands("edge", [0, 0.16, 0.281]);
      part.stands("top", [0, 0.16, 0.18]);
    });
  refusePart(AutoMovieArchetypeSandbag.part({ width: 0.36, edge: 0.08, height: 0.16 }), /edge|height/);
});

test("rejects a horizontal ladder, a mismatched bin and an overlong rope grip", () => {
  refusePart(AutoMovieArchetypeLadder.part({
    kind: "leaning", lean: 1, rungs: 7, spacing: 0.28, width: 0.46, rungDiameter: 0.03, mass: 9,
  }), /lean|rises from its foot/);
  refusePart(AutoMovieArchetypeBin.part({ kind: "wheelieBin", model: "2yd" }), /2yd|model/);
  const run = { length: 1.8, post: 0.08, sag: 0.18, height: 1.1, ropeDiameter: 0.04 };
  for (const gripLength of [0.2, 1.72])
    readPart(AutoMovieArchetypeRopeStanchions.part({ ...run, gripLength }), (part) => {
      assertNear(part.port("rope").at[1], 0.9, "grip");
      assertNear(part.port("leftEnd").at[0], 0.86, "attachment");
    });
  refusePart(AutoMovieArchetypeRopeStanchions.part({ ...run, gripLength: 1.73 }), /grip span fits between the posts/);
});

test("lowers a rope grip and its lowest surface together between fixed posts", () => {
  for (const sag of [0.08, 0.2]) {
    const rope = AutoMovieArchetypeRopeStanchions.part({
      height: 1.1, length: 2, post: 0.08, base: 0.38, ropeDiameter: 0.04, gripLength: 0.1, sag,
    });
    const fixture = openPartFixture({ rope });
    try {
      const ref = { target: "part-model", id: "rope" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      const ids = scene.parts.filter(({ id }) => id.includes("rope") && !id.includes("Post")).map(({ id }) => id);
      assert.ok(ids.length);
      assertNear(archetypeExtent(reader, "y", ids).low, 1.06 - sag, "lowest rope surface");
      assertTriple(fixture.port("rope", "rope").at, [0, 1.08 - sag, 0.19], "grip");
      assertTriple(fixture.port("rope", "leftEnd").at, [0.96, 1.08, 0.19], "left end");
      assertTriple(fixture.port("rope", "rightEnd").at, [-0.96, 1.08, 0.19], "right end");
    } finally {
      fixture.close();
    }
  }
});

test("raises the valve gate one stem lead per turn and stops at the full bore", () => {
  const valve = AutoMovieArchetypeValve.part({
    source: "specimen", height: 0.48, bore: 0.08, wheel: 0.32, pipeLength: 0.65,
    pipeWall: 0.008, bodyDiameter: 0.2, bodyLength: 0.23, bonnetDiameter: 0.13,
    bonnetHeight: 0.25, gateThickness: 0.03, stemLead: 0.008, stemDiameter: 0.024,
    rimDiameter: 0.02, spokeDiameter: 0.014, mass: 65,
  });
  readPart(valve, (part) => {
    for (const [wheel, rise] of [[0, 0], [360, 0.008], [1800, 0.04], [3600, 0.08]] as const) {
      assertNear(part.follows("gate", "wheel", wheel), rise, "lift");
      assertTriple(part.port("wheel", { wheel }).at, [0, 0.58, 0], "wheel");
    }
    part.refuses({ wheel: 3601 }, { wheel: -1 });
  });
});

test("keeps all boarding surfaces fixed as each tower wheel turns alone", () => {
  readPart(AutoMovieArchetypeLoadingTower.part(), (part) => {
    for (const wheel of ["left-front-wheel", "left-rear-wheel", "right-front-wheel", "right-rear-wheel"])
      for (const angle of [-90, 45, 360])
        for (const [name, expected] of [
          ["boarding", [0, 0.35, -1.575]], ["platform", [0, 2.7, 0]],
          ["door", [0, 2.7, 1.15]], ["gangway", [0, 2.7, 1.625]],
        ] as const)
          assertTriple(part.port(name, { [wheel]: angle }).at, expected, name);
  });
});

test("presses only one pay station key in the moved cabinet frame", () => {
  const pay = AutoMovieArchetypePayStation.part({
    sizes: "specimen", width: 0.52, height: 1.3, depth: 0.42, mass: 84,
    build: { spacer: 0.12, button: { radius: 0.013, proud: 0.005, travel: 0.003 } },
  });
  const keys = ["keyPlus", "keyMinus", "keyOk", "keyCancel"];
  readPart(mounted(pay, keys.map((key) => key + "Face"), keys), (part) => {
    part.stands("keyPlusFace", [1.1945, 1.798, 2.97], [1, 0, 0]);
    for (const pressed of keys)
      for (const key of keys)
        part.shifts(key + "Face", { [pressed]: 0.0015 }, [key === pressed ? -0.0015 : 0, 0, 0]);
  });
});

test("keeps the print on the outside of both folding panels on a rotated floor", () => {
  const sign = AutoMovieArchetypeFloorHazardPatch.part({
    kind: "wetFloorSign", height: 0.689, panel: 0.012, spread: 0.512, width: 0.33,
    build: { rise: 0.05, rod: 0.009, cap: 0.03 },
  });
  const fixture = openPartFixture({ sign: mounted(sign, [], ["frontFold", "backFold"]) });
  try {
    const ref = { target: "part-model", id: "sign" } as const;
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["pose"], sites: [] }));
    const fold = reader.joints.find(({ id }) => id.endsWith("frontFold"));
    assert.ok(fold);
    // The hinge is 600 mm high. A foot on the centre plane is 250 mm from vertical.
    for (const degrees of [0, 8, 20]) {
      const state = { [fold.id]: [degrees] };
      const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
      const angle = Math.atan2(0.25, 0.6) - degrees * Math.PI / 180;
      for (const [side, sign] of [["front", 1], ["back", -1]] as const)
        for (const [name, offset] of [["panel", 0.006], ["warning", 0.01206]] as const) {
          const pieces = pose.parts.filter(({ id }) => id.includes(`:${side}:${name}:`));
          assert.ok(pieces.length > 0, side + name);
          for (const piece of pieces) {
            assert.ok(piece.transform, piece.id);
            const { translation, rotation } = piece.transform;
            const x = 1 + sign * (0.325 * Math.sin(angle) + offset * Math.cos(angle));
            const y = 0.8 - 0.325 * Math.cos(angle) + offset * Math.sin(angle);
            assertTriple([translation.x, translation.y, translation.z], [x, y, 3], side + name);
            if (name === "warning") {
              const out = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
              assertTriple([out.x, out.y, out.z], [sign * Math.cos(angle), Math.sin(angle), 0], side);
            }
          }
        }
    }
  } finally {
    fixture.close();
  }
});

test("keeps every spoke radial as each handwheel turns through a quarter revolution", () => {
  for (const spokes of [3, 5]) {
    const valve = AutoMovieArchetypeValve.part({
      source: "specimen", height: 0.48, bore: 0.08, wheel: 0.32, pipeLength: 0.65,
      pipeWall: 0.008, bodyDiameter: 0.2, bodyLength: 0.23, bonnetDiameter: 0.13,
      bonnetHeight: 0.25, gateThickness: 0.03, stemLead: 0.008, stemDiameter: 0.024,
      rimDiameter: 0.02, spokeDiameter: 0.014, mass: 65, spokes,
    });
    const fixture = openPartFixture({ valve });
    try {
      const ref = { target: "part-model", id: "valve" } as const;
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["pose"], sites: [] }));
      const wheel = reader.joints.find(({ id }) => id.endsWith("wheel"));
      assert.ok(wheel);
      const initial = new Map<string, number>();
      for (const degrees of [0, 45, 90]) {
        const state: Record<string, number[]> = { [wheel.id]: [degrees] };
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        const bars = pose.parts.filter(({ id }) => id.includes("spoke") && id.endsWith("bar"));
        assert.equal(bars.length, spokes, pose.parts.map((p) => p.id).join(", "));
        for (const { id: name, transform } of bars) {
          assert.ok(transform);
          const { translation, rotation } = transform;
          if (degrees === 0) initial.set(name, Math.atan2(-translation.z, translation.x));
          const angle = initial.get(name)! + degrees * Math.PI / 180;
          const x = Math.cos(angle);
          const z = -Math.sin(angle);
          const along = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
          assertTriple([translation.x, translation.y, translation.z], [0.012 * x, 0.58, 0.012 * z], name);
          assertTriple([along.x, along.y, along.z], [x, 0, z], name);
        }
      }
      assert.equal(initial.size, spokes);
      const angles = [...initial.values()].sort((a, b) => a - b);
      for (let i = 1; i < spokes; ++i)
        assertNear(angles[i]! - angles[i - 1]!, 2 * Math.PI / spokes, "angle between spokes");
    } finally {
      fixture.close();
    }
  }
});

test("matches tower wheel axes exactly and rejects a band on the parallel rear axle", () => {
  const tower = AutoMovieArchetypeLoadingTower.part();
  const fixture = openPartFixture({ tower });
  try {
    const ref = { target: "part-model", id: "tower" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    for (const [side, x] of [["left", -1.18], ["right", 1.18]] as const)
      for (const [end, z] of [["front", 0.575], ["rear", -0.575]] as const) {
        const wheel = scene.parts.find(({ id }) => id.endsWith(`wheel-${side}-${end}`));
        assert.ok(wheel);
        const joint = reader.joints.find(({ id }) => id.endsWith(`${side}-${end}-wheel`));
        assert.ok(joint);
        for (const turn of [0, 47]) {
          const state = { [joint.id]: [turn] };
          const axle = archetypeExtent(reader, "x", [wheel.id], state);
          assertNear(axle.low, x - 0.08, "axle start");
          assertNear(axle.high, x + 0.08, "axle end");
          // Follow the same pair of opposite tread vertices as the faceted wheel turns.
          for (const degrees of [turn, turn + 90]) {
            const angle = degrees * Math.PI / 180;
            const along = { x: 0, y: Math.cos(angle), z: Math.sin(angle) };
            const centre = 0.44 * along.y + z * along.z;
            const { min, max } = requireArchetypeFixture(reader.read({
              type: "extent", geometry: "solids", parts: [wheel.id], state, along,
            }));
            assertNear(min, centre - 0.44, "opposite tread");
            assertNear(max, centre + 0.44, "tread");
          }
        }
      }
  } finally {
    fixture.close();
  }
  const drawn = tower.uses.drawn!;
  const part = drawn.part;
  assert.equal(part.type, "assembly");
  const front = part.bands!["left-front-wheel"]!;
  const rear = part.bands!["left-rear-wheel"]!;
  assert.ok("at" in front && "at" in rear);
  assert.equal(front.coaxialGap, 0);
  assert.equal(front.coaxialAngle, 0);
  const key = "left-front-wheel";
  const check = (position: IAutoMoviePartRef, wheel = part.uses[key]!) => {
    const uses = { ...part.uses, [key]: wheel };
    const bands = { ...part.bands, [key]: { ...front, at: position } };
    return {
      ...tower,
      uses: { ...tower.uses, drawn: { ...drawn, part: { ...part, uses, bands } } },
    };
  };
  refusePart(check(rear.at), /on link "left-rear-wheel" is not carried by turning joint "left-front-wheel"/);

  // Keep the original hinge and solid on the same link. Offset only the tread axis by 1 mm.
  const flange = AutoMovieArchetypePart.frame({
    mount: partPort([0, 0, 0], "base"),
    hub: partPort([0, 0, 0], "support"),
    offset: partPort([0.001, 0, 0]),
  });
  const hub = AutoMovieArchetypePart.assemble({
    base: "flange",
    uses: { flange: AutoMovieArchetypePart.use(flange), wheel: part.uses[key]! },
    joins: { hub: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("flange", "hub"), AutoMovieArchetypePart.ref("wheel", "joint/" + key)) },
    ports: { ["joint/" + key]: AutoMovieArchetypePart.ref("flange", "mount"), offset: AutoMovieArchetypePart.ref("flange", "offset") },
  });
  refusePart(check(AutoMovieArchetypePart.ref(key, "offset"), AutoMovieArchetypePart.use(hub)), /perpendicular separation .* exceeds coaxialGap 0 m/);
});

test("locates a translated sign face independently of its post", () => {
  const size = {
    source: "specimen", diameter: 0.08, head: 0.8, height: 2, blankThickness: 0.01, mass: 14,
    outline: [{ x: -0.25, y: 0.15 }, { x: 0.75, y: 0.15 }, { x: 0.1, y: 0.9 }],
  } as const;
  const sign = prepareArchetype(AutoMovieArchetypeSignPost.create(size));
  assertNear(archetypeExtent(sign.reader, "y", ["post"]).high, 2.6, "top of the post");
  assertNear(archetypeExtent(sign.reader, "y", ["sign"]).low, 2, "bottom of the blank");
  readPart(AutoMovieArchetypeSignPost.part(size), (post) => {
    post.stands("face", [0.2, 2.3, 0.05], [0, 0, 1]);
    post.stands("post", [0, 1, 0], [0, 0, 1]);
    post.spans([-0.2, 0, -0.04], [0.6, 2.6, 0.05]);
  });
});
