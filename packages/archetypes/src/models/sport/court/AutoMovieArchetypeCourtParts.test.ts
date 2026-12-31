import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBasketballHoop } from "./AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeBowlingLane } from "./AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "./AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "./AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "./AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "./AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeTennisNet } from "./AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVaultingTable } from "./AutoMovieArchetypeVaultingTable";
import { AutoMovieArchetypeVolleyballNet } from "./AutoMovieArchetypeVolleyballNet";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-4,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("sets the board, supporting arm and tapered basket from the hoop measurements", () => {
  const makeHoop = (pitch: number) => AutoMovieArchetypeBasketballHoop.part({
    width: 1.8, board: 1.05, thickness: 0.04, height: 3, ring: 0.46, bar: 0.02,
    offset: 0.15, drop: 0.2, hold: 90, massKg: 52, hemLoops: true,
    basket: { loops: 4, length: 0.42, mouth: 0.28, twine: 0.004, pitch },
    pole: { radius: 0.08, behind: 0.9 },
    colors: { board: "#ddeecc", pole: "#222222", ring: "#d82a00", net: "#ececeb" },
  });
  const hoop = makeHoop(0.08);
  const fixture = openPartFixture({ hoop });
  try {
    near(fixture.weigh("hoop").mass, 52, "whole hoop", 1e-9);
    near(fixture.port("hoop", "board").at[1], 3.325, "board centre");
    const colors = tallyPartColors(fixture, "hoop");
    assert.equal(colors["#ddeecc"], 1);
    assert.equal(colors["#222222"], 2);
    assert.equal(colors["#d82a00"], 2);
    assert.ok(colors["#ececeb"]! > 0);
  } finally {
    fixture.close();
  }
  let coarse = 0;
  readPartPieces(hoop, (extent, points) => {
    const board = extent("backboard");
    near(board.x.size, 1.8, "board width");
    near(board.y.low, 2.8, "board foot");
    near(board.y.high, 3.85, "board head");
    near(board.z.size, 0.04, "board thickness");
    const arm = extent("poleArm");
    near(arm.z.low, -0.9, "pole axis");
    near(arm.z.high, -0.04, "back of board");
    near(arm.x.size, 0.16, "arm diameter");
    near(extent("net").y.high, 2.98, "under the rim");
    near(extent("net").y.low, 2.56, "mouth");
    const mouth = points("net").filter(([, y]) => Math.abs(y - 2.56) < 1e-6);
    const radii = mouth.map(([x, , z]) => Math.hypot(x, z - 0.38));
    near(Math.max(...radii), 0.14, "mouth radius");
    near(Math.min(...radii), 0.136, "inside the twine");
    coarse = points("strings").length;
  });
  readPartPieces(makeHoop(0.04), (_, points) => assert.ok(points("strings").length > coarse));
});

test("places the grips and net loops about the same rim on a custom hoop", () => {
  const sizes = { ring: 0.46, bar: 0.02, height: 3, offset: 0.15, hemLoops: true };
  readPart(AutoMovieArchetypeBasketballHoop.part({ ...sizes, hold: 90, basket: { loops: 4 } }), (hoop) => {
    hoop.stands("leftRimGrip", [0.24, 2.99, 0.38], [1, 0, 0]);
    hoop.stands("rightRimGrip", [-0.24, 2.99, 0.38], [-1, 0, 0]);
    hoop.stands("loop1", [0.24, 2.98, 0.38]);
    hoop.stands("loop2", [0, 2.98, 0.14]);
  });
  const root: number = Math.sqrt(0.75);
  readPart(AutoMovieArchetypeBasketballHoop.part({ ...sizes, hold: 30, basket: { loops: 6 } }), (hoop) => {
    hoop.stands("leftRimGrip", [0.12, 2.99, 0.38 + 0.24 * root], [0.5, 0, root]);
    hoop.stands("rightRimGrip", [-0.12, 2.99, 0.38 + 0.24 * root], [-0.5, 0, root]);
    for (const [loop, across, ahead] of [
      [0, 0, 1], [1, root, 0.5], [2, root, -0.5], [3, 0, -1], [4, -root, -0.5], [5, -root, 0.5],
    ] as const)
      hoop.stands(`loop${loop}`, [0.24 * across, 2.98, 0.38 + 0.24 * ahead]);
  });
});

