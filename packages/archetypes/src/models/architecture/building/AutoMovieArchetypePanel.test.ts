import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartOpening, IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { roundedBox } from "../../../internal/detail-forms/roundedBox";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { partFrame } from "../../../internal/part-templates/partFrame";
import { partPort } from "../../../internal/part-templates/partPort";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePanel } from "./AutoMovieArchetypePanel";

test("preserves physics, sites, and joints while adding distinct high-detail panels", () => {
  assertPartDualDetail({
    pivot: AutoMovieArchetypePanel.pivot(),
    doubleSwing: AutoMovieArchetypePanel.doubleSwing(),
    slide: AutoMovieArchetypePanel.slide(),
  });
});

test("aligns both guides and turns a supplied panel about either jamb", () => {
  for (const [hingeSide, x] of [["left", 0.48], ["right", -0.48]] as const) {
    const leaf = AutoMovieArchetypePanel.leaf({
      width: 1, height: 2, thickness: 0.04, hingeSide, material: "steel",
      weight: { type: "measured", kg: 19 },
    });
    const params = {
      hingeSide, openingWidth: 1, openingHeight: 2.1, bottomGap: 0.1,
      thickness: 0.04, range: [-90, 90] as const, guideGap: 0.0005,
    };
    const pivot = AutoMovieArchetypePanel.pivot({ ...params, leaf });
    readPart({
      ...pivot,
      ports: {
        ...pivot.ports,
        hinge: AutoMovieArchetypePart.ref("leaf", "hinge"),
        guide: AutoMovieArchetypePart.ref("leaf", "guide"),
      },
    }, (panel) => {
      panel.spans([-0.5, 0.1, -0.02], [0.5, 2.1, 0.02]);
      panel.stands("hinge", [x, 0.5, 0]);
      panel.stands("guide", [x, 1.7, 0]);
      assert.ok(Math.abs(panel.weigh().mass - 19) <= 1e-9);
      for (const swing of [-90, 90]) {
        panel.shifts("hinge", { swing }, [0, 0, 0]);
        panel.shifts("guide", { swing }, [0, 0, 0]);
      }
      panel.refuses({ swing: 91 }, { swing: -91 });
    });
    const missing = { ...leaf, ports: { hinge: leaf.ports!.hinge! } };
    refusePart(AutoMovieArchetypePanel.pivot({ ...params, leaf: missing }), /guide/);
    readPart(AutoMovieArchetypePanel.pivot({ ...params, leaf: missing, guideGap: null }), (panel) => {
      assert.ok(Math.abs(panel.weigh().mass - 19) <= 1e-9);
    });
  }
});

test("leaves the requested jamb and meeting gaps between opposing panel leaves", () => {
  const pair = AutoMovieArchetypePanel.doubleSwing({
    openingWidth: 1.5, leafHeight: 1.2, bottomGap: 0.4, thickness: 0.04,
    jambGap: 0.02, meetingGap: 0.06, swing: 75, material: "wood",
  });
  readPart({
    ...pair,
    ports: {
      ...pair.ports,
      left: AutoMovieArchetypePart.ref("leftLeaf", "hinge"),
      right: AutoMovieArchetypePart.ref("rightLeaf", "hinge"),
    },
  }, (panels) => {
    panels.spans([-0.73, 0.4, -0.02], [0.73, 1.6, 0.02]);
    panels.stands("left", [0.71, 0.64, 0], [0, 1, 0]);
    panels.stands("right", [-0.71, 0.64, 0], [0, -1, 0]);
    // Two 700 mm leaves leave 60 mm between their meeting edges.
    assert.ok(Math.abs(panels.weigh().mass - 40.32) <= 1e-9);
    panels.refuses({ leftSwing: 76 }, { rightSwing: -76 });
    panels.shifts("left", { leftSwing: -75, rightSwing: 75 }, [0, 0, 0]);
    panels.shifts("right", { leftSwing: 75, rightSwing: -75 }, [0, 0, 0]);
  });
});

test("slides the carrier to the stated stop without changing its height", () => {
  const slide = AutoMovieArchetypePanel.slide({
    openingWidth: 1.2, openingHeight: 2, thickness: 0.05, travel: 1.4, material: "steel",
  });
  readPart({
    ...slide,
    ports: { ...slide.ports, centre: AutoMovieArchetypePart.ref("leaf", "carrier") },
  }, (panel) => {
    panel.spans([-0.6, 0, -0.025], [0.6, 2, 0.025]);
    panel.stands("centre", [0, 1, 0]);
    for (const open of [0.7, 1.4]) panel.shifts("centre", { open }, [open, 0, 0]);
    panel.refuses({ open: 1.41 }, { open: -0.01 });
  });
});

