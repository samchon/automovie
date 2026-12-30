import type {
  IAutoMovieModelBand,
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
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBowlingPin as BowlingPin } from "./AutoMovieArchetypeBowlingPin";
import { AutoMovieArchetypeCue as Cue } from "./AutoMovieArchetypeCue";
import { AutoMovieArchetypeDiscus as Discus } from "./AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeGolfTee as GolfTee } from "./AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeHammerThrow as HammerThrow } from "./AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeJavelin as Javelin } from "./AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeRelayBaton as RelayBaton } from "./AutoMovieArchetypeRelayBaton";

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

const INCH: number = 0.0254;

test("balances a bowling pin where the USBC asks for it", () => {
  readPart(BowlingPin.part(), (pin) => {
    pin.stands("grip", [0, 4.5 * INCH, 0], [0, 0, -1]);
    assertTriple(pin.port("grip").along, [0, 1, 0], "grip");
    pin.stands("rest", [0, 0, 0], [0, -1, 0]);
    assert.deepEqual(pin.sites(), ["grip", "rest"]);
    const { mass, centre } = pin.weigh();
    // 56 oz, in the middle of 3 lb 6 oz to 3 lb 10 oz.
    near(mass, 1.587573295, "mass", 1e-8);
    // The centre of gravity lies 5 40/64 to 5 60/64 in over the base.
    assert.ok(centre[1] > 5.625 * INCH && centre[1] < 5.9375 * INCH, `centre at ${centre[1]}`);
  });
  const [half, height] = [2.383 * INCH, 15 * INCH];
  readPart(BowlingPin.part(), (pin) =>
    pin.spans([-half, 0, -half], [half, height, half]));
});

test("stretches a bowling pin between its own base, belly, neck and head", () => {
  const listed = {
    height: 15 * INCH,
    baseDiameter: 2.031 * INCH,
    bellyDiameter: 4.766 * INCH,
    bellyHeight: 4.5 * INCH,
    neckDiameter: 1.797 * INCH,
    neckHeight: 10 * INCH,
    headDiameter: 2.546 * INCH,
  };
  let centre: number = 0;
  readPart(BowlingPin.part(), (pin) => (centre = pin.weigh().centre[1]));
  readPart(
    BowlingPin.part(
      Object.fromEntries(Object.entries(listed).map(([name, size]) => [name, 2 * size])),
    ),
    (pin) => {
      near(pin.weigh().centre[1], 2 * centre, "centre of a pin of twice the size");
      pin.stands("grip", [0, 9 * INCH, 0]);
    },
  );
  // A pin whose neck alone is higher ends where the listed one does.
  readPart(BowlingPin.part({ neckHeight: 11 * INCH }), (pin) => {
    const half: number = 2.383 * INCH;
    pin.spans([-half, 0, -half], [half, 15 * INCH, half]);
    assert.ok(pin.weigh().centre[1] > centre, "more wood stands above the belly");
  });
});

test("lays a discus flat with its steel rim outside", () => {
  readPart(Discus.part(), (discus) => {
    discus.spans([-0.11, 0, -0.11], [0.11, 0.045, 0.11]);
    discus.stands("grip", [0, 0.0225, 0], [0, 1, 0]);
    // The rim is 12.5 mm thick about the middle, 6.25 mm in from the edge.
    discus.stands("edge", [0, 0.02875, 0.10375], [0, 1, 0]);
    assertTriple(discus.port("edge").along, [1, 0, 0], "edge");
    near(discus.weigh().mass, 2, "mass");
    assertTriple(discus.weigh().centre, [0, 0.0225, 0], "centre", 1e-6);
  });
  readPart(Discus.part({ kind: "women" }), (discus) => {
    discus.spans([-0.0905, 0, -0.0905], [0.0905, 0.038, 0.0905]);
    near(discus.weigh().mass, 1, "mass");
  });
});

