import { test } from "vitest";

import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDeskTools } from "./AutoMovieArchetypeDeskTools";

test("stands each desk tool on its foot", () => {
  assertObjectPart(AutoMovieArchetypeDeskTools.part(), {
    kg: 0.25,
    size: [0.045, 0.018 + 0.012 + 0.022, 0.17],
  });
  assertObjectPart(AutoMovieArchetypeDeskTools.part({ kind: "rubberStamp" }), {
    kg: 0.08,
    size: [0.05, 0.07, 0.025],
  });
  assertObjectPart(AutoMovieArchetypeDeskTools.part({ kind: "inkPad" }), { kg: 0.1, size: [0.11, 0.02, 0.075] });
  assertObjectPart(AutoMovieArchetypeDeskTools.part({ kind: "fileFolder" }), {
    kg: 0.09,
    size: [0.23 + 0.015, 0.02, 0.31],
  });
});

test("presses the arm of a stapler to its anvil under a cap that lifts alone", () =>
  readObjects({ stapler: AutoMovieArchetypeDeskTools.part() }, ({ site, port }) => {
    // The magazine reaches 155 mm ahead of the arm's pin, and paper has 11 mm over the anvil.
    const reach: number = (0.98 / 2 + 0.5 - 0.08) * 0.17;
    const press: number = Math.asin((0.92 * 0.012) / reach);
    // Just within the stop, whose own rounding differs in the last digit.
    const pressTop: number = (press * 180) / Math.PI - 1e-9;
    const pin: readonly [number, number] = [0.03, (0.08 - 0.5) * 0.17];
    const floor = site("stapler", "magazine", { pressTop });
    const [up, ahead]: readonly [number, number] = [0.05 * 0.045, -pin[1]];
    assertTriple(
      floor.at,
      [
        0,
        pin[0] + up * Math.cos(press) - ahead * Math.sin(press),
        pin[1] + up * Math.sin(press) + ahead * Math.cos(press),
      ],
      "magazine on the anvil",
    );
    assertTriple(site("stapler", "mouth", { pressTop }).at, [0, 0.024, 0.085], "mouth");
    // Straight up, the cap stands behind the magazine, which stays.
    const seat: number = 0.03 + 0.4 * 0.022;
    assertTriple(
      site("stapler", "push", { capLift: 90 }).at,
      [0, seat + 0.1275, -0.085 - 0.6 * 0.022],
      "cap",
    );
    assertTriple(site("stapler", "magazine", { capLift: 90 }).at, [0, 0.03 + up, 0], "magazine");
    assertTriple(port("stapler", "joint:capLift", { pressTop: 0 }).at, [0, seat, -0.085], "hinge");
  }));

test("opens an ink pad over its back edge", () =>
  readObjects({ pad: AutoMovieArchetypeDeskTools.part({ kind: "inkPad" }) }, ({ site }) => {
    assertTriple(site("pad", "lidEdge").at, [0, 0.016, 0.0375], "shut");
    assertTriple(site("pad", "lidEdge", { lid: 90 }).at, [0, 0.012 + 0.075, -0.0375 - 0.004], "open");
    assertTriple(site("pad", "padFace", { lid: 90 }).at, [0, 0.016, 0], "felt");
  }));

test("opens a folder until its cover lies on the desk", () =>
  readObjects({ folder: AutoMovieArchetypeDeskTools.part({ kind: "fileFolder" }) }, ({ site }) => {
    const past: number = Math.asin(0.02 / 0.23);
    const [sine, cosine]: readonly [number, number] = [Math.sin(past), Math.cos(past)];
    // The middle of the edge is half a sheet from the outer corner that touches the desk.
    assertTriple(
      site("folder", "coverEdge", { frontCover: 180 + (past * 180) / Math.PI }).at,
      [-0.115 - 0.23 * cosine - 0.0005 * sine, 0.02 - 0.23 * sine + 0.0005 * cosine, 0],
      "edge on the desk",
    );
    assertTriple(site("folder", "tabGrip", { frontCover: 90 }).at, [0.1225, 0.0005, 0], "tab");
  }));

