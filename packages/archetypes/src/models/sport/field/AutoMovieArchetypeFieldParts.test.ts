import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertDrawnSizes } from "../../../internal/test/archetypes/assertDrawnSizes";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCricketWicket } from "./AutoMovieArchetypeCricketWicket";
import { AutoMovieArchetypeFieldGoal } from "./AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeHurdle } from "./AutoMovieArchetypeHurdle";
import { AutoMovieArchetypeIcePatch } from "./AutoMovieArchetypeIcePatch";
import { AutoMovieArchetypeJumpPit } from "./AutoMovieArchetypeJumpPit";
import { AutoMovieArchetypePoolEdge } from "./AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypePoolWater } from "./AutoMovieArchetypePoolWater";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeRaceRail } from "./AutoMovieArchetypeRaceRail";
import { AutoMovieArchetypeStartingBlock } from "./AutoMovieArchetypeStartingBlock";
import { AutoMovieArchetypeStartingGate } from "./AutoMovieArchetypeStartingGate";
import { AutoMovieArchetypeTarget } from "./AutoMovieArchetypeTarget";
import { AutoMovieArchetypeThrowingCircle } from "./AutoMovieArchetypeThrowingCircle";
import { AutoMovieArchetypeWaterPoloGoal } from "./AutoMovieArchetypeWaterPoloGoal";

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

test("stands a hurdle across the lane at its race's height", () => {
  readPart(AutoMovieArchetypeHurdle.part(), (hurdle) => {
    // 1.19 m wide, on feet of 30 mm that reach 0.6 m from behind the uprights.
    hurdle.spans([-0.595, 0, -0.585], [0.595, 1.067, 0.015]);
    // The edge on the runner's side of a bar 20 mm deep, 4 mm of it cut round.
    hurdle.stands("top", [0, 1.067, -0.006], [0, 1, 0]);
    assertTriple(hurdle.port("top").along, [-1, 0, 0], "top");
    hurdle.stands("bar", [0, 1.032, 0], [0, 0, -1]);
    assertTriple(hurdle.port("bar").along, [1, 0, 0], "bar");
    near(hurdle.weigh().mass, 10, "mass");
    near(hurdle.weigh().centre[0], 0, "even");
    hurdle.refuses(
      // To the end of its foot at 0.585 m and to the upright's side at 0.015 m.
      { leftWeight: 0.0051 }, { rightWeight: -0.4051 },
    );
  });
});

test("tilts the hurdle of every race under the weight that the rule asks for", () => {
  const fixture = openPartFixture(
    Object.fromEntries(AutoMovieArchetypeHurdle.CHOICES.kind.map((kind) => [kind, AutoMovieArchetypeHurdle.part({ kind })])),
  );
  try {
    for (const [kind, height] of [
      ["men110", 1.067], ["women100", 0.838], ["men400", 0.914], ["women400", 0.762],
    ] as const) {
      near(fixture.port(kind, "top").at[1], height, kind);
      // It turns about the far end of its feet, 15 mm behind the middle of the bar.
      const { mass, centre } = fixture.weigh(kind);
      const force: number = (mass * (0.015 - centre[2])) / height;
      assert.ok(force >= 3.6 && force <= 4, `${kind} tilts under ${force} kg`);
    }
  } finally {
    fixture.close();
  }
});

test("needs more force to tilt a hurdle whose weights slide toward the runner", () => {
  readPart(
    AutoMovieArchetypeHurdle.part({
      height: 0.5, width: 0.8, massKg: 3, footLength: 0.4, postThickness: 0.025, barHeight: 0.04,
      barDepth: 0.016, barEdge: 0.005, railHeight: 0.2, weightKg: 0.6, weightLength: 0.08,
      weightHeight: 0.05, weightSetback: 0.25, barKg: 0.1,
    }),
    (hurdle) => {
      hurdle.spans([-0.4, 0, -0.3875], [0.4, 0.5, 0.0125]);
      const rest = hurdle.weigh();
      near(rest.mass, 3, "mass");
      // Either weight has 40 mm to its side: 97.5 mm ahead and 197.5 mm back.
      hurdle.refuses({ leftWeight: 0.0976 }, { rightWeight: -0.1976 });
      hurdle.port("base", { leftWeight: 0.0975, rightWeight: -0.1975 });
    },
  );
  const [near110, far110] = [0.4, 0.5].map((weightSetback) => {
    const fixture = openPartFixture({ hurdle: AutoMovieArchetypeHurdle.part({ weightSetback }) });
    try {
      return fixture.weigh("hurdle").centre[2];
    } finally {
      fixture.close();
    }
  });
  // 7.4 of its 10 kg lie 0.1 m farther out.
  near(near110! - far110!, 0.074, "centre");
});