test("stands a relay baton on its open back end", () => {
  readPart(RelayBaton.part(), (baton) => {
    baton.spans([-0.02, 0, -0.02], [0.02, 0.3, 0.02]);
    baton.stands("grip", [0, 0.15, 0], [0, 0, -1]);
    for (const [front, back] of [["front", "back"], ["frontTip", "backTip"]] as const) {
      baton.stands(front, [0, 0.3, 0], [0, 1, 0]);
      baton.stands(back, [0, 0, 0], [0, -1, 0]);
    }
    near(baton.weigh().mass, 0.05, "mass");
    assertTriple(baton.weigh().centre, [0, 0.15, 0], "centre", 1e-6);
  });
});

test("turns a plastic tee with the measured lip, seat, flare and point", () => {
  const sizes = {
    height: 0.025, buried: 0.03, stem: 0.002, head: 0.006, seat: 0.003,
    lip: 0.001, lipWidth: 0.0015, flare: 0.007, point: 0.0005,
    densityKgPerM3: 900, material: "plastic", color: "#316a78",
  };
  const tee = GolfTee.part(sizes);
  const bound = A.use(GolfTee.part({
    ...sizes, stem: { dimension: "stem" }, flare: { dimension: "flare" },
  }), {
    draw: { family: "profile", units: { stem: "m", flare: "m" }, fixed: { stem: 0.002, flare: 0.007 } },
  });
  const fixture = openPartFixture({ tee, bound, dense: GolfTee.part({ ...sizes, densityKgPerM3: 1800 }) });
  try {
    const solids = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "tee" }, { type: "solids" },
    ));
    assert.deepEqual(new Set(Object.values(solids).flatMap((pieces) =>
      pieces.map(({ material }) => material))), new Set(["plastic"]));
    assert.equal(tallyPartColors(fixture, "tee")["#316a78"], 3);
    near(fixture.weigh("dense").mass, 2 * fixture.weigh("tee").mass, "density", 1e-9);
    near(fixture.weigh("bound").mass, fixture.weigh("tee").mass, "drawn flare volume", 1e-9);
    assertTriple(fixture.port("bound", "seat").at, [0, 0.025, 0], "drawn cup bottom");
    assertTriple(fixture.port("tee", "seat").at, [0, 0.025, 0], "cup bottom");
  } finally {
    fixture.close();
  }
  readPartPieces(tee, (_, points) => {
    const ring = (piece: string, level: number, radius: number): void =>
      assert.ok(points(piece).some(([x, y, z]) =>
        Math.abs(y - level) <= 1e-7 && Math.abs(Math.hypot(x, z) - radius) <= 1e-7,
      ), `${piece} radius ${radius} at ${level}`);
    ring("spike", -0.03, 0.0005);
    ring("tee", 0.018, 0.002);
    ring("lip", 0.025, 0.003);
    ring("lip", 0.025, 0.0055);
    ring("lip", 0.026, 0.0045);
    ring("lip", 0.026, 0.006);
  });
});

test("weighs a golf tee by its wood and buries only a stated spike", () => {
  readPart(GolfTee.part(), (tee) => {
    // A stem of 122.15 mm3, a flare of 117.64 mm3 and a lip of 15.41 mm3 at 600 kg/m3.
    near(tee.weigh().mass, 1.5312e-4, "tee", 1e-8);
    for (const cup of ["seat", "mount"]) tee.stands(cup, [0, 0.015, 0], [0, 1, 0]);
    tee.spans([-0.0055, 0, -0.0055], [0.0055, 0.01545, 0.0055]);
  });
  readPart(GolfTee.part({ height: 0.02, buried: 0.035 }), (tee) => {
    tee.stands("mount", [0, 0.02, 0]);
    tee.spans([-0.0055, -0.035, -0.0055], [0.0055, 0.02045, 0.0055]);
  });
});