test.each([0.06, 0.15])("the stapler stops on an anvil %d of the throat high", (anvil) => {
  const stapler = AutoMovieArchetypeDeskTools.part({ kind: "stapler", build: { anvil } });
  const limit = Math.asin((1 - anvil) * 0.012 / (0.91 * 0.17)) * 180 / Math.PI;
  readObjects({ stapler }, ({ site }) => {
    const at = site("stapler", "magazine", { pressTop: limit - 1e-8 }).at;
    const angle = limit * Math.PI / 180;
    assertTriple([
      at[0], at[1] - 0.00225 * Math.cos(angle) - 0.0833 * Math.sin(angle), 0,
    ], [0, 0.018 + anvil * 0.012, 0], "magazine lip meets the anvil");
  });
  readPart(stapler, (tool) => tool.refuses({ pressTop: limit + 0.01 }));
});

test.each([0.015, 0.035])("the front cover stops on the desk with a %d m spine", (spineHeight) => {
  const folder = AutoMovieArchetypeDeskTools.part({ kind: "fileFolder", spineHeight });
  const past = Math.asin(spineHeight / 0.23);
  const limit = 180 + past * 180 / Math.PI;
  readObjects({ folder }, ({ site }) => {
    const edge = site("folder", "coverEdge", { frontCover: limit - 1e-8 });
    assertTriple(edge.at, [
      -0.115 - 0.23 * Math.cos(past) - 0.0005 * Math.sin(past), 0.0005 * Math.cos(past), 0,
    ], "cover thickness over the desk");
  });
  readPart(folder, (tool) => tool.refuses({ frontCover: limit + 0.01 }));
});

test("each desk tool keeps its own working dimensions and finishes", () => {
  const stapler = AutoMovieArchetypeDeskTools.part({ length: 0.2, width: 0.05, build: { opening: 75 } });
  const stamp = AutoMovieArchetypeDeskTools.part({ kind: "rubberStamp", faceWidth: 0.058, faceDepth: 0.03,
    baseHeight: 0.025, build: { die: 0.2 } });
  const ink = AutoMovieArchetypeDeskTools.part({ kind: "inkPad", width: 0.13, depth: 0.08, inset: 0.01,
    padThickness: 0.005, build: { opening: 110 } });
  const folder = AutoMovieArchetypeDeskTools.part({ kind: "fileFolder", width: 0.25, tabWidth: 0.02, tabLength: 0.1 });
  readPartPieces(stamp, (extent) => {
    const die = extent("die");
    assertTriple([die.x.size, die.y.size, die.z.size], [0.058, 0.005, 0.03], "die");
    assertNear(extent("mount").y.low, 0.005, "mount starts on the die");
  });
  readPartPieces(ink, (extent) => {
    const face = extent("pad");
    assertTriple([face.x.size, face.y.high, face.z.size], [0.11, 0.017, 0.06], "felt");
  });
  readObjects({ stapler, folder, ink }, ({ site, port }) => {
    assertTriple(site("folder", "tabGrip").at, [0.135, 0.0005, 0], "tab");
    assertNear(site("stapler", "mouth").at[2], 0.1, "front of stapler");
    for (const share of [0, 0.5, 1]) {
      assertTriple(site("ink", "padFace", { lid: 110 * share }).at, [0, 0.017, 0], "fixed pad");
      const cover = port("ink", "joint:lid", { lid: 110 * share });
      assertTriple(cover.at, [0, 0.012, -0.04], "rear hinge");
      assertNear(site("stapler", "magazine", { capLift: 75 * share }).at[2], 0, "magazine");
    }
  });
  readPart(ink, (held) => held.refuses({ lid: 111 }));
  readPart(stapler, (held) => held.refuses({ capLift: 76 }));
  assertPartColorChange((cap) => AutoMovieArchetypeDeskTools.part({ colors: { cap } }));
  assertPartColorChange((die) => AutoMovieArchetypeDeskTools.part({ kind: "rubberStamp", colors: { die } }));
  assertPartColorChange((pad) => AutoMovieArchetypeDeskTools.part({ kind: "inkPad", colors: { pad } }));
  assertPartColorChange((color) => AutoMovieArchetypeDeskTools.part({ kind: "fileFolder", color }));
});
