import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertBoundPart } from "../../internal/test/archetypes/assertBoundPart";
import { assertDrawnSizes } from "../../internal/test/archetypes/assertDrawnSizes";
import { assertHighDetailKeeps } from "../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeLandmine } from "./AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeParallelBars } from "./AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypeRing } from "./AutoMovieArchetypeRing";
import { AutoMovieArchetypeStillRings } from "./AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeUnevenBars } from "./AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypeWristRoller } from "./AutoMovieArchetypeWristRoller";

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

test("stands two bars side by side, open on feet or closed by crossbars", () => {
  readPart(AutoMovieArchetypeParallelBars.part(), (dip) => {
    // Rails of 40 mm at 1.3 m, on feet that reach 150 mm out from girders of 60 mm.
    dip.spans([-0.455, 0, -0.3], [0.455, 1.32, 0.3]);
    dip.stands("leftGrip", [0.275, 1.3, 0], [0, 1, 0]);
    dip.stands("rightGrip", [-0.275, 1.3, 0], [0, 1, 0]);
    assertTriple(dip.port("leftGrip").along, [0, 0, 1], "a bar runs ahead");
    near(dip.weigh().mass, 30, "dip station");
  });
  readPart(AutoMovieArchetypeParallelBars.part({ kind: "parallelBars" }), (bars) => {
    // The upper edges of rails 50 mm high at 2 m; girders of 60 mm under rails 0.5 m apart.
    bars.spans([-0.28, 0, -1.75], [0.28, 2, 1.75]);
    bars.stands("leftGrip", [0.25, 1.975, 0], [0, 1, 0]);
    near(bars.weigh().mass, 150, "parallel bars");
    assertTriple(
      [bars.weigh().centre[0], 0, bars.weigh().centre[2]], [0, 0, 0], "even");
    // Each rail gives alone, by the middle of 50 to 70 mm.
    bars.shifts("leftGrip", { barLeftSag: 0.06 }, [0, -0.06, 0]);
    bars.shifts("rightGrip", { barLeftSag: 0.06 }, [0, 0, 0]);
    bars.shifts("rightGrip", { barRightSag: 0.02 }, [0, -0.02, 0]);
    bars.refuses({ barLeftSag: 0.061 }, { barRightSag: -0.01 });
  });
  const fixture = openPartFixture({
    dip: AutoMovieArchetypeParallelBars.part(),
    closed: AutoMovieArchetypeParallelBars.part({ kind: "parallelBars", sag: undefined }),
  });
  try {
    // Two rails; two girders, four uprights and four feet, or two crossbars in their place.
    assert.deepEqual(tallyPartColors(fixture, "dip"), { "#c9a36b": 2, "#5a5f66": 10 });
    assert.equal(tallyPartColors(fixture, "closed")["#5a5f66"], 8);
  } finally {
    fixture.close();
  }
});

test("keeps each uneven bar guy at its floor anchor when the posts and feet change", () => {
  const bars = AutoMovieArchetypeUnevenBars.part({
    length: 2.5, between: 2.2, lowHeight: 1.7, highHeight: 2.6, diameter: 0.04,
    diagonal: 1.46, post: 0.06, foot: 0.04, footWidth: 0.16, overhang: 0.35,
    guySpan: 4, guyDepth: 3.6, guyDiameter: 0.012, sag: false,
  });
  readPartPieces(bars, (extent, points) => {
    for (const [name, cap, sign] of [["left", "Left", 1], ["right", "Right", -1]] as const) {
      const foot = extent(`${name}Foot`);
      assertTriple([foot.x.size, foot.y.size, foot.z.size], [0.16, 0.04, 1.9], name);
      for (const [bar, ahead, top] of [["highBar", 1, 2.58], ["lowBar", -1, 1.68]] as const) {
        const post = extent(`${bar}${cap}Post`);
        near(post.x.size, 0.06, "post diameter");
        near(post.y.high, top, "rail axis");
        near((post.x.low + post.x.high) / 2, sign * 1.1, "post centre");
        const cable = points(`${bar}${cap}Guy`);
        const distances = cable.map(([x, y, z]) => Math.hypot(x - sign * 2, y - 0.006, z - ahead * 1.8));
        assert.ok(distances.filter((r) => Math.abs(r - 0.006) <= 1e-6).length >= 3, bar);
      }
    }
  });
});