test("hangs nearly all of a throwing hammer's weight in its head", () => {
  readPart(HammerThrow.part(), (hammer) => {
    // From the head's far end to the inside of a grip 12 mm thick.
    hammer.stands("grip", [0, 1.221, 0], [0, 1, 0]);
    assertTriple(hammer.port("grip").along, [1, 0, 0], "grip");
    hammer.stands("tip", [0, 0, 0], [0, -1, 0]);
    // Half of the 110 to 130 mm of the rule's head.
    hammer.stands("head", [0, 0.06, 0], [0, -1, 0]);
    near(hammer.weigh().mass, 7.26, "mass");
    // 55.2 g of wire at 0.6175 m, 94.2 g of braces at 1.168 m and 97.7 g of grip at 1.221 m
    // lift the centre out of the head's middle at 0.06 m.
    assertTriple(hammer.weigh().centre, [0, 0.0942, 0], "centre", 1e-3);
  });
  readPart(HammerThrow.part({ kind: "women", handleWidth: 0.13 }), (hammer) => {
    hammer.stands("grip", [0, 1.201, 0]);
    hammer.stands("tip", [0, 0, 0], [0, -1, 0]);
    // Half of the 95 to 110 mm of the women's rule head.
    hammer.stands("head", [0, 0.05125, 0], [0, -1, 0]);
    near(hammer.weigh().mass, 4, "mass");
  });
});

test("balances a javelin of either category within the rule", () => {
  for (const [kind, length, balance, kg, low, high] of [
    ["men", 2.65, 0.98, 0.8, 0.9, 1.06],
    ["women", 2.25, 0.86, 0.6, 0.8, 0.92],
  ] as const)
    readPart(Javelin.part({ kind }), (javelin) => {
      javelin.stands("grip", [0, balance, 0], [0, 0, -1]);
      assertTriple(javelin.port("grip").along, [0, 1, 0], "grip");
      javelin.stands("tip", [0, 0, 0], [0, -1, 0]);
      const { mass, centre } = javelin.weigh();
      near(mass, kg, `${kind}'s mass`);
      assert.ok(centre[1] > low && centre[1] < high, `${kind}'s balance at ${centre[1]}`);
      // The cord stands 3 mm out of the shaft.
      const half: number = (kind === "men" ? 0.01375 : 0.01125) + 0.003;
      javelin.spans([-half, 0, -half], [half, length, half]);
    });
});

test("lies a cue along X and takes it apart at the joint", () => {
  const [reach, y] = [29 * INCH, 0.625 * INCH];
  readPart(Cue.part(), (cue) => {
    cue.spans([-reach, 0, -y], [reach, 2 * y, y]);
    cue.stands("tip", [reach, y, 0], [1, 0, 0]);
    // The butt's wood ends at its collar, 20 mm from the joint.
    cue.stands("buttGrip", [-(reach + 0.02) / 2, y, 0], [0, 0, 1]);
    // The shaft runs from its collar to the ferrule, 25 mm from the end.
    cue.stands("shaftGrip", [(0.02 + reach - 0.025) / 2, y, 0], [0, 0, 1]);
    assertTriple(cue.port("shaftGrip").along, [1, 0, 0], "shaft");
    // 19 1/2 oz.
    near(cue.weigh().mass, 0.552815701, "mass", 1e-8);
    assert.ok(cue.weigh().centre[0] < 0, "a cue balances in its butt");
  });
  readPart(Cue.part({ piece: "shaft", shaft: "13mm" }), (shaft) => {
    assert.deepEqual(shaft.sites(), ["shaftGrip", "tip"]);
    shaft.stands("tip", [reach, y, 0]);
    // 91.24 g of maple, 49.11 g of collar, 2.67 g of ferrule and 0.68 g of leather.
    near(shaft.weigh().mass, 0.1437, "shaft", 1e-5);
  });
  readPart(Cue.part({ piece: "butt", buttSize: "skinny", massKg: 0.43 }), (butt) => {
    assert.deepEqual(butt.sites(), ["buttGrip"]);
    const half: number = 0.6025 * INCH;
    // The pin stands 20 mm out of the joint.
    butt.spans([-reach, 0, -half], [0.02, 2 * half, half]);
    near(butt.weigh().mass, 0.43, "butt");
  });
});