test("fits an offset frame and carries the panel face on either jamb with a replacement drawing", () => {
  for (const [hingeSide, sign] of [["left", 1], ["right", -1]] as const) {
    const turn = sign === 1 ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y;
    const jamb = 0.2 + 0.48 * sign;
    const ports = { mount: partPort([0, 0, 0], "base"), jamb: partPort([jamb, 0.5, 0], "support", turn) };
    const sites = {
      passage: {
        frame: partFrame([0.2, 0, 0]), surface: { type: "rectangle", width: 1, depth: 0.04 },
        width: 1, height: 2.1,
      },
    } as const;
    const params = { hingeSide, openingWidth: 1, openingHeight: 2.1, thickness: 0.04, bottomGap: 0.1 };
    refusePart(AutoMovieArchetypePanel.pivot({ ...params, frame: AutoMovieArchetypePart.frame(ports, sites) }), /guide/);
    const frame = AutoMovieArchetypePart.frame({ ...ports, guide: partPort([jamb, 1.7, 0], "both", turn) }, sites);
    const leaf = AutoMovieArchetypePanel.leaf({ width: 1, height: 2, thickness: 0.04, hingeSide, drawing: roundedBox(0.16) });
    const fixture = openPartFixture({
      stock: { part: AutoMovieArchetypePanel.pivot({ ...params, frame }), detail: "high" },
      custom: { part: AutoMovieArchetypePanel.pivot({ ...params, frame, leaf }), detail: "high" },
    });
    try {
      const geometry = (id: string) =>
        requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts.map((part) => part.geometry);
      assert.notDeepEqual(geometry("stock"), geometry("custom"));
      assert.deepEqual(fixture.weigh("stock"), fixture.weigh("custom"));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(
        { target: "part-model", id: "custom" }, { tables: ["pose"], sites: [] },
      ));
      for (const angle of [0, 30, 90]) {
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state: { swing: [angle] } }));
        const front = pose.affordances.find(({ id }) => id === "push");
        assert.ok(front);
        const radians = angle * Math.PI / 180;
        const { x, y, z } = front.frame.translation;
        assertNear(x, jamb + sign * (0.02 * Math.sin(radians) - 0.48 * Math.cos(radians)), "face x");
        assertNear(y, 1.1, "face height");
        assertNear(z, 0.48 * Math.sin(radians) + 0.02 * Math.cos(radians), "face z");
      }
    } finally {
      fixture.close();
    }
  }
});

test("keeps an independently supplied right leaf upright and opens both meeting edges towards the traveller", () => {
  const panel = (side: "left" | "right", x: number, kg: number) => {
    const leaf = AutoMovieArchetypePanel.leaf({
      width: 0.7, height: 1.2, thickness: 0.04, hingeSide: side, weight: { type: "measured", kg },
    });
    return { ...leaf, ports: { ...leaf.ports, meeting: partPort([x, 0, 0]) } };
  };
  const params = {
    openingWidth: 1.5, leafHeight: 1.2, bottomGap: 0.4, thickness: 0.04,
    jambGap: 0.02, meetingGap: 0.06, swing: 75,
    rightLeaf: panel("right", 0.35, 15),
  };
  readPart(AutoMovieArchetypePanel.doubleSwing(params), (pair) => {
    pair.spans([-0.73, 0.4, -0.02], [0.73, 1.6, 0.02]);
    assertNear(pair.weigh().mass, 35.16, "one default leaf and one replacement");
  });
  const pair = AutoMovieArchetypePanel.doubleSwing({ ...params, leftLeaf: panel("left", -0.35, 17) });
  readPart({
    ...pair,
    ports: {
      ...pair.ports, left: AutoMovieArchetypePart.ref("leftLeaf", "meeting"), right: AutoMovieArchetypePart.ref("rightLeaf", "meeting"),
    },
  }, (doors) => {
    assertNear(doors.weigh().mass, 32, "two independently weighed replacements");
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      doors.stands(side, [0.03 * sign, 1, 0]);
      for (const angle of [-75, 30, 75]) {
        const state = { [side + "Swing"]: angle };
        const radians = angle * Math.PI / 180;
        const edge = doors.port(side, state);
        assertNear(edge.at[0], sign * (0.71 - 0.68 * Math.cos(radians)), "meeting edge x");
        assertNear(edge.at[1], 1, "meeting edge height");
        assertNear(edge.at[2], 0.68 * Math.sin(radians), "meeting edge z");
        doors.shifts(sign === 1 ? "right" : "left", state, [0, 0, 0]);
      }
    }
  });
});

