import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { quantity } from "../../../internal/authored-measures/quantity";
import { assertDrawnExtent } from "../../../internal/test/archetypes/assertDrawnExtent";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeExerciseBall } from "../../gym/AutoMovieArchetypeExerciseBall";
import { AutoMovieArchetypeRhythmicBall } from "../../gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";
import { AutoMovieArchetypeShot } from "./AutoMovieArchetypeShot";
import { AutoMovieArchetypeWaterPoloBall } from "./AutoMovieArchetypeWaterPoloBall";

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

const withParts = (
  parts: Parameters<typeof openPartFixture>[0],
  check: (fixture: IPartFixture) => void,
): void => {
  const fixture: IPartFixture = openPartFixture(parts);
  try {
    check(fixture);
  } finally {
    fixture.close();
  }
};

test("rests each ball of a sport on the floor at the size of its rule", () => {
  // Diameter and mass in the middle of each rule, or at the one end that it states.
  const balls: Readonly<Record<AutoMovieArchetypeBall.Kind, readonly [across: number, kg: number]>> = {
    football: [0.69 / Math.PI, 0.43],
    futsal: [0.63 / Math.PI, 0.42],
    basketball: [0.76 / Math.PI, 0.6],
    volleyball: [0.66 / Math.PI, 0.27],
    handball: [0.59 / Math.PI, 0.45],
    tennis: [0.067, 0.0577],
    tableTennis: [0.04, 0.00272],
    padel: [0.0656, 0.0577],
    squash: [0.04, 0.024],
    // 9 1/8 in round and 5 1/8 oz.
    baseball: [0.231775 / Math.PI, 0.145291305],
    softball: [0.305 / Math.PI, 0.1882],
    golf: [0.04267, 0.04593],
    cricket: [0.2265 / Math.PI, 0.15945],
    // 8.5475 in across and 16 lb.
    bowling: [0.2171065, 7.257477921],
    // 2.2525 in across and 5 3/4 oz.
    pool: [0.0572135, 0.163009757],
    rugby: [0.6 / Math.PI, 0.435],
    // 21 1/8 in round and 14 1/2 oz.
    americanFootball: [0.536575 / Math.PI, 0.411068089],
    fieldHockey: [0.2295 / Math.PI, 0.1595],
    lacrosse: [0.2 / Math.PI, 0.14529],
    puck: [0.076, 0.163],
  };
  const lengths: Readonly<Partial<Record<AutoMovieArchetypeBall.Kind, number>>> = {
    rugby: 0.29,
    // 11 1/8 in.
    americanFootball: 0.282575,
    puck: 0.076,
  };
  withParts(
    Object.fromEntries(
      Object.keys(balls).map((kind) => [kind, AutoMovieArchetypeBall.part({ kind: kind as AutoMovieArchetypeBall.Kind })]),
    ),
    (fixture) => {
      for (const [kind, [across, kg]] of Object.entries(balls)) {
        const height: number = kind === "puck" ? 0.025 : across;
        const long: number = lengths[kind as AutoMovieArchetypeBall.Kind] ?? across;
        const { min, max } = fixture.extent(kind);
        near(min.y, 0, `${kind} on the floor`);
        near(max.y, height, `${kind} height`);
        near(max.x - min.x, long, `${kind} length`);
        near(max.z - min.z, across, `${kind} breadth`, 1e-3 * across);
        const { mass, centre } = fixture.weigh(kind);
        near(mass, kg, `${kind} mass`, 1e-8);
        assertTriple(centre, [0, height / 2, 0], `${kind} centre`, 1e-6);
        assertTriple(fixture.port(kind, "grip").at, [0, height / 2, 0], `${kind} grip`);
        assertTriple(fixture.port(kind, "top").at, [0, height, 0], `${kind} top`);
      }
      assert.deepEqual([...fixture.sites("puck")].sort(), ["edge", "grip", "top"]);
      assertTriple(fixture.port("puck", "edge").at, [0, 0.0125, 0.038], "puck's edge");
      assertTriple(fixture.port("puck", "edge").out, [0, 0, 1], "puck's edge");
      assertTriple(fixture.port("puck", "edge").along, [1, 0, 0], "puck's edge");
      assert.deepEqual([...fixture.sites("rugby")].sort(), ["grip", "top"]);
    },
  );
});

