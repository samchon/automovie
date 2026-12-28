import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDeskTools as DeskTools } from "./AutoMovieArchetypeDeskTools";

test("stands each desk tool on its foot", () => {
  assertObjectPart(DeskTools.part(), {
    kg: 0.25,
    size: [0.045, 0.018 + 0.012 + 0.022, 0.17],
  });
  assertObjectPart(DeskTools.part({ kind: "rubberStamp" }), {
    kg: 0.08,
    size: [0.05, 0.07, 0.025],
  });
  assertObjectPart(DeskTools.part({ kind: "inkPad" }), { kg: 0.1, size: [0.11, 0.02, 0.075] });
  assertObjectPart(DeskTools.part({ kind: "fileFolder" }), {
    kg: 0.09,
    size: [0.23 + 0.015, 0.02, 0.31],
  });
});

test("presses the arm of a stapler to its anvil under a cap that lifts alone", () =>
  readObjects({ stapler: DeskTools.part() }, ({ site, port }) => {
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
  readObjects({ pad: DeskTools.part({ kind: "inkPad" }) }, ({ site }) => {
    assertTriple(site("pad", "lidEdge").at, [0, 0.016, 0.0375], "shut");
    assertTriple(site("pad", "lidEdge", { lid: 90 }).at, [0, 0.012 + 0.075, -0.0375 - 0.004], "open");
    assertTriple(site("pad", "padFace", { lid: 90 }).at, [0, 0.016, 0], "felt");
  }));

test("opens a folder until its cover lies on the desk", () =>
  readObjects({ folder: DeskTools.part({ kind: "fileFolder" }) }, ({ site }) => {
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