test("rounds the nose of a vaulting table along its stated quarter oval", () => {
  for (const [length, noseLength, noseDrop] of [[1.1, 0.5, 0.2], [1.3, 0.3, 0.12]] as const)
    readPartPieces(AutoMovieArchetypeVaultingTable.part({
      length, noseLength, noseDrop, height: 1.2, width: 0.9, topThickness: 0.3,
    }), (extent, points) => {
      const what: string = `${noseLength} m by ${noseDrop} m`;
      const top = extent("top");
      near(top.x.size, 0.9, `${what} width`);
      near(top.y.low, 0.9, `${what} underside`);
      near(top.y.high, 1.2, `${what} height`);
      near(top.z.low, -length / 2, `${what} front`);
      near(top.z.high, length / 2, `${what} rear`);
      // Every corner over the oval's middle height and before its middle lies on it.
      const [level, middle] = [1.2 - noseDrop, noseLength - length / 2];
      const nose = points("top").filter(([, y, z]) => y > level + 1e-6 && z < middle - 1e-6);
      assert.ok(nose.length >= 8, `${what} has ${nose.length} corners`);
      for (const [, y, z] of nose)
        near(Math.hypot((y - level) / noseDrop, (z - middle) / noseLength), 1, `${what} corner`);
    });
});

test("declares basketball hoop, bowling lane, cue table and vaulting table parts", () => {
  readPart(
    AutoMovieArchetypeBasketballHoop.part({ pole: { radius: 0.08, behind: 0.9 }, hemLoops: true }),
    (hoop) => {
      near(hoop.weigh().mass, 40, "basketball hoop mass");
      for (const site of ["board", "rimMouth", "rimGrip", "leftRimGrip", "rightRimGrip", "loop0"]) {
        assert.ok(hoop.sites().includes(site), `missing ${site}`);
      }
      near(hoop.port("rimMouth").at[1], 3.05 - 0.009, "rim mouth height");
    },
  );

  readPart(AutoMovieArchetypeBowlingLane.part(), (lane) => {
    near(lane.weigh().mass, 1000, "bowling lane mass");
    for (const site of ["approach", "lane", "leftGutter", "rightGutter", "foulLine", "pin1", "pin10"]) {
      assert.ok(lane.sites().includes(site), `missing ${site}`);
    }
    lane.stands("foulLine", [0, 0, 0], [0, 0, 1]);
  });

  readPart(AutoMovieArchetypeCueTable.part(), (table) => {
    near(table.weigh().mass, 300, "cue table mass");
    assert.deepEqual(table.sites(), [
      "footLeftPocket",
      "footRail",
      "footRightPocket",
      "headLeftPocket",
      "headRail",
      "headRightPocket",
      "leftPocket",
      "leftRail",
      "rightPocket",
      "rightRail",
      "top",
    ]);
  });

  readPart(AutoMovieArchetypeVaultingTable.part({ kind: "women" }), (vault) => {
    near(vault.weigh().mass, 80, "vaulting table mass");
    assert.deepEqual(vault.sites(), ["top"]);
    near(vault.port("top").at[1], 1.25, "women vaulting table height");
  });
});

test("declares padel court, squash court, table tennis table, tennis net and volleyball net parts", () => {
  readPart(AutoMovieArchetypePadelCourt.part(), (padel) => {
    near(padel.weigh().mass, 8000, "padel court mass");
    assert.deepEqual(padel.sites(), ["end", "far", "net"]);
    near(padel.port("net").at[1], 0.88, "padel net height");
  });

  readPart(AutoMovieArchetypeSquashCourt.part(), (squash) => {
    near(squash.weigh().mass, 20000, "squash court mass");
    assert.deepEqual(squash.sites(), ["back", "face", "t", "tin"]);
    near(squash.port("tin").at[1], 0.48, "squash tin height");
  });

  readPart(AutoMovieArchetypeTableTennisTable.part(), (tt) => {
    near(tt.weigh().mass, 130, "table tennis table mass");
    assert.deepEqual(tt.sites(), ["end", "far", "net", "top"]);
    near(tt.port("top").at[1], 0.76, "table tennis surface height");
    near(tt.port("net").at[1], 0.9125, "table tennis net top");
  });

  readPart(AutoMovieArchetypeTennisNet.part({ hemEdges: true }), (tennis) => {
    near(tennis.weigh().mass, 30, "tennis net mass");
    for (const site of ["top", "leftPost", "rightPost", "hemStrap", "hemCordLeft", "hemPostRight"]) {
      assert.ok(tennis.sites().includes(site), `missing ${site}`);
    }
    near(tennis.port("top").at[1], 0.914, "tennis net centre height");
  });

  readPart(AutoMovieArchetypeVolleyballNet.part({ net: "women", hemEdges: true }), (vb) => {
    near(vb.weigh().mass, 40, "volleyball net mass");
    for (const site of ["top", "leftPost", "rightPost", "hemTop", "hemFootLeft", "hemFootRight"]) {
      assert.ok(vb.sites().includes(site), `missing ${site}`);
    }
    near(vb.port("top").at[1], 2.24, "women volleyball net height");
  });
});

