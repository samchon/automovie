import type { IAutoMovieModelBand, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertDrawnSizes } from "../../internal/test/archetypes/assertDrawnSizes";
import { assertHighDetailKeeps } from "../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBalanceBeam } from "./AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBalancePole } from "./AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeExerciseMat } from "./AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeFloorSlider } from "./AutoMovieArchetypeFloorSlider";
import { AutoMovieArchetypeFoamRoller } from "./AutoMovieArchetypeFoamRoller";
import { AutoMovieArchetypeJumpRopeHandle } from "./AutoMovieArchetypeJumpRopeHandle";
import { AutoMovieArchetypePlyoBox } from "./AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypePullUpBar } from "./AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeSpringboard } from "./AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStilt } from "./AutoMovieArchetypeStilt";
import { AutoMovieArchetypeTightrope } from "./AutoMovieArchetypeTightrope";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-6,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/** Moment of inertia of a part about a line through a point, kg m2. */
const momentOf = (
  fixture: IPartFixture,
  id: string,
  at: IPartFixture.Triple,
  along: IPartFixture.Triple,
): number =>
  requireArchetypeFixture(
    fixture.compiler.model.product(
      { type: "reference", target: "part-model", id },
      {
        type: "moment",
        point: { x: at[0], y: at[1], z: at[2] },
        direction: { x: along[0], y: along[1], z: along[2] },
      },
    ),
  );

const materialsOf = (fixture: IPartFixture, id: string) =>
  requireArchetypeFixture(
    fixture.compiler.model.product(
      { type: "reference", target: "part-model", id },
      { type: "statedRig" },
    ),
  )?.materials ?? [];

test("builds a plyo box of boards round an empty middle", () => {
  const board: number = 0.01905;
  const fixture = openPartFixture({ box: AutoMovieArchetypePlyoBox.part(), low: AutoMovieArchetypePlyoBox.part({ height: 0.3, massKg: 9 }) });
  try {
    const { min, max } = fixture.extent("box");
    assertTriple([min.x, min.y, min.z], [-0.35, 0, -0.275], "least corner");
    assertTriple([max.x, max.y, max.z], [0.35, 0.6, 0.275], "greatest corner");
    assertTriple(fixture.port("box", "top").at, [0, 0.6, 0], "top");
    assertTriple(fixture.port("box", "top").out, [0, 1, 0], "top");
    near(fixture.weigh("box").mass, 19, "mass");
    assertTriple(fixture.weigh("box").centre, [0, 0.3, 0], "centre");
    // A full box less the one that its boards leave empty, both of one density.
    const block = (x: number, y: number, z: number) => ({
      volume: x * y * z,
      turn: (x * y * z * (x * x + z * z)) / 12,
    });
    const [outer, empty] = [
      block(0.7, 0.6, 0.55),
      block(0.7 - 2 * board, 0.6 - 2 * board, 0.55 - 2 * board),
    ];
    near(
      momentOf(fixture, "box", [0, 0, 0], [0, 1, 0]),
      (19 * (outer.turn - empty.turn)) / (outer.volume - empty.volume),
      "moment of an empty box",
      1e-6,
    );
    near(fixture.port("low", "top").at[1], 0.3, "low box");
    near(fixture.weigh("low").mass, 9, "low box");
  } finally {
    fixture.close();
  }
});