test("slides an independent panel by its offset carrier and identifies a missing carrier", () => {
  const panel = AutoMovieArchetypePanel.leaf({ width: 0.9, height: 2, thickness: 0.05, weight: { type: "measured", kg: 23 } });
  const params = { openingWidth: 1, openingHeight: 2.2, travel: 1.2 };
  refusePart(AutoMovieArchetypePanel.slide({ ...params, leaf: panel }), /carrier/);
  const leaf = {
    ...panel,
    ports: {
      carrier: partPort([0.1, 0.1, 0], "base", PART_FRAMES.Y_TO_POS_X_ROLL),
      centre: partPort([0, 0, 0]),
    },
  };
  const slide = AutoMovieArchetypePanel.slide({ ...params, leaf });
  readPart({ ...slide, ports: { ...slide.ports, centre: AutoMovieArchetypePart.ref("leaf", "centre") } }, (door) => {
    assertNear(door.weigh().mass, 23, "supplied panel");
    door.stands("centre", [-0.1, 1, 0]);
    for (const open of [0.6, 1.2]) door.shifts("centre", { open }, [open, 0, 0]);
    door.refuses({ open: 1.201 });
  });
});

test("keeps the guide and carrier aligned when the opening turns with its parent", () => {
  const turn = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const;
  const hall = AutoMovieArchetypePart.frame({
    jamb: partPort([2, 0.3, -1], "support", turn),
    track: partPort([5, 0.3, 2], "support", turn),
  });
  const slide = AutoMovieArchetypePanel.slide({
    openingWidth: 1, openingHeight: 2.2, travel: 1.2,
    leaf: {
      ...AutoMovieArchetypePanel.leaf({ width: 0.9, height: 2, thickness: 0.05 }),
      ports: {
        carrier: partPort([0.1, 0.1, 0], "base", PART_FRAMES.Y_TO_POS_X_ROLL),
        centre: partPort([0, 0, 0]),
      },
    },
  });
  for (const [hingeSide, sign] of [["left", 1], ["right", -1]] as const) {
    const leaf = AutoMovieArchetypePanel.leaf({ hingeSide, width: 1, height: 2, thickness: 0.04 });
    const pivot = AutoMovieArchetypePanel.pivot({
      hingeSide, openingWidth: 1, openingHeight: 2.1, bottomGap: 0.1, thickness: 0.04, range: [0, 90],
      leaf: {
        ...leaf,
        ports: { ...leaf.ports, face: partPort([0, 0, 0.02], "both", PART_FRAMES.Y_TO_POS_Z) },
      },
    });
    const doors = AutoMovieArchetypePart.assemble({
      base: "hall",
      uses: {
        hall: AutoMovieArchetypePart.use(hall),
        pivot: AutoMovieArchetypePart.use({
          ...pivot,
          ports: { ...pivot.ports, face: AutoMovieArchetypePart.ref("leaf", "face"), guide: AutoMovieArchetypePart.ref("leaf", "guide") },
        }),
        slide: AutoMovieArchetypePart.use({ ...slide, ports: { ...slide.ports, centre: AutoMovieArchetypePart.ref("leaf", "centre") } }),
      },
      joins: {
        hinged: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hall", "jamb"), AutoMovieArchetypePart.ref("pivot", "mount")),
        sliding: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hall", "track"), AutoMovieArchetypePart.ref("slide", "mount")),
      },
      ports: {
        face: AutoMovieArchetypePart.ref("pivot", "face"), guide: AutoMovieArchetypePart.ref("pivot", "guide"), centre: AutoMovieArchetypePart.ref("slide", "centre"),
      },
      controls: { swing: AutoMovieArchetypePart.ref("pivot", "swing"), open: AutoMovieArchetypePart.ref("slide", "open") },
    });
    for (const detail of ["low", "high"] as const)
      readPart({ part: doors, detail }, (assembly) => {
        for (const [swing, open] of [[0, 0], [30, 0.6], [90, 1.2]] as const) {
          const radians = swing * Math.PI / 180;
          const sin = Math.sin(radians);
          const cos = Math.cos(radians);
          const face = assembly.port("face", { swing, open });
          const x = sign * (0.48 * (1 - cos) + 0.02 * sin);
          assertTriple(face.at, [2 + 0.48 * sin + 0.02 * cos, 1.4, -1 - x], "turned leaf");
          assertTriple(face.out, [cos, 0, -sign * sin], "turned normal");
          assertTriple(assembly.port("guide", { swing, open }).at, [2, 2, -1 - sign * 0.48], "guide");
          assertTriple(assembly.port("centre", { swing, open }).at, [5, 1.3, 2.1 - open], "offset carrier");
        }
        assembly.refuses({ swing: 91 }, { open: 1.21 });
      });
  }
});