test("draws a hurdle's sizes from its rule, its pieces in their colors", () => {
  const { height, width } = AutoMovieArchetypeHurdle.BANDS.women100;
  assertDrawnSizes({
    height: {
      make: (up) => AutoMovieArchetypeHurdle.part({ kind: "women100", height: up }),
      band: height!,
      read: (fixture, id) => fixture.port(id, "top").at[1],
    },
    width: {
      make: (across) => AutoMovieArchetypeHurdle.part({ kind: "women100", width: across }),
      band: width!,
      read: (fixture, id) => 2 * fixture.extent(id).max.x,
    },
  });
  const own: string = "#0a141e";
  const fixture = openPartFixture({ hurdle: AutoMovieArchetypeHurdle.part({ colors: { bar: own } }) });
  try {
    assert.deepEqual(tallyPartColors(fixture, "hurdle"), {
      // The cross bar is painted like the uprights.
      [own]: 1, "#8a8d91": 3, "#2c2f33": 2, "#3b3f45": 2,
    });
    const taken = fixture.compiler.parts.update(
      AutoMovieArchetypePart.model("hurdle", AutoMovieArchetypePart.use(AutoMovieArchetypeHurdle.part({ kind: "women400" }))),
    );
    assert.ok(taken.success);
    near(fixture.port("hurdle", "top").at[1], 0.762, "another race");
  } finally {
    fixture.close();
  }
});

test("sinks a jump's sand beyond its board, level with the runway", () => {
  readPart(AutoMovieArchetypeJumpPit.part(), (pit) => {
    // A board 1.22 m by 0.2 m by 0.1 m before the line, the sand from 2 m to 10 m past it.
    pit.spans([-1.4375, -0.3, -0.2], [1.4375, 0, 10]);
    pit.stands("board", [0, 0, -0.1], [0, 1, 0]);
    pit.stands("sand", [0, 0, 6], [0, 1, 0]);
    // Pine of 510 and sand of 1600 kilograms per cubic metre.
    near(pit.weigh().mass, 1.22 * 0.1 * 0.2 * 510 + 2.875 * 0.3 * 8 * 1600, "mass");
  });
  readPart(AutoMovieArchetypeJumpPit.part({ kind: "tripleJump", width: 3 }), (pit) => {
    // The men's line lies 13 m before the sand.
    pit.spans([-1.5, -0.3, -0.2], [1.5, 0, 22]);
    pit.stands("sand", [0, 0, 17.5], [0, 1, 0]);
  });
});

test("draws a jump pit's sizes from the rule", () => {
  const { boardLength, boardWidth, width, gap } = AutoMovieArchetypeJumpPit.BANDS.longJump;
  assertDrawnSizes({
    width: {
      make: (across) => AutoMovieArchetypeJumpPit.part({ width: across }),
      band: width!,
      read: (fixture, id) => 2 * fixture.extent(id).max.x,
    },
    boardWidth: {
      make: (along) => AutoMovieArchetypeJumpPit.part({ boardWidth: along }),
      band: boardWidth!,
      read: (fixture, id) => -fixture.extent(id).min.z,
    },
    boardLength: {
      // Sand narrower than the board leaves the board as the widest.
      make: (across) => AutoMovieArchetypeJumpPit.part({ boardLength: across, width: 1 }),
      band: boardLength!,
      read: (fixture, id) => 2 * fixture.extent(id).max.x,
    },
    gap: {
      make: (before) => AutoMovieArchetypeJumpPit.part({ gap: before, reach: 10 }),
      band: gap!,
      read: (fixture, id) => 2 * fixture.port(id, "sand").at[2] - 10,
    },
  });
});

test("refuses race rail posts at zero spacing and turns longer than the lap", () => {
  refusePart(AutoMovieArchetypeRaceRail.part({ spacing: 0 }), /The posts stand apart/);
  refusePart(AutoMovieArchetypeRaceRail.part({ lap: 60, radius: 10 }), /The two turns fit in the lap/);
});

