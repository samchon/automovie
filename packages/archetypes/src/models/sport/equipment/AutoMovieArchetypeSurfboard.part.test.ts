import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeSurfboard } from "./AutoMovieArchetypeSurfboard";

const board = {
  model: "specimen", length: 2, width: 0.6, thickness: 0.08, massKg: 3.2,
  deckLength: 1, deckWidth: 0.48, frontWidth: 0.51, rearWidth: 0.54,
  gauge: 0.3, tailWidth: 0.4, tailBlock: 0.18, tipWidth: 0.06,
  noseWidth: 0.35, tipThickness: 0.03, gaugeThickness: 0.05,
  noseRise: 0.05, noseRocker: 0.16, tailRise: 0.015, tailRocker: 0.065,
  railRound: 0.018, gaugeRound: 0.012, tipRound: 0.007,
  finHeight: 0.12, finInset: 0.1, finBase: 0.1, finRoot: 0.006, finThickness: 0.008,
  finSweep: 0.06, finTip: 0.024, finMass: 0.07, sideFinInset: 0.35, sideFinSpacing: 0.24,
  colors: { board: "#045642", fins: "#970329" },
} as const;

test("fits a single centre fin under a deck with measured rider contacts", () => {
  const single = AutoMovieArchetypeSurfboard.part({
    ...board, fins: "single", proneBehind: 0.1, trunkLength: 0.56, palmAhead: 0.25,
    palmSpacing: 0.32, palmWidth: 0.09, palmLength: 0.17,
    frontFoot: 0.36, rearFoot: 0.31, footLength: 0.24,
  });
  const fixture = openPartFixture({ single });
  try {
    assertNear(fixture.weigh("single").mass, 3.27, "one fin");
    assert.equal(tallyPartColors(fixture, "single")["#970329"], 1);
    const rig = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "single" }, { type: "statedRig" },
    ));
    for (const [name, x, z, width, depth] of [
      ["prone", 0, 0.1, 0.48, 0.56],
      ["leftPush", -0.16, -0.25, 0.09, 0.17],
      ["rightPush", 0.16, -0.25, 0.09, 0.17],
      ["frontStance", 0, -0.36, 0.48, 0.24],
      ["rearStance", 0, 0.31, 0.48, 0.24],
    ] as const) {
      assertTriple(fixture.port("single", name).at, [x, 0.08, z], name);
      const patch = rig?.sites?.find(({ id }) => id === name)?.surface;
      assert.ok(patch?.type === "patch");
      const xs = patch.outline.map((point) => point.x);
      const zs = patch.outline.map((point) => point.z);
      assertNear(Math.max(...xs) - Math.min(...xs), width, name);
      assertNear(Math.max(...zs) - Math.min(...zs), depth, name);
    }
  } finally {
    fixture.close();
  }
  readPartPieces(single, (extent) => {
    assertNear(extent("finMiddle").y.low, -0.08, "tip below tail");
    assertNear(extent("finMiddle").y.high, 0.046, "buried root");
  });
});

test("sinks a surfboard's fins into both slopes of the tail", () => {
  const thruster = AutoMovieArchetypeSurfboard.part({ ...board, fins: "thruster" });
  readPartPieces(thruster, (extent) => {
    // The middle root is halfway from the gauge to the end, the others halfway
    // from the flat deck to the gauge. Their heights follow different slopes.
    const centre = extent("finMiddle");
    assertNear(centre.y.low, 0.04 - 0.12, "middle tip");
    assertNear(centre.y.high, 0.04 + 0.006, "middle root");
    assertNear(centre.x.size, 0.008, "foil");
    for (const [name, x] of [["finLeft", -0.12], ["finRight", 0.12]] as const) {
      const fin = extent(name);
      assertNear((fin.x.high + fin.x.low) / 2, x, name);
      assertNear(fin.y.high, 0.0075 + 0.006, name);
      assertNear(fin.y.low, 0.0075 - 0.12, name);
    }
    assertNear(extent("nose").y.high, 0.19, "nose rocker");
    assertNear(extent("tail").y.high, 0.095, "tail rocker");
  });
  const fixture = openPartFixture({ thruster, bare: AutoMovieArchetypeSurfboard.part(board) });
  try {
    assertNear(fixture.weigh("thruster").mass, 3.41, "three fins");
    assertNear(fixture.weigh("bare").mass, 3.2, "without fins");
    assertTriple(fixture.port("thruster", "leftRail").at, [-0.3, 0.018, 0], "rail");
    assert.deepEqual(tallyPartColors(fixture, "thruster"), { "#045642": 3, "#970329": 3 });
    assert.deepEqual(tallyPartColors(fixture, "bare"), { "#045642": 3 });
  } finally {
    fixture.close();
  }
});

test("refuses side fins outside the surfboard", () =>
  refusePart(AutoMovieArchetypeSurfboard.part({ ...board, fins: "side", sideFinSpacing: 1 }), /project|ray|enter|miss/i));

test.each(["length", "width", "thickness"] as const)(
  "requires the specimen surfboard's %s",
  (name) => refusePart(AutoMovieArchetypeSurfboard.part({ ...board, [name]: undefined }), new RegExp(name)),
);

test("draws both palms on the deck and projects the single fin from below the tail", () => {
  const stock = AutoMovieArchetypeSurfboard.part({ fins: "single" });
  const tail = stock.uses["board/tail"]!.part;
  assert.ok(tail.type === "leaf");
  assert.deepEqual(tail.ports?.["solid/finMiddle"]?.project, { type: "enter", toward: [0, 1, 0] });
  assert.deepEqual(stock.joins["board/finMiddle"]?.from, AutoMovieArchetypePart.ref("board/tail", "solid/finMiddle"));
  const single = AutoMovieArchetypeSurfboard.part({
    ...board, fins: "single", palmAhead: { dimension: "ahead" }, palmSpacing: { dimension: "apart" },
  });
  const fixture = openPartFixture({
    single: AutoMovieArchetypePart.use(single, {
      draw: { family: "push", units: { ahead: "m", apart: "m" }, fixed: { ahead: 0.22, apart: 0.36 } },
    }),
  });
  try {
    assertNear(fixture.weigh("single").mass, 3.27, "board with one fin");
    assertTriple(fixture.port("single", "leftPush").at, [-0.18, 0.08, -0.22], "left palm");
    assertTriple(fixture.port("single", "rightPush").at, [0.18, 0.08, -0.22], "right palm");
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeSurfboard.part({ ...board, palmAhead: 0.22 }), /palmSpacing/);
  refusePart(AutoMovieArchetypeSurfboard.part({ ...board, palmSpacing: 0.36 }), /palmAhead/);
});