test("a bound diagonal leaves a 1.2 m run between rails 0.9 m apart in height", () => {
  const setup = { lowHeight: 1.7, highHeight: 2.6, diameter: 0.04, sag: false } as const;
  assertBoundPart("m", 1.46, (diagonal) => AutoMovieArchetypeUnevenBars.part({ ...setup, diagonal }), {
    mass: 110,
    sites: {
      lowBar: { at: [0, 1.68, -0.6], out: [0, 1, 0] },
      highBar: { at: [0, 2.58, 0.6], out: [0, 1, 0] },
    },
  });
  refusePart(AutoMovieArchetypeUnevenBars.part({ ...setup, diagonal: 0.5 }), /perpendicular offset exceeds the distance/);
});

test("sets uneven bars apart by their inner diagonal", () => {
  readPart(AutoMovieArchetypeUnevenBars.part(), (bars) => {
    const [low, high] = [bars.port("lowBar").at, bars.port("highBar").at];
    // The upper edges at 1.75 and 2.55 m of rails 39.8 mm thick, 1.555 m clear between them.
    near(low[1], 1.7301, "low");
    near(high[1], 2.5301, "high");
    near(Math.hypot(high[1] - low[1], high[2] - low[2]) - 0.0398, 1.555, "diagonal");
    near(low[2] + high[2], 0, "the origin lies midway");
    assert.ok(high[2] > 0, "the high bar stands ahead");
    near(bars.weigh().mass, 110, "mass");
    near(bars.weigh().centre[0], 0, "even");
    bars.shifts("lowBar", { lowBarSag: 0.085 }, [0, -0.085, 0]);
    bars.shifts("highBar", { lowBarSag: 0.085 }, [0, 0, 0]);
    bars.shifts("highBar", { highBarSag: 0.05 }, [0, -0.05, 0]);
    bars.refuses({ highBarSag: 0.086 });
  });
  const fixture = openPartFixture({ bars: AutoMovieArchetypeUnevenBars.part({ sag: false }) });
  try {
    const { min, max } = fixture.extent("bars");
    near(min.y, 0, "on the floor");
    near(max.y, 2.55, "highest edge");
    // Floor anchors 5.5 by 4 m apart, for cables of 10 mm.
    for (const [reach, anchor] of [
      [max.x, 2.75], [-min.x, 2.75], [max.z, 2], [-min.z, 2],
    ] as const)
      near(reach, anchor, "anchor", 0.006);
    assert.deepEqual(tallyPartColors(fixture, "bars"), {
      "#535969": 2, "#b8905d": 2, "#8a9399": 4, "#8b9096": 4,
    });
  } finally {
    fixture.close();
  }
});

test("swings, sways and turns each still ring about its cable's end", () => {
  readPart(AutoMovieArchetypeStillRings.part(), (rings) => {
    // The lower inner edge at 2.9 m of a ring 28 mm thick, hung 3 m over it.
    rings.stands("leftGrip", [0.25, 2.886, 0], [0, 1, 0]);
    rings.stands("rightGrip", [-0.25, 2.886, 0], [0, 1, 0]);
    near(rings.weigh().mass, 147, "mass");
    const [x, , z] = rings.weigh().centre;
    assertTriple([x, 0, z], [0, 0, 0], "even");
    const reach: number = 5.9 - 2.886;
    const swung = rings.port("leftGrip", { leftPivot: 30 }).at;
    assertTriple(swung, [0.25, 5.9 - reach * cosine(30), -reach * sine(30)], "swung");
    const swayed = rings.port("leftGrip", { leftSway: 20 }).at;
    assertTriple(swayed, [0.25 + reach * sine(20), 5.9 - reach * cosine(20), 0], "swayed");
    const turned = rings.port("leftGrip", { leftTwist: 90 });
    assertTriple(turned.at, [0.25, 2.886, 0], "turned");
    assertTriple(turned.along, [0, 0, -1], "turned");
    rings.shifts("rightGrip", { leftPivot: 30, leftSway: 20, leftTwist: 90 }, [0, 0, 0]);
    rings.refuses({ leftPivot: 80.1 }, { rightSway: -80.1 }, { rightTwist: 181 });
  });
  const fixture = openPartFixture({ rings: AutoMovieArchetypeStillRings.part({ ringKg: 0.4, massKg: 150 }) });
  try {
    near(fixture.extent("rings").max.y, 6, "a beam of 100 mm over the cables");
    near(fixture.weigh("rings").mass, 150, "mass");
    assert.deepEqual(tallyPartColors(fixture, "rings"), {
      // The beam, two posts and four braces.
      "#929ba2": 7, "#626d75": 2, "#45474b": 2, "#62646b": 2, "#b58755": 2, "#8b9096": 4,
    });
  } finally {
    fixture.close();
  }
});