test("makes a ball of no sport from its author's sizes", () => {
  withParts(
    {
      beach: AutoMovieArchetypeBall.part({ diameter: 0.4, massKg: 0.1, material: "plastic" }),
      egg: AutoMovieArchetypeBall.part({ shape: "oval", diameter: 0.1, length: 0.3, massKg: 0.2 }),
      disc: AutoMovieArchetypeBall.part({ shape: "disc", diameter: 0.27, length: 0.02, massKg: 0.175 }),
      round: AutoMovieArchetypeBall.part({ kind: "football", circumference: 0.5 }),
    },
    (fixture) => {
      near(fixture.extent("beach").max.y, 0.4, "beach ball");
      near(fixture.weigh("beach").mass, 0.1, "beach ball");
      near(fixture.extent("egg").max.x, 0.15, "egg");
      near(fixture.extent("egg").max.y, 0.1, "egg");
      near(fixture.extent("disc").max.y, 0.02, "disc");
      assertTriple(fixture.port("disc", "edge").at, [0, 0.01, 0.135], "disc");
      near(fixture.port("round", "top").at[1], 0.5 / Math.PI, "small football");
      near(fixture.weigh("round").mass, 0.43, "small football");
    },
  );
});

test("stands both hands and a sitter on a ball to train with", () => {
  withParts(
    {
      men: AutoMovieArchetypeWaterPoloBall.part(),
      women: AutoMovieArchetypeWaterPoloBall.part({ game: "women" }),
      rhythmic: AutoMovieArchetypeRhythmicBall.part(),
      exercise: AutoMovieArchetypeExerciseBall.part(),
      medicine: AutoMovieArchetypeExerciseBall.part({ fill: "solid", diameter: 0.28, massKg: 6, material: "rubber" }),
      shot: AutoMovieArchetypeShot.part(),
      small: AutoMovieArchetypeShot.part({ kind: "women" }),
    },
    (fixture) => {
      const measured: Readonly<Record<string, readonly [across: number, kg: number]>> = {
        men: [0.695 / Math.PI, 0.425],
        women: [0.66 / Math.PI, 0.425],
        rhythmic: [0.19, 0.41],
        exercise: [0.65, 1.2],
        medicine: [0.28, 6],
        shot: [0.12, 7.26],
        small: [0.1025, 4],
      };
      for (const [id, [across, kg]] of Object.entries(measured)) {
        near(fixture.extent(id).min.y, 0, `${id} on the floor`);
        near(fixture.extent(id).max.y, across, `${id} height`);
        near(fixture.weigh(id).mass, kg, `${id} mass`);
        assertTriple(fixture.port(id, "grip").at, [0, across / 2, 0], `${id} grip`);
        assertTriple(fixture.port(id, "top").at, [0, across, 0], `${id} top`);
      }
      assertTriple(fixture.port("rhythmic", "push").at, [0, 0, 0], "palm");
      assertTriple(fixture.port("rhythmic", "push").out, [0, -1, 0], "palm");
      for (const [hand, side] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
        assertTriple(fixture.port("exercise", hand).at, [0, 0.325, 0], hand);
        assertTriple(fixture.port("exercise", hand).out, [side, 0, 0], hand);
        assertTriple(fixture.port("exercise", hand).along, [0, 0, 1], hand);
      }
      // The seat is a patch of 0.325 m over the crown and begins at its front edge.
      assertTriple(fixture.port("exercise", "seat").at, [0, 0.65, 0.1625], "seat");
      assertTriple(fixture.port("exercise", "seat").out, [0, 1, 0], "seat");
    },
  );
});