test("spaces posts on a bend with the radius and spacing drawn in metres", () => {
  const rail = AutoMovieArchetypeRaceRail.part({
    lap: 80 + 20 * Math.PI, radius: { dimension: "bend" }, spacing: { dimension: "gap" }, massKg: 12,
  });
  const fixture = openPartFixture({
    rail: AutoMovieArchetypePart.use(rail, {
      draw: { family: "track", units: { bend: "m", gap: "m" }, fixed: { bend: 10, gap: 6 } },
    }),
  });
  try {
    assertTriple(fixture.port("rail", "start").at, [-10, 0, -20], "home straight");
    near(fixture.weigh("rail").mass, 312, "fourteen straight and twelve bend posts");
  } finally {
    fixture.close();
  }
});

test("weighs each post and its rail at the custom height and radius", () => {
  const rail = AutoMovieArchetypeRaceRail.part({
    lap: 80 + 20 * Math.PI, radius: 10, spacing: 6, height: 1.2, post: 0.05,
    massKg: 12, colors: { rail: "#8d2360" },
  });
  const fixture = openPartFixture({ rail });
  try {
    const { max } = fixture.extent("rail");
    near(max.x, 10.05, "outside", 2e-3);
    near(max.y, 1.25, "top", 2e-3);
    near(fixture.weigh("rail").mass, 26 * 12, "total mass");
    assert.deepEqual(tallyPartColors(fixture, "rail"), { "#8d2360": 26 + 14 + 2 });
  } finally {
    fixture.close();
  }
});

test("adds a post only when a race rail stretch would exceed its spacing", () => {
  // Each half has a straight of 8π metres followed by a turn of 10π metres.
  for (const [spacing, straight, bend] of [
    [Math.PI - 0.001, 9, 11], [Math.PI, 8, 10], [Math.PI + 0.001, 8, 10],
  ] as const) {
    const rail = AutoMovieArchetypeRaceRail.part({ lap: 36 * Math.PI, radius: 10, spacing, massKg: 10 });
    const fixture = openPartFixture({ rail });
    try {
      assertTriple(fixture.port("rail", "start").at, [-10, 0, -4 * Math.PI], "home");
      near(fixture.weigh("rail").mass, 2 * (straight + bend) * 10, "posts with rails");
      assert.deepEqual(tallyPartColors(fixture, "rail"), { "#f4f4f4": 2 * (2 * straight + bend + 1) });
    } finally {
      fixture.close();
    }
  }
});

test("states a race rail once however many posts it has", () => {
  const stated = (spacing: number): number => JSON.stringify(AutoMovieArchetypeRaceRail.part({ spacing })).length;
  assert.equal(stated(8), stated(4));
});

test("runs a rail round two straights and two half circles", () => {
  // 40 m of straight on either side of two turns of 10 m.
  const lap: number = 2 * Math.PI * 10 + 80;
  const fixture = openPartFixture({
    small: AutoMovieArchetypeRaceRail.part({ lap, radius: 10, spacing: 6 }),
    circle: AutoMovieArchetypeRaceRail.part({ lap: 2 * Math.PI * 10, radius: 10, spacing: 6 }),
    track: AutoMovieArchetypeRaceRail.part(),
  });
  try {
    // The home straight starts at -X and runs toward +Z.
    assertTriple(fixture.port("small", "start").at, [-10, 0, -20], "start");
    const { min, max } = fixture.extent("small");
    // A rail 80 mm thick about a line 1 m high; a turn has its corners at its posts.
    for (const [actual, expected, what] of [
      [min.x, -10.04, "-x"], [max.x, 10.04, "+x"], [min.z, -30.04, "-z"], [max.z, 30.04, "+z"],
      [min.y, 0, "foot"], [max.y, 1.04, "top"],
    ] as const)
      near(actual, expected, what, 2e-3);
    // Posts at most 6 m apart: 7 lengths of 40 m and 6 of 31.4 m, twice, 15 kg each.
    const { mass, centre } = fixture.weigh("small");
    near(mass, 26 * 15, "mass");
    near(centre[0], 0, "even across");
    near(centre[2], 0, "even along");
    // Each post of a straight carries its own length of the rail, and a turn has one.
    assert.deepEqual(tallyPartColors(fixture, "small"), { "#f4f4f4": 26 + 14 + 2 });
    // A lap without straights keeps its two turns.
    assert.deepEqual(tallyPartColors(fixture, "circle"), { "#f4f4f4": 12 + 2 });
    near(fixture.weigh("circle").mass, 12 * 15, "circle");
    // Half the mile of a flat track less a turn of 140 m, from its middle.
    near(
      fixture.port("track", "start").at[2],
      -(AutoMovieArchetypeRaceRail.REFERENCE.lap! / 2 - Math.PI * 140) / 2,
      "straight",
    );
  } finally {
    fixture.close();
  }
});

