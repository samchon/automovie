import { AutoMovieCompiler } from "@automovie/compiler";
import { vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { inspectArchetypeModel } from "./internal/inspectArchetypeModel";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const IN: number = AutoMovieArchetypeUnits.INCH;
const MM: number = 1e-3;
const LOCATION = {
  file: "src/executable/cases/openingModels.test.ts",
  line: 27,
  column: 1,
} as const;

const compiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

function build(
  declaration: IAutoMovieModelDeclaration,
  tables: readonly IAutoMovieModelReader.IRequest["type"][] = ["extent"],
  sites: readonly string[] = [],
) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables, sites }),
  );
  return { publication, model: publication.model, reader };
}

function site(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): IAutoMovieAffordance {
  const found = affordances.find((candidate) => candidate.id === id);
  assert.ok(found, id);
  return found;
}

function span(
  reader: IAutoMovieModelReader,
  along: "x" | "y" | "z",
  parts: readonly string[] | null = null,
  state: IAutoMovieModelReader.IState = {},
): readonly [number, number] {
  const { low, high } = archetypeExtent(reader, along, parts ?? undefined, state);
  return [low, high];
}

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= MM, `${label}: ${got}, ${wanted}`);
}

function exact(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted}`);
}

function placed(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IAutoMovieVector3 {
  const part = parts.find((candidate) => candidate.id === id);
  assert.ok(part?.transform, id);
  return part.transform.translation;
}

function point(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    vclose(actual, expected, 1e-10),
    `${label}: ${JSON.stringify(actual)}, ${JSON.stringify(expected)}`,
  );
}

describe("a door", (): void => {
  test("slides on a slider or swings on a hinge, its clear opening off-centre by half the leaf", (): void => {
    const sliding = requireArchetypeFixture(compiler.model.product(
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 96, column: 7 },  hinge: "right", kind: "sliding", latchBackset: "2-3/4in" }, 31),
      { type: "affordances" },
    ));
    assert.equal(sliding.find(({ id }) => id === "slide")?.kind, "slider");
    for (const [hinge, sign] of [["right", -1], ["left", 1]] as const) {
      const sites = requireArchetypeFixture(compiler.model.product(
        AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 102, column: 9 },
          hardware: "lever", kind: "hinged",
          hinge,
          nominalWidth: "3ft0in",
          nominalHeight: "6ft8in",
          nominalThickness: "1-3/4in",
        }, 31),
        { type: "affordances" },
      ));
      assert.equal(sites.find(({ id }) => id === "hinge")?.kind, "hinge");
      const aperture = sites.find(({ id }) => id === "aperture");
      assert.ok(aperture);
      near(aperture.height!, 80 * IN, `${hinge} height`);
      near(aperture.frame.translation.x, (sign * 1.75 * IN) / 2, hinge);
      assert.equal(aperture.kind, "aperture");
      exact(aperture.width!, (36 - 1.75) * IN, `${hinge} width`);
      exact(aperture.frame.translation.y, 0, `${hinge} on the floor`);
      exact(aperture.frame.translation.z, 0, `${hinge} in the wall`);
    }
  });

  test("resists opening with its carried inertia, which grows with mass while friction does not", (): void => {
    const [light, heavy] = [25, 45].map((mass: number) => {
      const publication = requireArchetypeFixture(compiler.model.compile(
        AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 126, column: 9 },  kind: "hinged", hinge: "right", hardware: "lever", mass }, 31),
      ));
      const hinge = requireArchetypeFixture(compiler.model.product(publication, { type: "joints" }))
        .find(({ id }) => id === "hinge");
      assert.ok(hinge);
      return {
        publication,
        resistance: requireArchetypeFixture(compiler.model.product(publication, {
          type: "jointResistance",
          joint: "hinge",
          channel: hinge.axes[0]!.channel,
          force: publication.model.dimensions.force!,
          site: "pull",
        })),
      };
    });
    const { publication, resistance } = heavy!;
    const door = publication.model;
    const { width, thickness, force } = door.dimensions;
    const pin = door.affordances.find(({ id }) => id === "hinge")!.frame.translation;
    const pull = door.affordances.find(({ id }) => id === "pull")!.frame.translation;
    const leaf = (door.masses["leaf"]! * (width! ** 2 + thickness! ** 2)) / 3;
    const whole = requireArchetypeFixture(compiler.model.product(publication, {
      type: "moment",
      point: pin,
      direction: { x: 0, y: 1, z: 0 },
    }));
    assert.ok(resistance.inertia > leaf && resistance.inertia < whole);
    near(resistance.inertia / light!.resistance.inertia, 45 / 25, "mass ratio");
    near(
      resistance.frictionTorque,
      force! * Math.hypot(pull.x - pin.x, pull.z - pin.z),
      "friction",
    );
    assert.equal(resistance.frictionTorque, light!.resistance.frictionTorque);
  });

  test("reports a sliding door's hinge resistance", (): void => {
    const sliding = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 165, column: 7 },  hinge: "right", kind: "sliding", latchBackset: "2-3/4in" }, 31),
    ));
    const slide = requireArchetypeFixture(compiler.model.product(sliding, { type: "joints" }))
      .find(({ id }) => id === "slide");
    assert.ok(slide);
    assert.ok(!compiler.model.product(sliding, {
      type: "jointResistance",
      joint: slide.id,
      channel: slide.axes[0]!.channel,
      site: "pull",
      force: sliding.model.dimensions.force!,
    }).success);
  });
});

describe("a gate", (): void => {
  const gateInput = (kind: AutoMovieArchetypeGate.Kind) =>
    kind === "turnstile" ? BUILDING_INPUTS.turnstile : BUILDING_INPUTS.speedGate;

  for (const [kind, cabinet] of [
    ["turnstile", 0.965],
    ["speedGate", 1.035],
  ] as const)
    test(`draws a ${kind}'s published lane widths on its ${cabinet} m cabinets`, (): void => {
      const widths = new Set<string>();
      for (let seed: number = 0; seed < 100; ++seed) {
        const gate = build(
          AutoMovieArchetypeGate.create({ location: LOCATION, ...gateInput(kind) }, seed),
        );
        const lane =
          kind === "turnstile"
            ? site(gate.model.affordances, "passage").width!
            : span(gate.reader, "x", ["cabinet-left"])[0] -
              span(gate.reader, "x", ["cabinet-right"])[1];
        widths.add(lane.toFixed(3));
      }
      assert.deepEqual(
        [...widths].sort(),
        kind === "turnstile"
          ? ["0.457", "0.508", "0.559"]
          : ["0.615", "0.915"],
      );
      const gate = build(
        AutoMovieArchetypeGate.create({ location: LOCATION, ...gateInput(kind) }, 11),
      );
      near(span(gate.reader, "y")[1], cabinet, "cabinet top");
      near(site(gate.model.affordances, "passage").height!, cabinet, "passage height");
      if (kind === "turnstile") {
        const [low, high] = span(gate.reader, "y", ["arm"]);
        near((low + high) / 2, 0.838, "arm height");
        near(high - low, 0.032, "arm diameter");
        near(
          span(gate.reader, "x", ["arm"])[1] - span(gate.reader, "x", ["cabinet-right"])[1],
          0.416,
          "arm length",
        );
      } else {
        const [low, high] = span(gate.reader, "y", ["wing-left", "wing-right"]);
        near(low, 0.2, "wing foot");
        near(high, 0.94, "wing top");
      }
    });

  test("sets each gate's top over the middle of its -X cabinet", (): void => {
    for (const seed of [0, 11])
      for (const kind of ["turnstile", "speedGate"] as const) {
        const gate = build(
          AutoMovieArchetypeGate.create({ location: LOCATION, ...gateInput(kind) }, seed),
        );
        const [low, high] = span(gate.reader, "x", ["cabinet-right"]);
        near(
          site(gate.model.affordances, "top").frame.translation.x,
          (low + high) / 2,
          `${kind} seed ${seed}`,
        );
      }
  });

  test("requires wing thickness on a speed gate and reports it on a turnstile", (): void => {
    const missingWing = compiler.model.compile(
      AutoMovieArchetypeGate.create({ location: LOCATION, kind: "speedGate", mass: 150 }, 11),
    );
    const missingWingFaults = requireDrawnFaults(missingWing);
    assert.ok(missingWingFaults.some((error) => error.segments.at(-1) === "wing"));

    const turnstileWing = compiler.model.compile(
      AutoMovieArchetypeGate.create(
        { location: LOCATION, ...BUILDING_INPUTS.turnstile, wing: 0.02 },
        11,
      ),
    );
    const turnstileWingFaults = requireDrawnFaults(turnstileWing);
    assert.ok(turnstileWingFaults.some((error) => error.segments.at(-1) === "wing"));
  });
});