test("ropes a boxing ring round and gives where a fighter leans", () => {
  readPart(AutoMovieArchetypeRing.part(), (ring) => {
    // 6.1 m inside the ropes, 0.85 m of apron on each side and the axis of the top rope,
    // which is 40 mm thick, 1.3 m over a canvas at 1 m.
    ring.spans([-3.9, 0, -3.9], [3.9, 2.32, 3.9]);
    ring.stands("canvas", [0, 1, 0], [0, 1, 0]);
    ring.stands("northRope", [0, 2.3, 3.05], [0, 0, -1]);
    ring.stands("southRope", [0, 2.3, -3.05], [0, 0, 1]);
    ring.stands("eastRope", [3.05, 2.3, 0], [-1, 0, 0]);
    ring.stands("westRope", [-3.05, 2.3, 0], [1, 0, 0]);
    ring.stands("corner1", [3.55, 2.3, 3.55], [0, 1, 0]);
    ring.stands("corner2", [-3.55, 2.3, 3.55]);
    ring.stands("corner3", [-3.55, 2.3, -3.55]);
    ring.stands("corner4", [3.55, 2.3, -3.55]);
    near(ring.weigh().mass, 1100, "mass");
  });
  readPart(AutoMovieArchetypeRing.part({ give: 0.3, topRope: 1.17 }), (ring) => {
    ring.stands("northRope", [0, 2.17, 3.05]);
    ring.shifts("northRope", { northRope4Sag: 0.3 }, [0, 0, 0.3]);
    ring.shifts("northRope", { northRope3Sag: 0.3 }, [0, 0, 0]);
    ring.shifts("southRope", { southRope4Sag: 0.2 }, [0, 0, -0.2]);
    ring.shifts("eastRope", { eastRope4Sag: 0.1 }, [0.1, 0, 0]);
    ring.shifts("westRope", { westRope4Sag: 0.1 }, [-0.1, 0, 0]);
    ring.refuses({ northRope4Sag: 0.31 }, { northRope4Sag: -0.01 });
  });
  const fixture = openPartFixture({
    tied: AutoMovieArchetypeRing.part(),
    cornered: AutoMovieArchetypeRing.part({ postInset: 0.85, levels: [0.5, 1.2] }),
  });
  try {
    // Four posts with a tie to each of four ropes, or posts at the very corners.
    assert.deepEqual(tallyPartColors(fixture, "tied"), {
      "#3a3d42": 1, "#c9ccd1": 20, "#b22222": 16,
    });
    assert.deepEqual(tallyPartColors(fixture, "cornered"), {
      "#3a3d42": 1, "#c9ccd1": 4, "#b22222": 8,
    });
    assertTriple(fixture.port("cornered", "corner1").at, [3.05, 2.2, 3.05], "corner");
    assertTriple(fixture.port("cornered", "northRope").at, [0, 2.2, 3.05], "upper rope");
  } finally {
    fixture.close();
  }
});

test("swings, lifts and spins a bar in a landmine", () => {
  readPart(AutoMovieArchetypeLandmine.part(), (mine) => {
    // The tube of 254 mm begins 60 mm behind the pin and is 60 mm thick.
    mine.spans([-0.15, 0, -0.314], [0.15, 0.12, 0.15]);
    mine.stands("sleeve", [0, 0.09, -0.06], [0, 0, 1]);
    near(mine.weigh().mass, 4.08, "mass");
    const lifted = mine.port("sleeve", { lift: 90 });
    assertTriple(lifted.at, [0, 0.15, 0], "lifted");
    assertTriple(lifted.out, [0, -1, 0], "lifted");
    const swung = mine.port("sleeve", { swing: 80 });
    assertTriple(swung.at, [-0.06 * sine(80), 0.09, -0.06 * cosine(80)], "swung");
    // It swings about the upright post whatever its lift is.
    const both = mine.port("sleeve", { swing: 80, lift: 30 });
    assertTriple(
      both.at,
      [-0.06 * cosine(30) * sine(80), 0.09 + 0.06 * sine(30), -0.06 * cosine(30) * cosine(80)],
      "both",
    );
    mine.shifts("sleeve", { spin: 400 }, [0, 0, 0]);
    assertTriple(mine.port("sleeve", { spin: 90 }).out, [0, 0, 1], "spun");
    mine.refuses({ lift: 91 }, { lift: -6 }, { swing: 81 }, { swing: -81 });
  });
});