test.each(["yaw", "tilt"] as const)("turns a guide-mounted leaf around the local hinge after %s", (orientation) => {
  const yaw = orientation === "yaw";
  const hall = AutoMovieArchetypePart.frame({
    jamb: partPort([2, 0.3, -1], "support",
      yaw ? { turns: [{ axis: "y", degrees: 90 }] } : PART_FRAMES.Y_TO_POS_Z),
  });
  // A quarter turn about Y sends +Z to +X. A quarter turn about X sends +Y to +Z.
  const installed = (x: number, y: number, z: number): [number, number, number] =>
    yaw ? [2 + z, 0.3 + y, -1 - x] : [2 + x, 0.3 - z, -1 + y];
  for (const [hingeSide, sign] of [["left", 1], ["right", -1]] as const) {
    const leaf = AutoMovieArchetypePanel.leaf({ width: 1, height: 2, thickness: 0.04, hingeSide });
    const supplied = AutoMovieArchetypePart.use(leaf, { slot: { demand: { mount: "guide" } } });
    const pivot = AutoMovieArchetypePanel.pivot({
      openingWidth: 1, openingHeight: 2.1, bottomGap: 0.1, thickness: 0.04,
      hingeSide, range: [-90, 90], leaf: supplied,
    });
    assert.deepEqual(pivot.uses.leaf, supplied);
    assert.deepEqual(pivot.joins.swing?.to, AutoMovieArchetypePart.ref("leaf", "hinge"));
    const mounted = AutoMovieArchetypePart.assemble({
      base: "hall",
      uses: {
        hall: AutoMovieArchetypePart.use(hall),
        panel: AutoMovieArchetypePart.use({
          ...pivot,
          ports: { ...pivot.ports, hinge: AutoMovieArchetypePart.ref("leaf", "hinge"), guide: AutoMovieArchetypePart.ref("leaf", "guide") },
        }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hall", "jamb"), AutoMovieArchetypePart.ref("panel", "mount")) },
      controls: { open: AutoMovieArchetypePart.ref("panel", "swing") },
      ports: { hinge: AutoMovieArchetypePart.ref("panel", "hinge"), guide: AutoMovieArchetypePart.ref("panel", "guide") },
      sites: { push: AutoMovieArchetypePart.ref("panel", "push") },
    });
    const fixture = openPartFixture({ receiver: mounted });
    try {
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(
        { target: "part-model", id: "receiver" }, { tables: ["pose"], sites: [] },
      ));
      for (const open of [-90, -30, 0, 45, 90]) {
        const pin = fixture.port("receiver", "hinge", { open });
        assertTriple(pin.at, installed(sign * 0.48, 0.5, 0), "lower hinge");
        assertTriple(pin.out, yaw ? [0, sign, 0] : [0, 0, sign], "local hinge axis");
        assertTriple(fixture.port("receiver", "guide", { open }).at,
          installed(sign * 0.48, 1.7, 0), "upper guide");
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state: { open: [open] } }));
        const face = pose.affordances.find(({ id }) => id === "push");
        assert.ok(face);
        const { x, y, z } = face.frame.translation;
        const radians = open * Math.PI / 180;
        const sin = Math.sin(radians);
        const cos = Math.cos(radians);
        assertTriple([x, y, z], installed(
          sign * (0.48 * (1 - cos) + 0.02 * sin),
          1.1,
          0.48 * sin + 0.02 * cos,
        ), "receiver push face");
      }
    } finally {
      fixture.close();
    }
  }
});

test("publishes each panel's return coefficients and releases only sprung joints", () => {
  for (const spring of [undefined, { stiffness: 18, damping: 3 }, { stiffness: 24, damping: 3 },
    { stiffness: 24, damping: 5 }]) {
    const options = spring ? { spring } : {};
    const fixture = openPartFixture({ pivot: AutoMovieArchetypePanel.pivot(options), pair: AutoMovieArchetypePanel.doubleSwing(options) });
    try {
      for (const [id, group, names] of [
        ["pivot", "leaf", ["swing"]],
        ["pair", "leaves", ["leftSwing", "rightSwing"]],
      ] as const) {
        const rig = requireArchetypeFixture(
          fixture.compiler.model.product({ target: "part-model", id }, { type: "statedRig" }),
        );
        assert.deepEqual((rig?.coordinates ?? []).map(({ coordinate, stiffness, damping, rest }) =>
          [coordinate.of, stiffness, damping, rest]),
        spring ? names.map((name) => [name, spring.stiffness, spring.damping, 0]) : []);
        assert.deepEqual(rig?.loose ?? [], spring ? [{ type: "joints", id: group, joints: names }] : []);
      }
    } finally {
      fixture.close();
    }
  }
});