test("lays a mat out along Z or rolls it up along X", () => {
  const pressed = { area: 0.01, rows: [{ force: 100, depth: 0.004 }], greatest: 0.01 } as const;
  const fixture = openPartFixture({
    gym: AutoMovieArchetypeExerciseMat.part(),
    yoga: AutoMovieArchetypeExerciseMat.part({ kind: "yoga", size: "85in" }),
    roll: AutoMovieArchetypeExerciseMat.part({ kind: "yoga", rolled: { diameter: 0.14, core: 0.04 } }),
    own: AutoMovieArchetypeExerciseMat.part({ length: 1.5, width: 0.5, thickness: 0.02, massKg: 1.5, pressed }),
  });
  try {
    for (const [id, wide, thick, long, kg] of [
      // 74 by 24 by 0.5 in and 2.2 lb.
      ["gym", 0.6096, 0.0127, 1.8796, 0.997903214],
      // 85 in, 66 cm and 6 mm.
      ["yoga", 0.66, 0.006, 2.159, 4.3],
      ["own", 0.5, 0.02, 1.5, 1.5],
    ] as const) {
      const { min, max } = fixture.extent(id);
      assertTriple([min.x, min.y, min.z], [-wide / 2, 0, -long / 2], `${id} least corner`);
      assertTriple([max.x, max.y, max.z], [wide / 2, thick, long / 2], `${id} greatest corner`);
      assertTriple(fixture.port(id, "top").at, [0, thick, 0], `${id} top`);
      near(fixture.weigh(id).mass, kg, `${id} mass`, 1e-8);
    }
    const { min, max } = fixture.extent("roll");
    near(min.y, 0, "roll on the floor");
    near(max.y, 0.14, "roll height", 1e-3);
    near(max.x - min.x, 0.66, "roll length");
    assert.deepEqual([...fixture.sites("roll")], ["roll"]);
    assertTriple(fixture.port("roll", "roll").at, [0, 0.07, 0], "roll");
    assertTriple(fixture.port("roll", "roll").along, [1, 0, 0], "roll");
    // A thick ring of 70 and 20 mm.
    near(
      momentOf(fixture, "roll", [0, 0.07, 0], [1, 0, 0]),
      0.5 * 3.4 * (0.07 ** 2 + 0.02 ** 2),
      "moment of the roll",
      1e-8,
    );
    assert.deepEqual(materialsOf(fixture, "own"), [{ id: "foam", pressed }]);
    assert.deepEqual(tallyPartColors(fixture, "yoga"), { "#6a5acd": 1 });
  } finally {
    fixture.close();
  }
});

test("hangs a bar between two posts and lets a gymnast's bar give", () => {
  readPart(AutoMovieArchetypePullUpBar.part(), (bar) => {
    // Posts of 30 mm outside a bar of 1.15 m, on plates of 120 mm.
    bar.spans([-0.665, 0, -0.06], [0.665, 2.2155, 0.06]);
    bar.stands("bar", [0, 2.2, 0], [0, 1, 0]);
    assertTriple(bar.port("bar").along, [1, 0, 0], "bar");
    near(bar.weigh().mass, 27.5, "mass");
    near(bar.weigh().centre[0], 0, "even");
  });
  readPart(AutoMovieArchetypePullUpBar.part({ kind: "horizontalBar" }), (bar) => {
    // The upper edge at 2.8 m of a bar 28 mm thick.
    bar.stands("bar", [0, 2.786, 0], [0, 1, 0]);
    near(bar.weigh().mass, 60, "mass");
    assertTriple([bar.weigh().centre[0], 0, bar.weigh().centre[2]], [0, 0, 0], "even");
    // The middle of 80 to 100 mm.
    bar.shifts("bar", { barSag: 0.09 }, [0, -0.09, 0]);
    bar.shifts("bar", { barSag: 0.03 }, [0, -0.03, 0]);
    bar.refuses({ barSag: 0.091 }, { barSag: -0.01 });
  });
  readPart(AutoMovieArchetypePullUpBar.part({ kind: "horizontalBar", height: 2.6, sag: 0.05 }), (bar) => {
    bar.stands("bar", [0, 2.6, 0]);
    bar.refuses({ barSag: 0.06 });
  });
  const fixture = openPartFixture({
    held: AutoMovieArchetypePullUpBar.part({ kind: "horizontalBar" }),
    free: AutoMovieArchetypePullUpBar.part({ guySpan: 3, guyDepth: 2, guyDiameter: 0.01 }),
  });
  try {
    // The floor anchors stand 5.5 m apart along the bar and 4 m across it.
    for (const [id, x, z] of [["held", 2.75, 2], ["free", 1.5, 1]] as const) {
      const { min, max } = fixture.extent(id);
      near(max.x, x, `${id} guys aside`, 0.006);
      near(min.x, -x, `${id} guys aside`, 0.006);
      near(max.z, z, `${id} guys ahead`, 0.006);
      near(min.z, -z, `${id} guys behind`, 0.006);
      assert.equal(tallyPartColors(fixture, id)["#8b9096"], 4, `${id} guys`);
    }
  } finally {
    fixture.close();
  }
});