test("keeps mass, places and size of sport court parts in high detail", () =>
  assertHighDetailKeeps({
    basketballHoop: AutoMovieArchetypeBasketballHoop.part({ pole: { radius: 0.08, behind: 0.9 } }),
    bowlingLane: AutoMovieArchetypeBowlingLane.part(),
    cueTable: AutoMovieArchetypeCueTable.part(),
    padelCourt: AutoMovieArchetypePadelCourt.part(),
    squashCourt: AutoMovieArchetypeSquashCourt.part(),
    tableTennisTable: AutoMovieArchetypeTableTennisTable.part(),
    tennisNet: AutoMovieArchetypeTennisNet.part(),
    vaultingTable: AutoMovieArchetypeVaultingTable.part(),
    volleyballNet: AutoMovieArchetypeVolleyballNet.part(),
  }));

test("hem loops require a basket and follow the stated loop count", () => {
  refusePart(AutoMovieArchetypeBasketballHoop.part({ basket: null, hemLoops: true }), /hemLoops/);
  readPart(AutoMovieArchetypeBasketballHoop.part({ basket: null }), (hoop) => {
    assert.deepEqual(hoop.sites(), ["board", "leftRimGrip", "rightRimGrip", "rimGrip", "rimMouth"]);
  });
  readPart(AutoMovieArchetypeBasketballHoop.part({ basket: { loops: 4 }, hemLoops: true }), (hoop) => {
    assert.deepEqual(hoop.sites().filter((name) => name.startsWith("loop")),
      ["loop0", "loop1", "loop2", "loop3"]);
    const [x, y, z] = hoop.port("loop1").at;
    assert.ok(x > 0);
    hoop.stands("loop3", [-x, y, z]);
    hoop.stands("loop0", [0, y, z + x]);
    hoop.stands("loop2", [0, y, z - x]);
  });
});

test("binds the two net panels to measured posts, hems and string spacing", () => {
  const tennis = AutoMovieArchetypeTennisNet.part({
    width: 8, height: 0.9, offset: 0.6, post: 1.1, bar: 0.08, massKg: 26, hemEdges: true,
    build: { cord: 0.008, strap: 0.04, above: 0.02, tape: 0.06, panel: 0.006, pitch: 0.05, twine: 0.002 },
    colors: { post: "#103050", tape: "#f4f6ee", net: "#173255" },
  });
  const volleyball = (pitch: number) => AutoMovieArchetypeVolleyballNet.part({
    net: "women", width: 9, height: 2.3, offset: 0.7, board: 0.9, post: 2.55,
    massKg: 38, postDiameter: 0.08, meshDepth: 0.004, antennaRadius: 0.006, hemEdges: true,
    build: { side: 4.2, antenna: 0.75, band: 0.065, pitch, twine: 0.003 },
    colors: { post: "#144239", band: "#e6ecf5", net: "#20252d", antenna: "#b72518" },
  });
  const volleyballNet = volleyball(0.1);
  const fixture = openPartFixture({ tennis, volleyballNet });
  try {
    near(fixture.weigh("tennis").mass, 26, "tennis assembly", 1e-9);
    near(fixture.weigh("volleyballNet").mass, 38, "volleyball assembly", 1e-9);
    const painted = tallyPartColors(fixture, "tennis");
    assert.equal(painted["#103050"], 2);
    assert.equal(painted["#f4f6ee"], 5);
    assert.ok(painted["#173255"]! >= 2);
    const colors = tallyPartColors(fixture, "volleyballNet");
    assert.equal(colors["#144239"], 2);
    assert.equal(colors["#b72518"], 2);
    assert.equal(colors["#e6ecf5"], 1);
    assert.ok(colors["#20252d"]! > 0);
    for (const [id, paints] of [
      ["tennis", {
        "post-": "#103050", "tape-": "#f4f6ee", "cord-": "#f4f6ee", strap: "#f4f6ee", "twine-": "#173255",
      }],
      ["volleyballNet", { post: "#144239", antenna: "#b72518", netBand: "#e6ecf5", twine: "#20252d" }],
    ] as const) {
      const scene = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "scene" },
      ));
      for (const [piece, paint] of Object.entries(paints)) {
        const cells = scene.parts.filter((cell) => cell.id.includes(piece));
        assert.ok(cells.length > 0, piece);
        for (const cell of cells)
          assert.equal(scene.materials.find((look) => look.id === cell.material)?.baseColor.hex, paint, piece);
      }
    }
  } finally {
    fixture.close();
  }
  readPart(tennis, (part) => {
    part.stands("top", [0, 0.9, 0]);
    part.stands("leftPost", [4.6, 0.56, 0]);
    part.stands("rightPost", [-4.6, 0.56, 0]);
    part.stands("hemStrap", [0, 0.45, 0]);
    part.stands("hemCordLeft", [2.3, 1, 0]);
    part.stands("hemCordRight", [-2.3, 1, 0]);
    part.stands("hemPostRight", [-4.6, 0.55, 0]);
  });
  // The strings are drawn over separate stopping panels. Only the panels have colliders.
  const stringDepth = (points: readonly (readonly [number, number, number])[]): number => {
    let low = Infinity;
    let high = -Infinity;
    for (const [, , z] of points) {
      low = Math.min(low, z);
      high = Math.max(high, z);
    }
    return high - low;
  };
  readPartPieces(tennis, (extent, points) => {
    near(extent("post-left").x.size, 0.08, "square post");
    near(extent("strap").x.size, 0.04, "centre strap");
    near(extent("tape-left").z.size, 0.01, "cord and twine");
    near(extent("net-left").z.size, 0.006, "stopping panel");
    near(stringDepth(points("twine-left")), 0.002, "tennis string");
    near(extent("tape-right").y.low, 0.84, "tape at centre");
  });
  readPart(volleyballNet, (part) => {
    part.stands("hemTop", [0, 2.3, 0]);
    part.stands("hemFootLeft", [4.5, 1.45, 0]);
    part.stands("hemFootRight", [-4.5, 1.45, 0]);
    part.stands("leftPost", [4.9, 1.275, 0]);
    part.stands("rightPost", [-4.9, 1.275, 0]);
  });
  let strings = 0;
  readPartPieces(volleyballNet, (extent, points) => {
    near(extent("postLeft").x.size, 0.08, "round post");
    near(extent("antennaLeft").y.high, 3.05, "rod top");
    near(extent("antennaRight").x.size, 0.012, "rod diameter");
    near(extent("netBand").z.size, 0.01, "band depth");
    near(extent("netBand").y.size, 0.065, "band width");
    near(stringDepth(points("twine")), 0.003, "volleyball string");
    strings = points("twine").length;
  });
  readPartPieces(volleyball(0.05), (_, points) => assert.ok(points("twine").length > strings));
});