test("centres a panel cut on its opening with and without a sill", () => {
  const install = (cut: IAutoMoviePartOpening["cut"]) => {
    const space: IAutoMoviePartSpace = {
      type: "space", id: "gallery", places: [],
      draw: {
        family: "gallery",
        units: { opening: "m", sill: "m" },
        fixed: { opening: 2, sill: 0.75 },
      },
      layout: {
        type: "environment", id: "layout",
        entries: [{
          type: "place", id: "hall",
          content: {
            type: "building", wallThickness: 0.2, slabThickness: 0.1,
            finish: { color: "#ffffff" },
            levels: [{
              id: "ground", height: 3,
              rooms: [
                { id: "west", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
                { id: "east", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
              ],
              openings: [{
                id: "door", kind: "door", wall: { from: "west", to: "east" },
                fill: { type: "void", width: 2, height: 2 },
              }],
            }],
          },
        }],
      },
      openings: [{
        path: ["hall", "ground", "door"], mount: "mount", controls: ["open"],
        use: AutoMovieArchetypePart.use(AutoMovieArchetypePanel.slide({ openingWidth: 2, openingHeight: 2 })), cut,
      }],
    };
    return AutoMovieGeometryModel.resolvePartSpace({ space });
  };
  const plain = install(AutoMovieArchetypePanel.cutProfile(1.5, 2));
  assert.ok(plain.success, JSON.stringify(plain.success || plain.errors));
  const level = plain.value.openings[0]!;
  assert.deepEqual(level.cut, [[-0.75, 0], [0.75, 0], [0.75, 2], [-0.75, 2]]);
  const offset = install(AutoMovieArchetypePanel.cutProfile({ dimension: "opening" }, 1, { dimension: "sill" }));
  assert.ok(offset.success, JSON.stringify(offset.success || offset.errors));
  const raised = offset.value.openings[0]!;
  assert.deepEqual(raised.cut, [[-1, 0.75], [1, 0.75], [1, 1.75], [-1, 1.75]]);
  assert.deepEqual(raised.worldFrame, level.worldFrame);
  const invalid = install(AutoMovieArchetypePanel.cutProfile(-1, 0));
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["range", ["openings", 0, "cut", "width"], -1],
    ["range", ["openings", 0, "cut", "height"], 0],
  ]);
  assert.deepEqual(invalid.value?.openings, []);
});

test("retains the supplied panel's slot requirements when adding a hinge", () => {
  const leaf = AutoMovieArchetypePanel.leaf({ width: 0.8, height: 2, thickness: 0.04 });
  const use = AutoMovieArchetypePart.use(leaf, {
    slot: { demand: { sites: { latchPad: { surface: "patch" } } } },
  });
  refusePart(AutoMovieArchetypePanel.pivot({ leaf: use, guideGap: null }), /latchPad/);
  refusePart(AutoMovieArchetypePanel.doubleSwing({ leftLeaf: use }), /latchPad/);
  refusePart(AutoMovieArchetypePanel.doubleSwing({ rightLeaf: use }), /latchPad/);
  const absent = AutoMovieArchetypePart.use(leaf, { slot: { demand: { mount: "alignmentPin" } } });
  refusePart(AutoMovieArchetypePanel.pivot({ leaf: absent, guideGap: null }), /alignmentPin/);
  refusePart(AutoMovieArchetypePanel.doubleSwing({ leftLeaf: absent }), /alignmentPin/);
  refusePart(AutoMovieArchetypePanel.doubleSwing({ rightLeaf: absent }), /alignmentPin/);
  const guide = AutoMovieArchetypePart.use(leaf, { slot: { demand: { mount: "guide" } } });
  const pair = AutoMovieArchetypePanel.doubleSwing({ leftLeaf: guide, rightLeaf: guide });
  for (const [name, join] of [["leftLeaf", "leftSwing"], ["rightLeaf", "rightSwing"]] as const) {
    assert.deepEqual(pair.uses[name], guide);
    assert.deepEqual(pair.joins[join]?.to, AutoMovieArchetypePart.ref(name, "hinge"));
  }
});