describe("a saloon door", (): void => {
  // A leaf leaves 5 mm at its jamb and half of 3 mm at the middle.
  const FREE: number = 0.0065;

  test("hangs 40 in leaves of 3/4 in at half the opening less its play, 125 degrees each way", (): void => {
    const doors = build(
      AutoMovieArchetypeSaloonDoor.create(
        { location: LOCATION, ...BUILDING_INPUTS.saloonDoor },
        4,
      ),
    );
    for (const [along, size] of [
      ["x", site(doors.model.affordances, "passage").width! / 2 - FREE],
      ["y", 40 * IN],
      ["z", 0.75 * IN],
    ] as const) {
      const [low, high] = span(doors.reader, along, ["leaf-left"]);
      near(high - low, size, along);
    }
    for (const id of ["leftLeaf", "rightLeaf"] as const) {
      assert.equal(site(doors.model.affordances, id).travel, 125, id);
      assert.equal(site(doors.model.affordances, id).reverse, 125, id);
    }
  });

  test("draws every maker's opening of 30, 32 and 36 in and honours authored floor gaps", (): void => {
    const openings = new Set<string>();
    for (let seed: number = 0; seed < archetypeBandSweep.SEEDS; ++seed) {
      const doors = build(
        AutoMovieArchetypeSaloonDoor.create(
          { location: LOCATION, ...BUILDING_INPUTS.saloonDoor },
          seed,
        ),
      );
      openings.add((site(doors.model.affordances, "passage").width! / IN).toFixed(3));
    }
    // Swinging Cafe Doors sells these three openings.
    assert.deepEqual([...openings].sort(), ["30.000", "32.000", "36.000"]);
    for (const gap of [18 * IN, 24 * IN]) {
      const doors = build(
        AutoMovieArchetypeSaloonDoor.create(
          { location: LOCATION, ...BUILDING_INPUTS.saloonDoor, gap },
          4,
        ),
      );
      exact(span(doors.reader, "y")[0], gap, `gap ${gap}`);
    }
    const negative = compiler.model.compile(
      AutoMovieArchetypeSaloonDoor.create(
        { location: LOCATION, ...BUILDING_INPUTS.saloonDoor, gap: -0.01 },
        4,
      ),
    );
    const negativeFaults = requireDrawnFaults(negative);
    assert.ok(negativeFaults.some((error) => error.segments.at(-1) === "gap"));
  });

  test("swings each leaf a quarter turn out and back as far, by its width from the mid-thickness axis", (): void => {
    const doors = build(
      AutoMovieArchetypeSaloonDoor.create(
        { location: LOCATION, ...BUILDING_INPUTS.saloonDoor },
        4,
      ),
      ["extent", "pose"],
    );
    const opening: number = site(doors.model.affordances, "passage").width!;
    const thick: number = 0.75 * IN;
    const openState: IAutoMovieModelReader.IState = { leftLeaf: [90], rightLeaf: [90] };
    const backState: IAutoMovieModelReader.IState = { leftLeaf: [-90], rightLeaf: [-90] };
    for (const part of ["leaf-left", "leaf-right"]) {
      const reach: number = opening / 2 - FREE - thick / 2;
      near(span(doors.reader, "z", [part], openState)[1], reach, `${part} out`);
      near(-span(doors.reader, "z", [part], backState)[0], reach, `${part} back`);
    }
    const opened = requireArchetypeFixture(
      doors.reader.read({ type: "pose", state: openState }),
    );
    assert.ok(site(opened.affordances, "leftPush").frame.translation.z > opening / 8);
  });
});