test("presses the deck of a springboard down at its run-up edge", () => {
  readPart(AutoMovieArchetypeSpringboard.part(), (board) => {
    board.spans([-0.3, 0, -0.6], [0.3, 0.2, 0.6]);
    near(board.weigh().mass, 20, "mass");
    // The crest is 0.85 m from the run-up edge.
    board.stands("top", [0, 0.2, 0.25], [0, 1, 0]);
    // From the edge at 0.03 m: 0.17 m up and 0.85 m ahead.
    const pressed = board.port("top", { press: 5 });
    assertTriple(
      pressed.at,
      [0, 0.03 + 0.17 * cosine(5) - 0.85 * sine(5), -0.6 + 0.17 * sine(5) + 0.85 * cosine(5)],
      "pressed",
    );
    assertTriple(pressed.out, [0, cosine(5), sine(5)], "pressed");
    board.refuses({ press: 5.1 }, { press: -0.1 });
  });
  readPart(AutoMovieArchetypeSpringboard.part({ springs: 2, rows: [0.9], press: 3 }), (board) => {
    near(board.weigh().mass, 20, "springs are drawn alone");
    board.refuses({ press: 4 });
  });
});

test("holds a spring against the underside of the deck as it moves", () => {
  const part = AutoMovieArchetypeSpringboard.part({ springs: 2, rows: [1], deck: 0.02 });
  assert.deepEqual(Object.keys(part.lines ?? {}), ["spring1x1", "spring1x2"]);
  readPart(part, (board) => {
    board.stands("spring1x1", [-0.15, 0.18, 0.25]);
    assertTriple(
      board.port("spring1x2", { press: 5 }).at,
      [0.15, 0.03 + 0.15 * cosine(5) - 0.85 * sine(5), -0.6 + 0.15 * sine(5) + 0.85 * cosine(5)],
      "underside after press",
    );
  });
});

test("gives a jump rope's handle its grip and its cord", () => {
  readPart(AutoMovieArchetypeJumpRopeHandle.part(), (handle) => {
    // 6 3/4 in long and 7/8 in thick.
    handle.spans([-0.0111125, -0.0111125, -0.085725], [0.0111125, 0.0111125, 0.085725]);
    handle.stands("grip", [0, 0, 0], [0, 1, 0]);
    assertTriple(handle.port("grip").along, [0, 0, 1], "grip");
    handle.stands("cordMount", [0, 0, 0.085725], [0, 0, 1]);
    near(handle.weigh().mass, 0.05, "mass");
  });
  readPart(AutoMovieArchetypeJumpRopeHandle.part({ handle: "SR-1L" }), (handle) =>
    handle.stands("cordMount", [0, 0, 0.09525]));
});

test("slides a floor slider on its own plate and rolls a foam roller", () => {
  const friction = [{ with: "wood", friction: 0.2, sliding: 0.15 }] as const;
  const fixture = openPartFixture({
    slider: AutoMovieArchetypeFloorSlider.part({ friction }),
    solid: AutoMovieArchetypeFoamRoller.part(),
    bored: AutoMovieArchetypeFoamRoller.part({ bore: 0.1 }),
  });
  try {
    near(fixture.weigh("slider").mass, 0.159, "slider");
    // 4 mm of polyethylene at 960 kg/m3 under 8 mm of foam rubber at 155.
    assertTriple(fixture.weigh("slider").centre, [0, 0.00346457, 0], "slider");
    assertTriple(fixture.port("slider", "tread").at, [0, 0.012, 0], "tread");
    near(fixture.extent("slider").min.y, 0, "slider");
    assert.deepEqual(materialsOf(fixture, "slider"), [{ id: "plastic", pairs: friction }]);
    for (const [id, spun] of [
      ["solid", 0.5 * 0.374 * 0.0762 ** 2],
      ["bored", 0.5 * 0.374 * (0.0762 ** 2 + 0.05 ** 2)],
    ] as const) {
      near(fixture.weigh(id).mass, 0.374, id);
      assertTriple(fixture.port(id, "top").at, [0, 0.1524, 0], `${id} top`);
      assertTriple(fixture.port(id, "leftGrip").at, [0.1143, 0.0762, 0], `${id} left`);
      assertTriple(fixture.port(id, "rightGrip").at, [-0.1143, 0.0762, 0], `${id} right`);
      near(momentOf(fixture, id, [0, 0.0762, 0], [1, 0, 0]), spun, `${id} moment`, 1e-9);
    }
  } finally {
    fixture.close();
  }
});