test("winds a load up on a wrist roller by the arc that the bar turns", () => {
  readPart(AutoMovieArchetypeWristRoller.part(), (roller) => {
    // Grips of 152.4 mm at both ends of a bar of 393.7 mm.
    roller.stands("leftGrip", [0.12065, 0, 0], [0, 1, 0]);
    roller.stands("rightGrip", [-0.12065, 0, 0], [0, 1, 0]);
    // The strap of 1.4859 m and the clip of 60 mm hang at the far side of a core of 40 mm.
    roller.stands("load", [0, -1.5459, 0.02], [0, -1, 0]);
    near(roller.weigh().mass, 3.18, "mass");
    roller.shifts("load", { turn: 360 }, [0, 0.04 * Math.PI, 0]);
    near(roller.follows("raise", "turn", 90), 0.01 * Math.PI, "a quarter turn");
    assertTriple(roller.port("leftGrip", { turn: 90 }).out, [0, 0, -1], "toward the user");
    // It stops where the strap is one core short.
    const most: number = ((1.4459 / 0.02) * 180) / Math.PI;
    roller.shifts("load", { turn: most - 0.001 }, [0, 1.4459, 0]);
    roller.refuses({ turn: most + 0.01 }, { turn: -1 });
  });
});

const size = (axis: "x" | "y" | "z") => (fixture: IPartFixture, id: string): number => {
  const { min, max } = fixture.extent(id);
  return max[axis] - min[axis];
};
const place = (port: string, k: 0 | 1 | 2) => (fixture: IPartFixture, id: string): number =>
  fixture.port(id, port).at[k];
const parallel = AutoMovieArchetypeParallelBars.BANDS.parallelBars;
const bars = (input: AutoMovieArchetypeParallelBars.IPartParams) =>
  AutoMovieArchetypeParallelBars.part({ kind: "parallelBars", ...input });
/** Clear space between the two uneven bars. */
const diagonal = (fixture: IPartFixture, id: string): number => {
  const [low, high] = [fixture.port(id, "lowBar").at, fixture.port(id, "highBar").at];
  return Math.hypot(high[1] - low[1], high[2] - low[2]) - 0.0398;
};

test("draws each size of hung apparatus from the middle of its norm to both ends", () => {
  const uneven = AutoMovieArchetypeUnevenBars.BANDS;
  const rings = AutoMovieArchetypeStillRings.BANDS;
  const band = (row: IAutoMovieModelBand | undefined): IAutoMovieModelBand => row!;
  assertDrawnSizes({
    "parallel bars' edge": {
      make: (top) => bars({ top }), band: band(parallel.top), read: size("y"),
    },
    "parallel bars' length": {
      make: (length) => bars({ length }), band: band(parallel.length), read: size("z"),
    },
    "low bar's edge": {
      make: (lowHeight) => AutoMovieArchetypeUnevenBars.part({ lowHeight }),
      band: band(uneven.lowHeight),
      read: (fixture, id) => place("lowBar", 1)(fixture, id) + 0.0199,
    },
    "high bar's edge": {
      make: (highHeight) => AutoMovieArchetypeUnevenBars.part({ highHeight, sag: false }),
      band: band(uneven.highHeight),
      read: size("y"),
    },
    "uneven bars' diagonal": {
      make: (between) => AutoMovieArchetypeUnevenBars.part({ diagonal: between }),
      band: band(uneven.diagonal),
      read: diagonal,
    },
    "rings' spacing": {
      make: (spacing) => AutoMovieArchetypeStillRings.part({ spacing }),
      band: band(rings.spacing),
      read: (fixture, id) => 2 * place("leftGrip", 0)(fixture, id),
    },
    "rings' height": {
      make: (innerHeight) => AutoMovieArchetypeStillRings.part({ innerHeight }),
      band: band(rings.innerHeight),
      read: (fixture, id) => place("leftGrip", 1)(fixture, id) + 0.014,
    },
    "rings' thickness": {
      make: (diameter) => AutoMovieArchetypeStillRings.part({ diameter }),
      band: band(rings.diameter),
      read: (fixture, id) => 2 * (2.9 - place("leftGrip", 1)(fixture, id)),
    },
    "rings' suspension": {
      make: (suspension) => AutoMovieArchetypeStillRings.part({ suspension }),
      band: band(rings.suspension),
      // The beam of 100 mm lies over the cables.
      read: (fixture, id) => fixture.extent(id).max.y - 0.1 - 2.9,
    },
  });
});

test("keeps the weight, the places and the size of hung apparatus in high detail", () =>
  assertHighDetailKeeps({
    dip: AutoMovieArchetypeParallelBars.part(),
    parallel: AutoMovieArchetypeParallelBars.part({ kind: "parallelBars" }),
    uneven: AutoMovieArchetypeUnevenBars.part(),
    rings: AutoMovieArchetypeStillRings.part(),
    ring: AutoMovieArchetypeRing.part(),
    landmine: AutoMovieArchetypeLandmine.part(),
    roller: AutoMovieArchetypeWristRoller.part(),
  }));