test("leans the plates of a starting block behind the line and slides them on its rail", () => {
  const [sine, cosine] = [Math.sin((25 * Math.PI) / 180), Math.cos((25 * Math.PI) / 180)];
  // Halfway up a face 190 mm high, whose foot lies 26 mm above the rail's top at this lean.
  const up: number = 0.0375 + 0.095 * cosine + 0.026 * sine;
  readPart(AutoMovieArchetypeStartingBlock.part(), (block) => {
    block.spans([-0.1525, -0.009, -0.85], [0.1525, 0.0375 + 0.19 * cosine + 0.026 * sine, 0]);
    // The right foot goes ahead, the runner facing +Z.
    block.stands("front", [-0.095, up, -0.1 - 0.095 * sine], [0, sine, cosine]);
    block.stands("rear", [0.095, up, -0.35 - 0.095 * sine], [0, sine, cosine]);
    block.shifts("front", { frontSlide: 0.1 }, [0, 0, 0.1]);
    block.shifts("front", { rearSlide: 0.05 }, [0, 0, 0]);
    block.shifts("rear", { rearSlide: -0.4 }, [0, 0, -0.4]);
    // To the line, to each other's clamp and to the rail's end.
    block.refuses(
      { frontSlide: 0.101 }, { frontSlide: -0.096 }, { rearSlide: 0.096 }, { rearSlide: -0.441 },
    );
    near(block.weigh().mass, 7.7, "mass");
  });
  readPart(
    AutoMovieArchetypeStartingBlock.part({ model: "PBS15-02-W", frontFoot: "left", rearAngle: 45 }),
    (block) => {
      const half: number = Math.SQRT1_2;
      near(block.port("front").at[0], 0.105, "left foot ahead");
      block.stands(
        "rear",
        [-0.105, 0.04 + (0.1225 + 0.026) * half, -0.35 - 0.1225 * half],
        [0, half, half],
      );
      near(block.weigh().mass, 5.4, "mass");
    },
  );
});

test("leans the front and rear plates of a starting block by their own angles", () => {
  readPart(AutoMovieArchetypeStartingBlock.part({ angle: 40, rearAngle: 10 }), (block) => {
    for (const [name, back, side, degrees] of [
      ["front", 0.1, -1, 40], ["rear", 0.35, 1, 10],
    ] as const) {
      const [sine, cosine] = [Math.sin, Math.cos].map((of) => of((degrees * Math.PI) / 180)) as [number, number];
      block.stands(
        name,
        [side * 0.095, 0.0375 + 0.095 * cosine + 0.026 * sine, -back - 0.095 * sine],
        [0, sine, cosine],
      );
    }
  });
});

test("lays the sector of a throwing circle beyond its stop board or its rim", () => {
  // A sector of 60 degrees from the middle of a circle 2 m across.
  const [sine, cosine] = [0.5, Math.sqrt(0.75)];
  for (const [stopBoard, near0] of [[true, 1 + 0.112 + 0.13], [false, 1 + 0.13]] as const)
    readPartPieces(AutoMovieArchetypeThrowingCircle.part({
      event: "shot", stopBoard, diameter: 2, sector: 60, stopSpan: 60, sectorLength: 5, line: 0.05,
    }), (extent) => {
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const { x, z } = extent(`${side}SectorLine`);
        near(sign > 0 ? x.low : -x.high, near0 * sine, `${side} inner edge`);
        near(sign > 0 ? x.high : -x.low, 0.05 * cosine + (near0 + 5) * sine, `${side} far edge`);
        near(z.low, near0 * cosine - 0.05 * sine, `${side} near corner`);
        near(z.high, (near0 + 5) * cosine, `${side} far corner`);
      }
      if (!stopBoard) {
        assert.throws(() => extent("stopBoard"), /no solid/);
        return;
      }
      // The chord of 60 degrees is as long as the radius.
      const board = extent("stopBoard");
      near(board.x.size, 1, "chord");
      near(board.z.high, 1.112, "outer edge");
    });
});