test("stands a balance beam on two braced feet", () => {
  readPart(AutoMovieArchetypeBalanceBeam.part(), (beam) => {
    // 5 m long and 1.25 m high, its feet 1.06 m broad.
    beam.spans([-0.53, 0, -2.5], [0.53, 1.25, 2.5]);
    beam.stands("top", [0, 1.25, 0], [0, 1, 0]);
    near(beam.weigh().mass, 85, "mass");
    const [x, y, z] = beam.weigh().centre;
    assertTriple([x, 0, z], [0, 0, 0], "even");
    assert.ok(y > 0.6 && y < 1.1, `the beam lifts the centre to ${y}`);
  });
  const fixture = openPartFixture({ beam: AutoMovieArchetypeBalanceBeam.part({ colors: { pads: "#0a141e" } }) });
  try {
    assert.deepEqual(tallyPartColors(fixture, "beam"), {
      "#ccaa79": 1,
      "#0a141e": 2,
      "#484e5b": 2,
      // Two posts and their four braces.
      "#636d82": 6,
    });
  } finally {
    fixture.close();
  }
});

test("balances a pole between its hands and hangs its ends", () => {
  readPart(AutoMovieArchetypeBalancePole.part(), (pole) => {
    pole.spans([-3, -0.015, -0.015], [3, 0.015, 0.015]);
    pole.stands("leftGrip", [0.3, 0, 0], [0, 1, 0]);
    pole.stands("rightGrip", [-0.3, 0, 0], [0, 1, 0]);
    near(pole.weigh().mass, 8, "mass");
    assertTriple(pole.weigh().centre, [0, 0, 0], "centre");
  });
  readPart(AutoMovieArchetypeBalancePole.part({ drop: 0.5 }), (pole) => {
    pole.stands("leftGrip", [0.3, 0, 0], [0, 1, 0]);
    near(pole.weigh().mass, 8, "mass");
    const [x, y, z] = pole.weigh().centre;
    assertTriple([x, 0, z], [0, 0, 0], "even");
    // Nine tenths of it lie a third of the drop down on the average.
    near(y, -0.15, "the bowed pole balances under the hands", 0.005);
  });
});

test("straps a stilt to a foot and a calf", () => {
  readPart(AutoMovieArchetypeStilt.part({ length: 0.06 }), (stilt) => {
    stilt.stands("foot", [0, 0.65, 0], [0, 1, 0]);
    stilt.stands("tip", [0, 0, 0], [0, -1, 0]);
    stilt.stands("calf", [0, 0.97, 0], [0, 1, 0]);
    near(stilt.weigh().mass, 2.5, "mass");
    assert.ok(stilt.weigh().centre[0] > 0.001, "the brace stands outside a left leg");
  });
  const fixture = openPartFixture({
    whole: AutoMovieArchetypeStilt.part({ length: 0.06 }),
    bare: AutoMovieArchetypeStilt.part({ strap: false, brace: false }),
  });
  try {
    const { min, max } = fixture.extent("whole");
    near(max.y, 1, "top of the cuff");
    // The cuff of 69 mm is open for 100 degrees in front.
    near(max.z, 0.069 * sine(40), "open in front", 1e-3);
    near(min.z, -0.069, "closed behind", 1e-3);
    assert.deepEqual([...fixture.sites("bare")].sort(), ["foot", "tip"]);
    near(fixture.weigh("bare").mass, 2.5, "bare");
    near(fixture.weigh("bare").centre[0], 0, "bare");
  } finally {
    fixture.close();
  }
});

test("stretches a tightrope that gives under its walker", () => {
  readPart(AutoMovieArchetypeTightrope.part(), (rope) => {
    rope.spans([-4.12, 0, -0.06], [4.12, 1.3, 0.06]);
    rope.stands("bar", [0, 1.2, 0], [0, 1, 0]);
    near(rope.weigh().mass, 87, "mass");
  });
  readPart(AutoMovieArchetypeTightrope.part({ sag: 0.3 }), (rope) => {
    rope.stands("bar", [0, 1.2, 0]);
    rope.shifts("bar", { wireSag: 0.3 }, [0, -0.3, 0]);
    rope.refuses({ wireSag: 0.31 });
    near(rope.weigh().mass, 87, "mass");
  });
});