test("turns a hollow ball like its shell and a full one like a full one", () => {
  withParts(
    {
      football: AutoMovieArchetypeBall.part({ kind: "football" }),
      golf: AutoMovieArchetypeBall.part({ kind: "golf" }),
      squash: AutoMovieArchetypeBall.part({ kind: "squash" }),
      rugby: AutoMovieArchetypeBall.part({ kind: "rugby" }),
      exercise: AutoMovieArchetypeExerciseBall.part(),
      medicine: AutoMovieArchetypeExerciseBall.part({ fill: "solid", diameter: 0.28, massKg: 6 }),
      stated: AutoMovieArchetypeBall.part({ diameter: 0.2, massKg: 0.5, wall: 0.02 }),
    },
    (fixture) => {
      const moments = (id: string): readonly number[] => {
        const parts = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "moments" },
          ),
        );
        const [ball, ...others] = Object.values(parts);
        assert.equal(others.length, 0, id);
        const { x, y, z } = ball!.inertia;
        return [x, y, z].sort((one, other) => one - other);
      };
      const thin = (kg: number, across: number): number => (2 / 3) * kg * (across / 2) ** 2;
      const full = (kg: number, across: number): number => (2 / 5) * kg * (across / 2) ** 2;
      const walled = (kg: number, across: number, wall: number): number => {
        const [outer, inner] = [across / 2, across / 2 - wall];
        return ((2 / 5) * kg * (outer ** 5 - inner ** 5)) / (outer ** 3 - inner ** 3);
      };
      for (const [id, expected] of [
        ["football", thin(0.43, 0.69 / Math.PI)],
        ["golf", full(0.04593, 0.04267)],
        // Rubber of 6 mm.
        ["squash", walled(0.024, 0.04, 0.006)],
        ["exercise", thin(1.2, 0.65)],
        ["medicine", full(6, 0.28)],
        ["stated", walled(0.5, 0.2, 0.02)],
      ] as const)
        for (const moment of moments(id))
          near(moment / expected, 1, `${id} moment`, 1e-6);
      // Round its long axis a skin of 4 mm lies nearly all at the surface.
      const [long, , end] = moments("rugby");
      const across: number = 0.6 / Math.PI;
      assert.ok(long! > 1.35 * full(0.435, across), `rugby round its length: ${long}`);
      assert.ok(long! < thin(0.435, across) * 1.1, `rugby round its length: ${long}`);
      assert.ok(end! > 1.2 * long!, `rugby end over end: ${end}`);
    },
  );
});

test("bounces a ball by the share of its fall that its rule gives back", () => {
  withParts(
    {
      basketball: AutoMovieArchetypeBall.part({ kind: "basketball" }),
      tennis: AutoMovieArchetypeBall.part({ kind: "tennis" }),
      cricket: AutoMovieArchetypeBall.part({ kind: "cricket" }),
      flat: AutoMovieArchetypeBall.part({ kind: "basketball", restitution: 0.2, rolling: 0.004 }),
      golf: AutoMovieArchetypeBall.part({ kind: "golf" }),
    },
    (fixture) => {
      const answers = (id: string) =>
        requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "statedRig" },
          ),
        )?.materials ?? [];
      const materialsOf = (id: string): readonly string[] => {
        const solids = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "solids" },
          ),
        );
        return [
          ...new Set(
            Object.values(solids).flatMap((shapes) => shapes.map(({ material }) => material)),
          ),
        ];
      };
      const bounced = (id: string): number | null =>
        requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "restitution" },
          ),
        );
      // 1035 to 1085 mm back from 1800 mm, and 135 to 147 cm from 254 cm.
      for (const [id, material, back] of [
        ["basketball", "rubber", 1.06 / 1.8],
        ["tennis", "felt", 1.41 / 2.54],
      ] as const) {
        const [surface, ...others] = materialsOf(id);
        assert.equal(others.length, 0, id);
        assert.equal(surface, material, id);
        assert.deepEqual(answers(id), [], id);
        const restitution = bounced(id);
        assert.ok(typeof restitution === "number", id);
        near(restitution * restitution, back, `${id} height back`, 1e-9);
      }
      const [cricketRow, ...cricketOthers] = answers("cricket");
      assert.equal(cricketOthers.length, 0, "cricket");
      assert.equal(cricketRow!.id, "composite", "cricket");
      near(cricketRow!.restitution! * cricketRow!.restitution!, 0.609 * 0.609, "cricket height back", 1e-9);
      assert.deepEqual(answers("flat"), [{ id: "rubber", restitution: 0.2, rolling: 0.004 }]);
      assert.equal(bounced("golf"), null, "no rule tells it");
      assert.deepEqual(answers("golf"), [], "no rule tells it");
    },
  );
});