test("cuts one straight groove through the shoulder and the crown of every stump", () => {
  for (const grooveWidth of [0.008, 0.016])
    readPartPieces(AutoMovieArchetypeCricketWicket.part({ diameter: 0.035, crown: 0.028, grooveWidth }), (extent) => {
      for (const stump of ["leftStump", "middleStump", "rightStump"]) {
        const [behind, ahead] = [extent(`${stump}Front`).z, extent(`${stump}Back`).z]
          .sort((a, b) => a.low - b.low);
        near(ahead!.low - behind!.high, grooveWidth, `${stump} groove`);
        near(ahead!.low, -behind!.high, `${stump} middle`);
      }
    });
  // A groove wider than the crown leaves no wood at its top.
  refusePart(AutoMovieArchetypeCricketWicket.part({ crown: 0.028, grooveWidth: 0.03 }), /The perpendicular offset exceeds the distance/);
});

test("sets the two digits of a dartboard's number apart in proportion to the board", () => {
  const [small, large] = [0.45, 0.9].map((width) => {
    let read = { gap: 0, middle: 0, tall: 0 };
    readPartPieces(AutoMovieArchetypeTarget.part({ kind: "dartboard", width, face: width * 0.75, middle: 1.7 }), (_, points) => {
      // Twenty stands upright over the bull, each digit a drawn wire.
      const along = (digit: string, axis: 0 | 1): readonly number[] =>
        points(digit).map((point) => point[axis]);
      const up = along("digit2-0-0", 1);
      const [low, high] = [Math.min(...up), Math.max(...up)];
      read = {
        gap: Math.min(...along("digit0-0-1", 0)) - Math.max(...along("digit2-0-0", 0)),
        middle: (low + high) / 2 - 1.7,
        tall: high - low,
      };
    });
    return read;
  });
  assert.ok(small!.gap > 0, `the digits meet: ${small!.gap}`);
  for (const name of ["gap", "middle", "tall"] as const)
    near(large![name], 2 * small![name], name);
});

test("opens the front of a starting gate together and each rear door alone", () => {
  readPart(AutoMovieArchetypeStartingGate.part({ stalls: 4 }), (gate) => {
    // Four stalls of 0.9906 m and a partition of 80 mm.
    gate.spans([-2.0212, 0, -2.64], [2.0212, 2.6, 0.04]);
    gate.stands("stall0", [-1.4859, 0, -1.3], [0, 1, 0]);
    gate.stands("stall3", [1.4859, 0, -1.3], [0, 1, 0]);
    // Leaves of half the clear 0.9106 m, 30 mm thick, from 0.3 m to 1.5 m.
    gate.stands("door0", [-1.71355, 0.9, -0.015], [0, 0, -1]);
    gate.stands("door1", [-1.25825, 0.9, -0.015], [0, 0, -1]);
    gate.stands("rear0", [-1.4859, 0.9, -2.615], [0, 0, -1]);
    // Open, each stands along its partition, its thickness inside the stall.
    for (const [leaf, x, out] of [["door0", -1.9112, 1], ["door1", -1.0606, -1]] as const) {
      const { at, out: faces } = gate.port(leaf, { door0: 90 });
      assertTriple(at, [x, 0.9, 0.24265], leaf);
      assertTriple(faces, [out, 0, 0], `${leaf} faces`);
    }
    near(gate.port("door7", { door0: 90 }).at[2], 0.24265, "the last stall");
    const rear = gate.port("rear0", { rear0: 90 });
    assertTriple(rear.at, [-1.0306, 0.9, -3.0703], "rear0");
    gate.shifts("rear1", { rear0: 90 }, [0, 0, 0]);
    gate.shifts("rear0", { door0: 90 }, [0, 0, 0]);
    assert.equal(gate.follows("door7", "door0", 35), 35);
    gate.refuses({ door0: 91 }, { door0: -1 }, { rear3: 91 }, { rear3: -1 });
    near(gate.weigh().mass, 3500, "mass");
  });
});

test("paints track apparatus piece by piece and takes a keyed edit", () => {
  const own: string = "#0a141e";
  const fixture = openPartFixture({
    pit: AutoMovieArchetypeJumpPit.part({ colors: { sand: own } }),
    block: AutoMovieArchetypeStartingBlock.part({ colors: { cover: own } }),
    gate: AutoMovieArchetypeStartingGate.part({ stalls: 4, colors: { door: own } }),
  });
  try {
    assert.deepEqual(tallyPartColors(fixture, "pit"), { "#f2f2ee": 1, [own]: 1 });
    assert.deepEqual(tallyPartColors(fixture, "block"), {
      // The rail, five spikes and two clamps, two plates, two covers.
      "#8a8d91": 1, "#5b5f64": 7, "#2c2f33": 2, [own]: 2,
    });
    assert.deepEqual(tallyPartColors(fixture, "gate"), {
      // Two beams and ten posts, five partitions, eight front leaves and four rear doors.
      "#d8d8d8": 12, "#2f6b3a": 5, [own]: 12,
    });
    const taken = fixture.compiler.parts.update(
      AutoMovieArchetypePart.model("gate", AutoMovieArchetypePart.use(AutoMovieArchetypeStartingGate.part({ stalls: 2 }))),
    );
    assert.ok(taken.success);
    near(fixture.port("gate", "stall1").at[0], 0.4953, "two stalls");
  } finally {
    fixture.close();
  }
});