describe("a roof hatch", (): void => {
  test("hinges its cover at the 12 in curb's outer top edge", (): void => {
    const hatch = build(
      AutoMovieArchetypeHatch.create({ location: LOCATION }, 3),
    );
    const hinge = site(hatch.model.affordances, "hinge");
    near(hinge.frame.translation.y, 12 * IN, "hinge height");
    near(
      hinge.frame.translation.z,
      span(hatch.reader, "z", ["curb-hinge"])[0],
      "outer face",
    );
    assert.deepEqual(hinge.parts, ["cover"]);
    assert.equal(site(hatch.model.affordances, "push").rides, "hinge");
    near(site(hatch.model.affordances, "opening").width!, 30 * IN, "opening length");
    near(site(hatch.model.affordances, "opening").height!, 36 * IN, "opening width");
  });

  test("stands its four curbs 12 in from the floor and rests the cover on their tops, over their outer faces", (): void => {
    // Bilco type S: a 30 x 36 in opening on a 12 in curb.
    const hatch = build(
      AutoMovieArchetypeHatch.create({ location: LOCATION, ...BUILDING_INPUTS.hatch }),
    );
    exact(hatch.model.properties!.mass, BUILDING_INPUTS.hatch.mass, "mass");
    for (const id of ["curb-left", "curb-right", "curb-ladder", "curb-hinge"]) {
      const [foot, top] = span(hatch.reader, "y", [id]);
      exact(foot, 0, `${id} foot`);
      exact(top, 12 * IN, `${id} top`);
    }
    exact(span(hatch.reader, "y", ["cover"])[0], 12 * IN, "cover bottom");
    exact(span(hatch.reader, "x", ["cover"])[0], span(hatch.reader, "x", ["curb-right"])[0], "cover right");
    exact(span(hatch.reader, "x", ["cover"])[1], span(hatch.reader, "x", ["curb-left"])[1], "cover left");
    exact(span(hatch.reader, "z", ["cover"])[0], span(hatch.reader, "z", ["curb-hinge"])[0], "cover hinge side");
    exact(span(hatch.reader, "z", ["cover"])[1], span(hatch.reader, "z", ["curb-ladder"])[1], "cover ladder side");
  });

  test("pushes the cover over the whole clear opening and passes through it at the ladder curb", (): void => {
    const hatch = build(
      AutoMovieArchetypeHatch.create({ location: LOCATION }, 3),
    );
    const push = site(hatch.model.affordances, "push");
    exact(push.width!, 30 * IN, "push length");
    exact(push.depth!, 36 * IN, "push width");
    exact(
      site(hatch.model.affordances, "opening").frame.translation.z,
      span(hatch.reader, "z", ["curb-ladder"])[0],
      "opening at the ladder curb",
    );
  });
});

