import { test } from "vitest";

import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeIroningSet } from "./AutoMovieArchetypeIroningSet";

test("stands an iron on its sole under its button", () =>
  assertObjectPart(AutoMovieArchetypeIroningSet.part(), {
    kg: 1.4,
    // Sole, body and handle, half the bar over its axis and two travels of the button.
    size: [0.12, 0.012 + 0.055 + 0.06 + 0.015 + 0.008, 0.26],
    bare: ["dial"],
  }));

test("presses the button of an iron and turns its dial", () =>
  readObjects({ iron: AutoMovieArchetypeIroningSet.part() }, ({ site, port }) => {
    assertTriple(site("iron", "steamButtonPush").at, [0, 0.15, 0.013], "button");
    assertTriple(
      site("iron", "steamButtonPush", { steamButton: 0.004 }).at,
      [0, 0.146, 0.013],
      "pressed button",
    );
    const dial = (turn: number) => port("iron", "joint:dial", { dial: turn }).along;
    assertTriple(dial(0), [1, 0, 0], "dial at rest");
    assertTriple(dial(270), [0, 0, 1], "dial at its end");
    // The hand has the bar between the heel plate and the button.
    assertTriple(site("iron", "grip").at, [0, 0.127, (-0.117 + 0.006) / 2], "grip");
    assertTriple(site("iron", "heelRest").out, [0, 0, -1], "heel");
    assertTriple(site("iron", "soleplate").out, [0, -1, 0], "sole");
  }));

test("stands an ironing board on its crossed frames", () =>
  assertObjectPart(AutoMovieArchetypeIroningSet.part({ kind: "ironingBoard" }), {
    kg: 6,
    size: [0.38, 0.9, 1.2 + 0.22],
  }));

test("folds the frames of an ironing board under its falling top", () =>
  readObjects({ board: AutoMovieArchetypeIroningSet.part({ kind: "ironingBoard" }) }, ({ site, port }) => {
    const [radius, rear, front]: readonly [number, number, number] = [0.0125, -0.528, 0.192];
    const [up, ahead]: readonly [number, number] = [0.87 - 2 * radius, front - rear];
    const leg: number = Math.hypot(up, ahead);
    // Folded, the top bars lie two and a half tubes over the floor.
    for (const top of [0.87 - radius, 0.4, 2.5 * 0.025]) {
      const boardHeight: number = 0.87 - radius - top;
      const rise: number = top - radius;
      const run: number = Math.sqrt(leg ** 2 - rise ** 2);
      const turn: number = Math.asin(up / leg) - Math.asin(rise / leg);
      const joint = (name: string) => port("board", `joint:${name}`, { boardHeight });
      assertTriple(site("board", "boardTop", { boardHeight }).at, [0, 0.9 - boardHeight, -0.15], "board");
      assertTriple(joint("outerFrame").at, [0, radius, rear], "rear foot");
      assertTriple(joint("outerFrame").along, [0, -Math.cos(turn), -Math.sin(turn)], "outer frame", 1e-4);
      // The pin goes with the middle of the outer legs, and the inner ones turn the other way
      // by as much, so both their ends stay level with those of the outer frame.
      assertTriple(joint("innerFrame").at, [0, (radius + top) / 2, rear + run / 2], "pin", 1e-4);
      assertTriple(joint("innerFrame").along, [0, Math.cos(turn), -Math.sin(turn)], "inner frame", 1e-4);
    }
  }));

test.each([[0.025, 0.04], [0.03, 0.04], [0.03, 0.035]] as const)(
  "folds %d m tubes under a %d m top",
  (legDiameter, boardThickness) => {
    const board = AutoMovieArchetypeIroningSet.part({ kind: "ironingBoard", legDiameter, boardThickness });
    const drop = 0.9 - boardThickness - 3 * legDiameter;
    readObjects({ board }, ({ site, port }) => {
      for (const boardHeight of [0, drop / 2, drop - 1e-8]) {
        assertTriple(site("board", "boardTop", { boardHeight }).at,
          [0, 0.9 - boardHeight, -0.15], "working height");
        assertTriple(port("board", "joint:outerFrame", { boardHeight }).at,
          [0, legDiameter / 2, -0.528], "fixed foot");
      }
    });
    readPart(board, (part) => part.refuses({ boardHeight: drop + 0.001 }));
  },
);

test("the iron controls stay on the shell while the lowered board carries the rest", () => {
  const iron = AutoMovieArchetypeIroningSet.part({
    buttonAhead: 0.025, dialBehind: 0.03, buttonTravel: 0.005, dialTurn: 95,
    build: { button: 1.6, dial: 0.4 },
  });
  const board = AutoMovieArchetypeIroningSet.part({
    kind: "ironingBoard", restWidth: 0.24, restLength: 0.28, build: { rest: 0.5 },
  });
  readObjects({ iron, board }, ({ site, port }) => {
    for (const share of [0, 0.5, 1]) {
      const state = { steamButton: 0.005 * share, dial: 95 * share };
      assertTriple(site("iron", "steamButtonPush", state).at, [0, 0.15 - 0.005 * share, 0.025], "steam");
      assertTriple(port("iron", "joint:dial", state).at, [0, 0.081, -0.03], "dial pivot");
      const boardHeight = 0.1 * share;
      assertTriple(site("board", "ironRest", { boardHeight }).at, [0, 0.885 - boardHeight, -0.74], "rest");
    }
  });
  readPart(iron, (held) => held.refuses({ steamButton: 0.0051 }, { dial: 96 }));
  assertPartColorChange((sole) => AutoMovieArchetypeIroningSet.part({ colors: { sole } }));
  assertPartColorChange((cloth) => AutoMovieArchetypeIroningSet.part({ kind: "ironingBoard", colors: { cloth } }));
});