test("takes each sector line from the end of a custom runway arc in both declarations", () => {
  const sizes = {
    runway: true, length: 30, width: 6, radius: 5, line: 0.05,
    lineHeight: 0.005, arcWidth: 0.1, sectorLength: 5,
  };
  const fixture = openPartFixture({ runway: AutoMovieArchetypeThrowingCircle.part({ ...sizes, massKg: 5 }) });
  try {
    for (const model of [
      AutoMovieArchetypeThrowingCircle.create({ ...sizes, mass: 5 }),
      { type: "reference", target: "part-model", id: "runway" } as const,
    ]) {
      const scene = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "scene" }));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(model, {
        tables: ["extent"], sites: [],
      }));
      // Half the runway, the distance along it and the radius are a 3:4:5 triangle.
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const line = scene.parts.find(({ id }) => id.includes(side + "SectorLine"));
        assert.ok(line);
        const x = archetypeExtent(reader, "x", [line.id]);
        const z = archetypeExtent(reader, "z", [line.id]);
        near(sign > 0 ? x.low : -x.high, 3.06, side + " inner edge");
        near(sign > 0 ? x.high : -x.low, 6.1, side + " outer edge");
        near(z.low, -0.95, side + " near corner");
        near(z.high, 3.08, side + " far corner");
      }
    }
  } finally {
    fixture.close();
  }
});

test("keeps round and square post and crossbar sections distinct at both details", () => {
  for (const section of ["round", "square"] as const) {
    const goal = AutoMovieArchetypeFieldGoal.part({ width: 4, height: 1.6, bar: 0.08, section, pocket: null });
    for (const detail of ["low", "high"] as const)
      readPartPieces(goal, (extent, points) => {
        near(extent("postLeft").x.size, 0.08, "left post width");
        near(extent("crossbar").y.high, 1.68, "top of frame");
        // A circular section stays within the 40 mm radius. The corners of even
        // the dressed square section project past that circle.
        for (const radii of [
          points("postLeft").map(([x, , z]) => Math.hypot(x - 2.04, z)),
          points("crossbar").map(([, y, z]) => Math.hypot(y - 1.64, z)),
        ]) {
          if (section === "round") near(Math.max(...radii), 0.04, "outer radius");
          else assert.ok(Math.max(...radii) > 0.044, `${detail} square corners`);
        }
      }, detail);
  }
  const pocket = (pitch: number) => AutoMovieArchetypeFieldGoal.part({
    width: 4, height: 1.6, bar: 0.08, pocket: { pitch, base: 1.6, crest: 0.4, twine: 0.004, stay: 0.025 },
  });
  let coarse = 0;
  readPartPieces(pocket(0.1), (_, points) => { coarse = points("netRearStrings").length; });
  readPartPieces(pocket(0.05), (_, points) => assert.ok(points("netRearStrings").length > coarse));
});