test("draws each ball in its own color or its author's", () => {
  withParts(
    {
      basketball: AutoMovieArchetypeBall.part({ kind: "basketball" }),
      puck: AutoMovieArchetypeBall.part({ kind: "puck" }),
      painted: AutoMovieArchetypeBall.part({ kind: "tennis", color: "#0a141e" }),
      shot: AutoMovieArchetypeShot.part({ color: "#0a141f" }),
      polo: AutoMovieArchetypeWaterPoloBall.part({ color: "#0a1420" }),
      rhythmic: AutoMovieArchetypeRhythmicBall.part({ color: "#0a1421" }),
      exercise: AutoMovieArchetypeExerciseBall.part({ color: "#0a1422" }),
    },
    (fixture) => {
      for (const [id, color] of Object.entries({
        basketball: "#d2691e",
        puck: "#111111",
        painted: "#0a141e",
        shot: "#0a141f",
        polo: "#0a1420",
        rhythmic: "#0a1421",
        exercise: "#0a1422",
      }))
        assert.deepEqual(tallyPartColors(fixture, id), { [color]: 1 }, id);
    },
  );
});

/** A size left to the draw, and how the finished ball tells it. */
interface IDrawn {
  readonly part: IAutoMoviePartAssembly;
  readonly plain: IAutoMoviePartAssembly;
  readonly band: IAutoMovieModelBand;
  readonly read: (fixture: IPartFixture, id: string) => number;
}

const across = (fixture: IPartFixture, id: string): number =>
  fixture.port(id, "top").at[1];
const round = (fixture: IPartFixture, id: string): number =>
  Math.PI * across(fixture, id);
const weight = (fixture: IPartFixture, id: string): number => fixture.weigh(id).mass;

const DRAWN: Readonly<Record<string, IDrawn>> = Object.fromEntries([
  ...AutoMovieArchetypeBall.CHOICES.kind.flatMap((kind) =>
    Object.entries(AutoMovieArchetypeBall.BANDS[kind])
      .filter((entry): entry is [string, IAutoMovieModelBand] => isBand(entry[1]))
      .map(([size, band]): [string, IDrawn] => [
        `${kind} ${size}`,
        {
          part: AutoMovieArchetypeBall.part({
            kind,
            [size === "mass" ? "massKg" : size]: quantity("size"),
          }),
          plain: AutoMovieArchetypeBall.part({ kind }),
          band,
          read: size === "mass"
            ? weight
            : size === "circumference"
              ? round
              : size === "length"
                ? (fixture, id) => 2 * fixture.extent(id).max.x
                : across,
        },
      ]),
  ),
  ...(["men", "women"] as const).map((kind): [string, IDrawn] => [
    `${kind}'s shot`,
    {
      part: AutoMovieArchetypeShot.part({ kind, diameter: quantity("size") }),
      plain: AutoMovieArchetypeShot.part({ kind }),
      band: AutoMovieArchetypeShot.BANDS[kind].diameter!,
      read: across,
    },
  ]),
  ...(["men", "women"] as const).map((game): [string, IDrawn] => [
    `${game}'s water polo ball`,
    {
      part: AutoMovieArchetypeWaterPoloBall.part({ game, circumference: quantity("size") }),
      plain: AutoMovieArchetypeWaterPoloBall.part({ game }),
      band: (game === "men" ? AutoMovieArchetypeWaterPoloBall.BANDS : AutoMovieArchetypeWaterPoloBall.WOMEN_BANDS).circumference!,
      read: round,
    },
  ]),
  [
    "rhythmic ball",
    {
      part: AutoMovieArchetypeRhythmicBall.part({ diameter: quantity("size") }),
      plain: AutoMovieArchetypeRhythmicBall.part(),
      band: AutoMovieArchetypeRhythmicBall.BANDS.diameter,
      read: across,
    },
  ],
]);