test("paints each piece of an implement in its own color or its author's", () => {
  const own: string = "#0a141e";
  const painted: readonly (readonly [
    part: IAutoMoviePartAssembly,
    pieces: Readonly<Record<string, number>>,
  ])[] = [
    // A foot, a neck and a head between two bands.
    [BowlingPin.part(), { "#f7f2e9": 3, "#b12731": 2 }],
    [BowlingPin.part({ colors: { bands: own } }), { "#f7f2e9": 3, [own]: 2 }],
    [Discus.part({ colors: { rim: own } }), { "#8a8d91": 1, [own]: 1 }],
    // The grip and the two braces that hold it.
    [HammerThrow.part({ colors: { handle: own } }), { "#4a4d52": 1, "#8a8d91": 1, [own]: 3 }],
    [Javelin.part({ colors: { cord: own } }), { "#8d9197": 1, "#c9ccd1": 2, [own]: 1 }],
    // A stem with its flare, and the lip round the cup.
    [GolfTee.part(), { "#dca96c": 2 }],
    [GolfTee.part({ color: own }), { [own]: 2 }],
    [RelayBaton.part({ color: own }), { [own]: 1 }],
  ];
  const fixture = openPartFixture({
    ...Object.fromEntries(painted.map(([part], k) => [`painted${k}`, part])),
    cue: Cue.part({ colors: { tip: own } }),
  });
  try {
    // Compared at once, so that one failure tells of every implement.
    assert.deepEqual(
      painted.map((_, k) => tallyPartColors(fixture, `painted${k}`)),
      painted.map(([, pieces]) => pieces),
    );
    const cue = tallyPartColors(fixture, "cue");
    assert.equal(cue[own], 1, "tip");
    // Wood on either side of a metal joint, and a ferrule under the tip.
    for (const color of ["#3b2414", "#b9bcc2", "#e8d8b8", "#f3efe4"])
      assert.ok(cue[color]! > 0, color);
    assert.equal(cue["#3d5a86"], undefined, "stock tip");
    assert.equal(cue.none, undefined);
  } finally {
    fixture.close();
  }
});

/** A size left to the draw, and how the finished thing tells it. */
interface IDrawn {
  readonly part: IAutoMoviePartAssembly;
  readonly plain: IAutoMoviePartAssembly;
  readonly band: IAutoMovieModelBand;
  readonly read: (fixture: IPartFixture, id: string) => number;
}

const wide = (fixture: IPartFixture, id: string): number =>
  2 * fixture.extent(id).max.x;
const tall = (fixture: IPartFixture, id: string): number => fixture.extent(id).max.y;
const KINDS = ["men", "women"] as const;

const DRAWN: Readonly<Record<string, IDrawn>> = Object.fromEntries([
  [
    "cue's weight",
    {
      part: Cue.part({ massKg: quantity("size") }),
      plain: Cue.part(),
      band: Cue.BANDS.mass!,
      read: (fixture, id) => fixture.weigh(id).mass,
    },
  ] as [string, IDrawn],
  ...KINDS.flatMap((kind): [string, IDrawn][] => [
    [
      `${kind}'s discus across`,
      {
        part: Discus.part({ kind, diameter: quantity("size") }),
        plain: Discus.part({ kind }),
        band: Discus.BANDS[kind].diameter!,
        read: wide,
      },
    ],
    [
      `${kind}'s discus thick`,
      {
        part: Discus.part({ kind, thickness: quantity("size") }),
        plain: Discus.part({ kind }),
        band: Discus.BANDS[kind].thickness!,
        read: tall,
      },
    ],
    [
      `${kind}'s discus rim`,
      {
        part: Discus.part({ kind, rim: quantity("size") }),
        plain: Discus.part({ kind }),
        band: Discus.BANDS[kind].rim!,
        // The middle of the rim's section lies half its thickness in from the edge.
        read: (fixture, id) =>
          wide(fixture, id) - 2 * fixture.port(id, "edge").at[2],
      },
    ],
    [
      `${kind}'s hammer head`,
      {
        part: HammerThrow.part({ kind, diameter: quantity("size") }),
        plain: HammerThrow.part({ kind }),
        band: HammerThrow.BANDS[kind].diameter!,
        read: (fixture, id) => 2 * fixture.extent(id).max.z,
      },
    ],
    [
      `${kind}'s javelin long`,
      {
        part: Javelin.part({ kind, length: quantity("size") }),
        plain: Javelin.part({ kind }),
        band: Javelin.BANDS[kind].length!,
        read: tall,
      },
    ],
    [
      `${kind}'s javelin thick`,
      {
        part: Javelin.part({ kind, diameter: quantity("size") }),
        plain: Javelin.part({ kind }),
        band: Javelin.BANDS[kind].diameter!,
        read: (fixture, id) => wide(fixture, id) - 0.006,
      },
    ],
    [
      `${kind}'s javelin grip`,
      {
        part: Javelin.part({ kind, balance: quantity("size") }),
        plain: Javelin.part({ kind }),
        band: Javelin.BANDS[kind].balance!,
        read: (fixture, id) => fixture.port(id, "grip").at[1],
      },
    ],
  ]),
]);