test("sizes the two floats independently of the rear stays and the rigid water polo net", () => {
  const goal = (build: Partial<AutoMovieArchetypeWaterPoloGoal.IBuild>) => AutoMovieArchetypeWaterPoloGoal.part({
    width: 3, height: 1, depth: 0.65, bar: 0.08, massKg: 39, hemEdges: true,
    build: { rear: 0.4, rows: 4, columns: 12, ...build },
  });
  const floats = { width: 0.12, height: 0.1, out: 0.16, sink: 0.04 };
  const stay = { radius: 0.014, foot: 0.06 };
  const frame = goal({ float: floats, stay });
  readPart(frame, (built) => {
    near(built.weigh().mass, 39, "floating goal");
    built.stands("hemRail", [0, 0.4, -0.65]);
  });
  let coarse = 0;
  readPartPieces(frame, (extent, points) => {
    for (const [name, centre] of [["left", 1.7], ["right", -1.7]] as const) {
      const buoy = extent(`float-${name}`);
      near(buoy.x.low, centre - 0.06, "float inner or outer face");
      near(buoy.x.high, centre + 0.06, "opposite face");
      near(buoy.y.low, -0.09, "draught");
      near(buoy.y.high, 0.01, "freeboard");
      near(buoy.z.low, -0.69, "rear end");
      near(buoy.z.high, 0.04, "front end");
      const rear = extent(`rearStay-${name}`);
      near(rear.x.size, 0.028, "stay diameter");
      near(rear.y.low, 0.06, "stay foot");
      near(rear.y.high, 0.4, "stay head");
    }
    coarse = points("netBackStrings").length;
  });
  readPartPieces(goal({ float: floats, stay: { radius: 0.02, foot: 0.08 } }), (extent) => {
    near(extent("float-left").x.high, 1.76, "float stays put");
    near(extent("rearStay-left").y.low, 0.08, "raised stay");
    near(extent("rearStay-left").x.size, 0.04, "thicker stay");
  });
  readPartPieces(goal({ stay, float: { ...floats, out: 0.2 } }), (extent) => {
    near(extent("float-left").x.high, 1.8, "outboard float");
    near(extent("rearStay-left").x.high, 1.554, "fixed stay");
  });
  for (const denser of [{ rows: 8 }, { columns: 24 }])
    readPartPieces(goal(denser), (_, points) => assert.ok(points("netBackStrings").length > coarse));
});

test("a measured goal net hangs by its edges and the water stays open underneath", () => {
  const compiler = new AutoMovieCompiler();
  const mesh = { weight: 0.12, source: "test net", fabric: { bending: 0.001 } };
  const colors = { net: "#437291", frame: "#ecdaaa" };
  try {
    const field = AutoMovieArchetypeFieldGoal.part({
      width: 4, height: 1.6, bar: 0.08, massKg: 52, section: "round", mesh, colors,
      pocket: { base: 1.6, crest: 0.4, twine: 0.004, pitch: 0.04, stay: 0.025 },
    });
    const water = AutoMovieArchetypeWaterPoloGoal.part({
      width: 2, height: 1, bar: 0.06, depth: 0.86, massKg: 24, colors,
      build: { rear: 0.4, cord: 0.003 }, mesh: { ...mesh, pitch: 0.06 },
    });
    for (const [part, mass, hems, rear] of [
      [field, 52, [4, 4, 4, 4], [0, 0, -1.6]],
      [water, 24, [3, 3, 3, 4], [0, 0.4, -0.86]],
    ] as const) {
      const goal = readPartProducts(compiler, part);
      assert.deepEqual(goal.errors, []);
      near(goal.weight!.mass, mass, "weighed with the net");
      const sheets = Object.values(goal.yields!);
      assert.deepEqual(sheets.map((sheet) => {
        assert.ok(sheet.type === "sheet");
        assert.deepEqual(sheet.fabric, mesh.fabric);
        assert.equal(sheet.source, mesh.source);
        near(sheet.open!, 0.81, "square openings");
        return new Set(sheet.held).size;
      }).sort(), hems);
      assertTriple(goal.ports![part === field ? "hemFoot" : "hemRail"]!.xyz, rear, "back edge");
      const paints = Object.values(goal.looks!).map(({ color }) => color);
      assert.ok(paints.includes(colors.frame) && paints.includes(colors.net));
    }
    for (const part of [AutoMovieArchetypeFieldGoal.part({ mesh, pocket: null }), AutoMovieArchetypeFieldGoal.part(), AutoMovieArchetypeWaterPoloGoal.part()]) {
      const goal = readPartProducts(compiler, part);
      assert.deepEqual(goal.errors, []);
      assert.deepEqual(goal.yields, {});
      assert.ok(!goal.ports?.hemCrossbar);
    }
  } finally {
    compiler.close();
  }
});