function isBand(
  figure: IAutoMovieModelBand | IAutoMovieModelValue | undefined,
): figure is IAutoMovieModelBand {
  return figure !== undefined && "minimum" in figure;
}

test("draws each size of a rule from its middle to both of its ends", () => {
  const use = (
    { part, band }: IDrawn,
    options: Partial<IAutoMoviePartUse> = {},
  ): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(part, {
      draw: {
        family: "ball",
        units: { size: band.unit },
        unseeded: "midpoint",
        bands: { size: band },
      },
      ...options,
    });
  assert.ok(Object.keys(DRAWN).length > 40);
  withParts(
    Object.fromEntries(
      Object.entries(DRAWN).flatMap(([name, drawn]) => [
        [name, use(drawn)],
        [`${name}/plain`, AutoMovieArchetypePart.use(drawn.plain)],
        [`${name}/least`, use(drawn, { values: { size: drawn.band.minimum } })],
        [`${name}/most`, use(drawn, { values: { size: drawn.band.maximum } })],
      ]),
    ),
    (fixture) => {
      for (const [name, { band, read }] of Object.entries(DRAWN)) {
        near(read(fixture, name), (band.minimum + band.maximum) / 2, `${name} middle`);
        near(read(fixture, `${name}/plain`), read(fixture, name), `${name} without a draw`);
        near(read(fixture, `${name}/least`), band.minimum, `${name} least`);
        near(read(fixture, `${name}/most`), band.maximum, `${name} most`);
      }
    },
  );
});

const DETAILED: Readonly<Record<string, IAutoMoviePartAssembly>> = {
  ...Object.fromEntries(AutoMovieArchetypeBall.CHOICES.kind.map((kind) => [kind, AutoMovieArchetypeBall.part({ kind })])),
  waterPolo: AutoMovieArchetypeWaterPoloBall.part(),
  rhythmic: AutoMovieArchetypeRhythmicBall.part(),
  air: AutoMovieArchetypeExerciseBall.part(),
  solid: AutoMovieArchetypeExerciseBall.part({ fill: "solid" }),
  shot: AutoMovieArchetypeShot.part(),
};

test("keeps the weight, the places and the size of a ball in high detail", () => {
  withParts(
    Object.fromEntries(
      Object.entries(DETAILED).flatMap(([name, part]) => [
        [name, AutoMovieArchetypePart.use(part)],
        [`${name}/high`, AutoMovieArchetypePart.use(part, { detail: "high" })],
      ]),
    ),
    (fixture) => {
      for (const [name, part] of Object.entries(DETAILED)) {
        assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
        for (const port of Object.keys(part.ports ?? {}))
          assert.deepEqual(
            fixture.port(`${name}/high`, port),
            fixture.port(name, port),
            `${name} ${port}`,
          );
        const { plain, drawn } = assertDrawnExtent(fixture, name, `${name}/high`);
        const across: number = plain.max.x - plain.min.x;
        for (const axis of ["x", "y", "z"] as const) {
          near(drawn.min[axis], plain.min[axis], `${name} drawn from ${axis}`, 0.03 * across);
          near(drawn.max[axis], plain.max[axis], `${name} drawn to ${axis}`, 0.03 * across);
        }
      }
    },
  );
});

test("leaves the other ball where it lies when one is changed", () => {
  withParts(
    { one: AutoMovieArchetypeBall.part({ kind: "football" }), other: AutoMovieArchetypeBall.part({ kind: "basketball" }) },
    (fixture) => {
      const read = (id: string) => ({
        mass: fixture.weigh(id),
        top: fixture.port(id, "top"),
      });
      const other = read("other");
      const taken = fixture.compiler.parts.update(
        AutoMovieArchetypePart.model("one", AutoMovieArchetypePart.use(AutoMovieArchetypeBall.part({ kind: "golf" }))),
      );
      assert.ok(taken.success);
      near(read("one").mass.mass, 0.04593, "changed ball");
      assert.deepEqual(read("other"), other);
    },
  );
});