describe("a window", (): void => {
  const windowInput = (kind: AutoMovieArchetypeWindow.Kind) => BUILDING_INPUTS[kind];

  test("reports a pane calibration that is not positive", (): void => {
    for (const fractureEnergy of [0, -1]) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeWindow.create(
          { location: LOCATION, ...BUILDING_INPUTS.casement, fractureEnergy },
          1,
        ),
      );
      const faults = requireDrawnFaults(faulty, `${fractureEnergy}`);
      assert.ok(
        faults.some((error) => error.segments.at(-1) === "fractureEnergy"),
        `${fractureEnergy}`,
      );
    }
  });

  const SIZES = [
    [0.6, 0.9],
    [1.2, 1.2],
  ] as const;
  const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  const RAIL: number = AutoMovieArchetypeWindow.BUILD.rail;
  const DEPTH: number = AutoMovieArchetypeWindow.BUILD.depth;

  test("frames each pane in a sash, one that fills the opening or two that share it and a rail", (): void => {
    const SASH: string[] = ["sash-left", "sash-right", "sash-bottom", "sash-top"];
    const within = (got: number, wanted: number, label: string): void =>
      assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted}`);
    for (const kind of AutoMovieArchetypeWindow.KINDS)
      for (const [width, height] of SIZES) {
        const window = build(
          AutoMovieArchetypeWindow.create(
            { location: LOCATION, ...windowInput(kind), width, height, fractureEnergy: 50 },
            1,
          ),
        );
        const label: string = `${kind} ${width}`;
        const sill: number = window.model.dimensions.sillHeight!;
        // A casement fills the opening of the stated size above the sill; a
        // hung sash its lower half and a sliding one its +X half, with a rail.
        const start: number = kind === "sliding" ? -RAIL / 2 : -width / 2;
        const top: number = sill + (kind === "hung" ? (height + RAIL) / 2 : height);
        const [left, right] = span(window.reader, "x", SASH);
        within(left, start, `${label} sash -X`);
        within(right, width / 2, `${label} sash +X`);
        const [foot, head] = span(window.reader, "y", SASH);
        within(foot, sill, `${label} sash foot`);
        within(head, top, `${label} sash head`);
        if (kind !== "casement") {
          const FIXED: string[] = SASH.map((part) => `fixed-${part}`);
          within(span(window.reader, "x", FIXED)[0], -width / 2, `${label} fixed -X`);
          within(span(window.reader, "x", FIXED)[1], kind === "sliding" ? RAIL / 2 : width / 2, `${label} fixed +X`);
          within(span(window.reader, "y", FIXED)[0], kind === "hung" ? sill + (height - RAIL) / 2 : sill, `${label} fixed foot`);
          within(span(window.reader, "y", FIXED)[1], sill + height, `${label} fixed head`);
          within(span(window.reader, "z", FIXED)[1], span(window.reader, "z", SASH)[0], `${label} tracks`);
        }
        // The stiles run its whole height and the rails span between them.
        for (const stile of ["sash-left", "sash-right"]) {
          const [low, high] = span(window.reader, "y", [stile]);
          within(low, sill, `${label} ${stile} foot`);
          within(high, top, `${label} ${stile} head`);
        }
        for (const rail of ["sash-bottom", "sash-top"]) {
          within(span(window.reader, "x", [rail])[0], span(window.reader, "x", ["sash-left"])[1], `${label} ${rail} -X`);
          within(span(window.reader, "x", [rail])[1], span(window.reader, "x", ["sash-right"])[0], `${label} ${rail} +X`);
        }
        // The pane fills the clear space between the four, inside their depth.
        const pane = (along: "x" | "y" | "z"): readonly [number, number] =>
          span(window.reader, along, ["pane"]);
        within(pane("x")[0], span(window.reader, "x", ["sash-left"])[1], `${label} pane -X`);
        within(pane("x")[1], span(window.reader, "x", ["sash-right"])[0], `${label} pane +X`);
        within(pane("y")[0], span(window.reader, "y", ["sash-bottom"])[1], `${label} pane foot`);
        within(pane("y")[1], span(window.reader, "y", ["sash-top"])[0], `${label} pane head`);
        const [back, front] = span(window.reader, "z", SASH);
        assert.ok(pane("z")[0] >= back && pane("z")[1] <= front, `${label} pane depth`);
      }
  });

  test("breaks only the pane at its authored 50 J, keeping every part and kilogram once", (): void => {
    const ids = (parts: readonly IAutoMovieModelPart[]): string[] =>
      parts.map(({ id }) => id).sort();
    for (const kind of AutoMovieArchetypeWindow.KINDS)
      for (const [width, height] of SIZES) {
        const window = build(
          AutoMovieArchetypeWindow.create(
            { location: LOCATION, ...windowInput(kind), width, height, fractureEnergy: 50 },
            1,
          ),
          ["broken"],
        );
        assert.equal(window.model.contact?.fracture, 50);
        const { split: broken } = requireArchetypeFixture(
          window.reader.read({
            type: "broken",
            state: {},
            hit: { energy: 50, momentum: STILL },
          }),
        );
        assert.ok(broken !== null && broken.remainder !== null && broken.fragments.length === 1);
        const [shards] = broken.fragments;
        assert.equal(shards!.id, "shards");
        assert.deepEqual(ids(shards!.model.parts), ["pane"]);
        assert.deepEqual([...ids(broken.remainder.parts), "pane"].sort(), ids(window.model.parts));
        assert.ok(
          Math.abs(
            broken.remainder.properties!.mass +
              shards!.model.properties!.mass -
              window.model.properties!.mass,
          ) <= 1e-9,
          `${kind} ${width} mass`,
        );
        assert.ok(!site(broken.remainder.affordances, "sash").parts?.includes("pane"));
      }
  });

  test("opens the sash with its pane and handle: a casement a quarter turn, a slider along -X, a hung sash up", (): void => {
    for (const kind of AutoMovieArchetypeWindow.KINDS)
      for (const [width, height] of SIZES) {
        const window = build(
          AutoMovieArchetypeWindow.create(
            { location: LOCATION, ...windowInput(kind), width, height, fractureEnergy: 50 },
            1,
          ),
          ["pose", "broken"],
        );
        const travel: number = kind === "casement" ? 90 : window.model.dimensions.travel!;
        const middle: number =
          window.model.dimensions.sillHeight! +
          (kind === "hung" ? (height + RAIL) / 4 : height / 2);
        const opened = requireArchetypeFixture(
          window.reader.read({ type: "pose", state: { sash: [travel] } }),
        );
        const brokenOpened = requireArchetypeFixture(
          window.reader.read({
            type: "broken",
            state: { sash: [travel] },
            hit: { energy: 50, momentum: STILL },
            scenes: true,
          }),
        );
        assert.ok(brokenOpened.split?.remainder && brokenOpened.scenes?.remainder);
        // A quarter-turn casement swings its centre to (width / 2, y, -width / 2).
        point(
          placed(opened.parts, "pane"),
          kind === "casement"
            ? { x: width / 2, y: middle, z: -width / 2 }
            : {
                x: kind === "sliding" ? (width - RAIL) / 4 - travel : 0,
                y: middle + (kind === "hung" ? travel : 0),
                z: DEPTH / 2,
              },
          `${kind} ${width} pane`,
        );
        point(
          site(brokenOpened.split.remainder.affordances, "handle").frame.translation,
          site(opened.affordances, "handle").frame.translation,
          `${kind} ${width} handle`,
        );
        assert.deepEqual(
          inspectArchetypeModel(compiler, window.publication),
          [],
          `${kind} ${width} intact`,
        );
        for (const piece of [
          brokenOpened.scenes.remainder,
          brokenOpened.scenes.fragments[0]!.scene,
        ]) {
          const { id, ...model } = piece;
          assert.ok(
            compiler.model.compile({
              type: "supplied-model",
              id,
              location: LOCATION,
              source: { type: "asset", model },
            }).success,
            `${kind} ${width} ${id}`,
          );
        }
      }
  });

  test("keeps every kind's uncalibrated pane whole and reports its nonpositive calibration", (): void => {
    for (const kind of AutoMovieArchetypeWindow.KINDS) {
      const unknown = build(
        AutoMovieArchetypeWindow.create({ location: LOCATION, ...windowInput(kind) }, 1),
        ["broken"],
      );
      assert.equal(unknown.model.contact?.fracture, undefined);
      assert.equal(
        requireArchetypeFixture(
          unknown.reader.read({
            type: "broken",
            state: {},
            hit: { energy: 1e6, momentum: STILL },
          }),
        ).split,
        null,
      );
      // The finding names the author's own input.
      for (const fractureEnergy of [0, -1]) {
        const faulty = compiler.model.compile(
          AutoMovieArchetypeWindow.create(
            { location: LOCATION, ...windowInput(kind), fractureEnergy },
            1,
          ),
        );
        const faults = requireDrawnFaults(faulty, `${kind} ${fractureEnergy}`);
        const finding = faults.find(
          (error) => error.segments.at(-1) === "fractureEnergy",
        );
        assert.ok(finding, `${kind} ${fractureEnergy}`);
        assert.deepEqual(finding.feasible, {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "J",
          open: "minimum",
        });
      }
    }
  });

  test("states the 25 ft-lb bag test reference energy", (): void => {
    assert.equal(AutoMovieArchetypeWindow.BAG_TEST_FOOT_POUNDS, 25);
  });

  for (const kind of AutoMovieArchetypeWindow.KINDS)
    test(`moves what is left of a broken ${kind} window as it moved whole`, (): void => {
      const window = build(
        AutoMovieArchetypeWindow.create(
          { location: LOCATION, ...windowInput(kind), fractureEnergy: 50 },
          1,
        ),
        ["pose", "broken"],
      );
      const travel: number =
        kind === "casement" ? 90 : window.model.dimensions.travel!;
      const opened = requireArchetypeFixture(
        window.reader.read({ type: "pose", state: { sash: [travel] } }),
      );
      const { split } = requireArchetypeFixture(
        window.reader.read({
          type: "broken",
          state: { sash: [travel] },
          hit: { energy: 50, momentum: STILL },
        }),
      );
      assert.ok(split?.remainder);
      assert.deepEqual(
        split.remainder.affordances.map(({ id }) => id),
        ["sash", "handle", "sill", "aperture"],
      );
      for (const part of split.remainder.parts)
        assert.ok(
          vclose(
            part.transform!.translation,
            opened.parts.find(({ id }) => id === part.id)!.transform!
              .translation,
            1e-10,
          ),
          part.id,
        );
    });
});