test("declares cricket wicket, field goals, ice, pool, green, targets, throwing circles and water polo goal", () => {
  readPart(AutoMovieArchetypeCricketWicket.part(), (wicket) => {
    near(wicket.weigh().mass, 1.5, "cricket wicket mass", 1e-4);
    assert.deepEqual(wicket.sites(), [
      "leftBail",
      "leftStump",
      "middleStump",
      "rightBail",
      "rightStump",
    ]);
  });

  readPart(AutoMovieArchetypeFieldGoal.part({ kind: "iceHockeyGoal", hemEdges: true }), (goal) => {
    near(goal.weigh().mass, 30, "ice hockey goal mass", 1e-4);
    for (const site of ["mouth", "crossbar", "leftPost", "rightPost", "hemCrossbar", "hemFoot"]) {
      assert.ok(goal.sites().includes(site), `missing ${site}`);
    }
  });

  readPart(AutoMovieArchetypeIcePatch.part(), (ice) => {
    assert.ok(ice.weigh().mass > 300, "ice patch density mass");
    assert.deepEqual(ice.sites(), ["top"]);
    ice.stands("top", [0, 0, 0], [0, 1, 0]);
  });

  readPart(AutoMovieArchetypePoolEdge.part({ platform: true }), (edge) => {
    near(edge.weigh().mass, 3050, "pool edge mass", 1e-4);
    assert.deepEqual(edge.sites(), [
      "backstrokeGrip",
      "deckFace",
      "edge",
      "face",
      "platform",
      "restEdge",
      "top",
      "wall",
      "water",
    ]);
  });

  readPart(AutoMovieArchetypePoolWater.part(), (water) => {
    assert.deepEqual(water.sites(), ["water"]);
    water.stands("water", [0, 0, 0], [0, 1, 0]);
  });

  readPart(AutoMovieArchetypePuttingGreen.part(), (green) => {
    near(green.weigh().mass, 1000, "putting green mass", 1e-4);
    assert.deepEqual(green.sites(), ["cup", "green"]);
  });

  readPart(AutoMovieArchetypeTarget.part({ kind: "dartboard" }), (board) => {
    near(board.weigh().mass, 4.99, "dartboard mass", 1e-4);
    assert.deepEqual(board.sites(), ["face"]);
    near(board.port("face").at[1], 1.73, "dartboard bull height", 1e-4);
  });

  readPart(AutoMovieArchetypeTarget.part({ kind: "archery" }), (archery) => {
    near(archery.weigh().mass, 20, "archery target mass", 1e-4);
    assert.deepEqual(archery.sites(), ["face"]);
  });

  readPart(AutoMovieArchetypeThrowingCircle.part({ event: "shot" }), (shot) => {
    near(shot.weigh().mass, 5, "shot circle mass", 1e-4);
    assert.deepEqual(shot.sites(), ["circle"]);
  });

  readPart(AutoMovieArchetypeThrowingCircle.part({ event: "javelin" }), (jav) => {
    near(jav.weigh().mass, 5, "javelin runway mass", 1e-4);
    assert.deepEqual(jav.sites(), ["arc"]);
  });

  readPart(AutoMovieArchetypeWaterPoloGoal.part({ hemEdges: true }), (wp) => {
    near(wp.weigh().mass, 35, "water polo goal mass", 1e-4);
    for (const site of ["mouth", "hemCrossbar", "hemRail", "hemPostLeft", "hemRearRight"]) {
      assert.ok(wp.sites().includes(site), `missing ${site}`);
    }
  });
});

test("keeps the weight, the places and the size of field apparatus in high detail", () =>
  assertHighDetailKeeps({
    hurdle: AutoMovieArchetypeHurdle.part(),
    pit: AutoMovieArchetypeJumpPit.part(),
    block: AutoMovieArchetypeStartingBlock.part(),
    gate: AutoMovieArchetypeStartingGate.part({ stalls: 2 }),
    rail: AutoMovieArchetypeRaceRail.part({ lap: 160, radius: 10 }),
    cricketWicket: AutoMovieArchetypeCricketWicket.part(),
    footballGoal: AutoMovieArchetypeFieldGoal.part({ kind: "footballGoal" }),
    iceHockeyGoal: AutoMovieArchetypeFieldGoal.part({ kind: "iceHockeyGoal" }),
    icePatch: AutoMovieArchetypeIcePatch.part(),
    poolEdge: AutoMovieArchetypePoolEdge.part({ platform: true }),
    puttingGreen: AutoMovieArchetypePuttingGreen.part(),
    dartboard: AutoMovieArchetypeTarget.part({ kind: "dartboard" }),
    archery: AutoMovieArchetypeTarget.part({ kind: "archery" }),
    shotCircle: AutoMovieArchetypeThrowingCircle.part({ event: "shot" }),
    javelinRunway: AutoMovieArchetypeThrowingCircle.part({ event: "javelin" }),
    waterPoloGoal: AutoMovieArchetypeWaterPoloGoal.part(),
  }));