test("sets all ten bowling spots on equilateral rows at the caller's pitch", () => {
  const sizes = {
    width: 1.1, headpin: 18, pit: 1.2, approach: 4, foulLine: 0.04,
    gutter: 0.2, gutterDrop: 0.06, slab: 0.12, spot: 0.032, inlay: 0.001, massKg: 888,
    colors: {
      approach: "#734123", foulLine: "#212121", lane: "#f7b539", gutters: "#377091", pins: "#531439",
    },
  };
  const lane = AutoMovieArchetypeBowlingLane.part({ ...sizes, spacing: { dimension: "pitch" } });
  assert.deepEqual(lane.uses["drawn"]?.bindings, { pinSpacing: { dimension: "pitch" }, bearing: 30 });
  readPart(AutoMovieArchetypePart.use(lane, {
    draw: { family: "spots", units: { pitch: "m" }, fixed: { pitch: 0.3 } },
  }), (built) => {
    near(built.weigh().mass, 888, "lane and gutters", 1e-9);
    built.stands("approach", [0, 0, -2]);
    built.stands("lane", [0, 0, 9.6]);
    built.stands("leftGutter", [0.65, -0.06, 9.6]);
    built.stands("rightGutter", [-0.65, -0.06, 9.6]);
    built.spans([-0.75, -0.18, -4], [0.75, 0.001, 19.2]);
    const rise = Math.sqrt(0.3 ** 2 - 0.15 ** 2);
    const rows = [[0], [0.15, -0.15], [0.3, 0, -0.3], [0.45, 0.15, -0.15, -0.45]];
    let pin = 1;
    for (const [row, xs] of rows.entries())
      for (const x of xs) built.stands(`pin${pin++}`, [x, 0.001, 18 + row * rise], [0, 1, 0]);
  });
  const fixed = AutoMovieArchetypeBowlingLane.part({ ...sizes, spacing: 0.3 });
  const fixture = openPartFixture({ fixed });
  try {
    assert.deepEqual(tallyPartColors(fixture, "fixed"), {
      "#734123": 1, "#212121": 1, "#f7b539": 1, "#377091": 2, "#531439": 10,
    });
  } finally {
    fixture.close();
  }
  readPartPieces(fixed, (extent) => {
    const foul = extent("foulLine");
    near(foul.z.low, -0.04, "near edge of foul stripe", 1e-9);
    near(foul.z.high, 0, "far edge of foul stripe", 1e-9);
    near(foul.y.low, -0.12, "underside", 1e-9);
    near(extent("pin10").x.size, 0.064, "spot diameter", 1e-9);
  });
});