test("draws each size of a rule from its middle to both of its ends", () => {
  const use = (
    { part, band }: IDrawn,
    options: Partial<IAutoMoviePartUse> = {},
  ): IAutoMoviePartUse =>
    A.use(part, {
      draw: {
        family: "implement",
        units: { size: band.unit },
        unseeded: "midpoint",
        bands: { size: band },
      },
      ...options,
    });
  const fixture = openPartFixture(
    Object.fromEntries(
      Object.entries(DRAWN).flatMap(([name, drawn]) => [
        [name, use(drawn)],
        [`${name}/plain`, A.use(drawn.plain)],
        [`${name}/least`, use(drawn, { values: { size: drawn.band.minimum } })],
        [`${name}/most`, use(drawn, { values: { size: drawn.band.maximum } })],
      ]),
    ),
  );
  try {
    for (const [name, { band, read }] of Object.entries(DRAWN)) {
      near(read(fixture, name), (band.minimum + band.maximum) / 2, `${name} middle`);
      near(read(fixture, `${name}/plain`), read(fixture, name), `${name} without a draw`);
      near(read(fixture, `${name}/least`), band.minimum, `${name} least`);
      near(read(fixture, `${name}/most`), band.maximum, `${name} most`);
    }
    // A javelin gripped at either end of the rule's range balances within that range too.
    for (const kind of KINDS)
      for (const end of ["least", "most"]) {
        const { minimum, maximum } = Javelin.BANDS[kind].balance!;
        const [, balance] = fixture.weigh(`${kind}'s javelin grip/${end}`).centre;
        assert.ok(balance > minimum && balance < maximum, `${kind} ${end}: ${balance}`);
      }
  } finally {
    fixture.close();
  }
});

test("keeps the weight, the places and the size of an implement in high detail", () => {
  const parts: Readonly<Record<string, IAutoMoviePartAssembly>> = {
    pin: BowlingPin.part(),
    cue: Cue.part(),
    discus: Discus.part(),
    tee: GolfTee.part({ buried: 0.03 }),
    hammer: HammerThrow.part(),
    javelin: Javelin.part(),
    baton: RelayBaton.part(),
  };
  const fixture = openPartFixture(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, A.use(part)],
        [`${name}/high`, A.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    for (const [name, part] of Object.entries(parts)) {
      assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
      for (const port of Object.keys(part.ports ?? {}))
        assert.deepEqual(
          fixture.port(`${name}/high`, port),
          fixture.port(name, port),
          `${name} ${port}`,
        );
      const { plain, drawn } = assertDrawnExtent(fixture, name, `${name}/high`);
      for (const axis of ["x", "y", "z"] as const) {
        const reach: number = 0.03 * (plain.max[axis] - plain.min[axis]);
        near(drawn.min[axis], plain.min[axis], `${name} drawn from ${axis}`, reach);
        near(drawn.max[axis], plain.max[axis], `${name} drawn to ${axis}`, reach);
      }
    }
  } finally {
    fixture.close();
  }
});