type Drawn = Parameters<typeof assertDrawnSizes>[0][string];

const size = (axis: "x" | "y" | "z") => (fixture: IPartFixture, id: string): number => {
  const { min, max } = fixture.extent(id);
  return max[axis] - min[axis];
};
const row = (
  make: (input: Readonly<Record<string, Parameters<Drawn["make"]>[0]>>) => IAutoMoviePartAssembly,
  bands: Readonly<Record<string, unknown>>,
  dimension: string,
  read: Drawn["read"],
  within?: number,
): Drawn => ({
  make: (drawn) => make(drawn !== undefined ? { [dimension]: drawn } : {}),
  band: bands[dimension] as IAutoMovieModelBand,
  read,
  within,
});
const horizontal = AutoMovieArchetypePullUpBar.BANDS.horizontalBar;
const bar = (input: AutoMovieArchetypePullUpBar.IPartParams) => AutoMovieArchetypePullUpBar.part({ kind: "horizontalBar", ...input });

test("draws each size of a norm from its middle to both of its ends", () => {
  const beam = (dimension: string, read: Drawn["read"]): Drawn =>
    row(AutoMovieArchetypeBalanceBeam.part, AutoMovieArchetypeBalanceBeam.BANDS, dimension, read);
  const board = (dimension: string, read: Drawn["read"]): Drawn =>
    row(AutoMovieArchetypeSpringboard.part, AutoMovieArchetypeSpringboard.BANDS, dimension, read);
  const top = (axis: 1 | 2): Drawn["read"] => (fixture, id) => fixture.port(id, "top").at[axis];
  assertDrawnSizes({
    // The posts of 40 mm rise as high as the upper edge.
    "bar's edge": row(bar, horizontal, "top", size("y")),
    // A slanting guy ends within its own thickness of its anchor.
    "bar's guys along": row(bar, horizontal, "guySpan", size("x"), 0.012),
    "bar's guys across": row(bar, horizontal, "guyDepth", size("z"), 0.012),
    "beam's length": beam("length", size("z")),
    "beam's height": beam("height", top(1)),
    "board's length": board("length", size("z")),
    "board's width": board("width", size("x")),
    "board's height": board("height", top(1)),
    "board's crest": board("crest", (fixture, id) => top(2)(fixture, id) + 0.6),
  });
});

test("keeps the weight, the places and the size of an apparatus in high detail", () =>
  assertHighDetailKeeps({
    box: AutoMovieArchetypePlyoBox.part(),
    mat: AutoMovieArchetypeExerciseMat.part(),
    roll: AutoMovieArchetypeExerciseMat.part({ rolled: { diameter: 0.14, core: 0.04 } }),
    bar: AutoMovieArchetypePullUpBar.part(),
    springboard: AutoMovieArchetypeSpringboard.part(),
    handle: AutoMovieArchetypeJumpRopeHandle.part(),
    slider: AutoMovieArchetypeFloorSlider.part(),
    roller: AutoMovieArchetypeFoamRoller.part(),
    beam: AutoMovieArchetypeBalanceBeam.part(),
    pole: AutoMovieArchetypeBalancePole.part(),
    stilt: AutoMovieArchetypeStilt.part(),
    rope: AutoMovieArchetypeTightrope.part(),
  }));

test("leaves the other beam where it stands when one is changed", () => {
  const fixture = openPartFixture({ one: AutoMovieArchetypeBalanceBeam.part(), other: AutoMovieArchetypeBalanceBeam.part() });
  try {
    const read = (id: string) => ({ mass: fixture.weigh(id), top: fixture.port(id, "top") });
    const other = read("other");
    const taken = fixture.compiler.parts.update(
      AutoMovieArchetypePart.model("one", AutoMovieArchetypePart.use(AutoMovieArchetypeBalanceBeam.part({ height: 0.8, massKg: 60 }))),
    );
    assert.ok(taken.success);
    near(read("one").top.at[1], 0.8, "lowered beam");
    near(read("one").mass.mass, 60, "lowered beam");
    assert.deepEqual(read("other"), other);
  } finally {
    fixture.close();
  }
});
