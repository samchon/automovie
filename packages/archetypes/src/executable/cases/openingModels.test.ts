import { vclose } from "@automovie/config";
import { AutoMovieCoreModelValidation } from "@automovie/core";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";

import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";

const IN: number = AutoMovieArchetypeUnits.INCH;
const MM: number = 1e-3;

function span(
  model: AutoMovieArchetype,
  along: "x" | "y" | "z",
  parts: string[] | null = null,
): readonly [number, number] {
  return spanArchetypeParts(model, parts, readArchetypeDirection(model, along));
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
  const compiler = new AutoMovieCompiler();
  afterAll((): void => compiler.close());

  test("slides on a slider or swings on a hinge, its clear opening off-centre by half the leaf", (): void => {
    const sliding = requireArchetypeFixture(compiler.model.product(
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 66, column: 7 },  kind: "sliding", latchBackset: "2-3/4in" }, 31),
      { type: "affordances" },
    ));
    assert.equal(sliding.find(({ id }) => id === "slide")?.kind, "slider");
    for (const [hinge, sign] of [["right", -1], ["left", 1]] as const) {
      const sites = requireArchetypeFixture(compiler.model.product(
        AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 72, column: 9 },
          kind: "hinged",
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
        AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 96, column: 9 },  mass }, 31),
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

  test("refuses a sliding door's hinge resistance", (): void => {
    const sliding = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingModels.test.ts", line: 135, column: 7 },  kind: "sliding", latchBackset: "2-3/4in" }, 31),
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
  for (const [kind, cabinet] of [
    ["turnstile", 0.965],
    ["speedGate", 1.035],
  ] as const)
    test(`draws a ${kind}'s published lane widths on its ${cabinet} m cabinets`, (): void => {
      const widths = new Set<string>();
      for (let seed: number = 0; seed < 100; ++seed) {
        const gate = requireArchetypeFixture(
          AutoMovieArchetypeGate.create({ kind }, seed),
        );
        const lane =
          kind === "turnstile"
            ? gate.affordance("passage").width!
            : span(gate, "x", ["cabinet-left"])[0] -
              span(gate, "x", ["cabinet-right"])[1];
        widths.add(lane.toFixed(3));
      }
      assert.deepEqual(
        [...widths].sort(),
        kind === "turnstile"
          ? ["0.457", "0.508", "0.559"]
          : ["0.615", "0.915"],
      );
      const gate = requireArchetypeFixture(
        AutoMovieArchetypeGate.create({ kind }, 11),
      );
      near(span(gate, "y")[1], cabinet, "cabinet top");
      near(gate.affordance("passage").height!, cabinet, "passage height");
      if (kind === "turnstile") {
        const [low, high] = span(gate, "y", ["arm"]);
        near((low + high) / 2, 0.838, "arm height");
        near(
          span(gate, "x", ["arm"])[1] - span(gate, "x", ["cabinet-right"])[1],
          0.416,
          "arm length",
        );
      } else {
        const [low, high] = span(gate, "y", ["wing-left", "wing-right"]);
        near(low, 0.2, "wing foot");
        near(high, 0.94, "wing top");
      }
    });

  test("sets each gate's top over the middle of its -X cabinet", (): void => {
    for (const seed of [0, 11])
      for (const kind of ["turnstile", "speedGate"] as const) {
        const gate = requireArchetypeFixture(
          AutoMovieArchetypeGate.create({ kind }, seed),
        );
        const [low, high] = span(gate, "x", ["cabinet-right"]);
        near(
          gate.affordance("top").frame.translation.x,
          (low + high) / 2,
          `${kind} seed ${seed}`,
        );
      }
  });
});

describe("a saloon door", (): void => {
  test("hangs 40 in leaves of 3/4 in at half the opening, 125 degrees each way", (): void => {
    const doors = requireArchetypeFixture(
      AutoMovieArchetypeSaloonDoor.create({}, 4),
    );
    for (const [along, size] of [
      ["x", doors.affordance("passage").width! / 2],
      ["y", 40 * IN],
      ["z", 0.75 * IN],
    ] as const) {
      const [low, high] = span(doors, along, ["leaf-left"]);
      near(high - low, size, along);
    }
    for (const id of ["leftLeaf", "rightLeaf"] as const) {
      assert.equal(doors.affordance(id).travel, 125, id);
      assert.equal(doors.affordance(id).reverse, 125, id);
    }
  });

  test("draws every maker's opening of 30, 32 and 36 in and the provisional 18 to 24 in floor gap", (): void => {
    type Doors = Extract<
      ReturnType<typeof AutoMovieArchetypeSaloonDoor.create>,
      { success: true }
    >["value"];
    const drawn: Doors[] = [];
    const doors = (seed: number): Doors =>
      (drawn[seed] ??= requireArchetypeFixture(
        AutoMovieArchetypeSaloonDoor.create({}, seed),
      ));
    const openings = new Set<string>();
    for (let seed: number = 0; seed < archetypeBandSweep.SEEDS; ++seed)
      openings.add((doors(seed).affordance("passage").width! / IN).toFixed(3));
    // Swinging Cafe Doors sells these three openings.
    assert.deepEqual([...openings].sort(), ["30.000", "32.000", "36.000"]);
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          {
            name: "saloon door floor gap",
            measure: (made: Doors): number => span(made, "y")[0],
            minimum: 18 * IN,
            maximum: 24 * IN,
            source: "unbranded installation sheet",
          },
        ],
        doors,
      ),
      [],
    );
  });

  test("swings each leaf a quarter turn out by its width from the mid-thickness axis, and back as far less its thickness", (): void => {
    const doors = requireArchetypeFixture(
      AutoMovieArchetypeSaloonDoor.create({}, 4),
    );
    const opening: number = doors.affordance("passage").width!;
    const thick: number = 0.75 * IN;
    const open = requireArchetypeFixture(
      doors.articulate({ leftLeaf: 90, rightLeaf: 90 }),
    );
    const back = requireArchetypeFixture(
      doors.articulate({ leftLeaf: -90, rightLeaf: -90 }),
    );
    for (const part of ["leaf-left", "leaf-right"]) {
      near(span(open, "z", [part])[1], opening / 2 + thick / 2, `${part} out`);
      near(-span(back, "z", [part])[0], opening / 2 - thick / 2, `${part} back`);
    }
    assert.ok(open.affordance("leftPush").frame.translation.z > opening / 8);
  });
});

describe("a roof hatch", (): void => {
  test("hinges its cover at the 12 in curb's outer top edge", (): void => {
    const hatch = requireArchetypeFixture(
      AutoMovieArchetypeHatch.create({}, 3),
    );
    const hinge = hatch.affordance("hinge");
    near(hinge.frame.translation.y, 12 * IN, "hinge height");
    near(
      hinge.frame.translation.z,
      span(hatch, "z", ["curb-hinge"])[0],
      "outer face",
    );
    assert.deepEqual(hinge.parts, ["cover"]);
    assert.equal(hatch.affordance("push").rides, "hinge");
    near(hatch.affordance("opening").width!, 30 * IN, "opening length");
    near(hatch.affordance("opening").height!, 36 * IN, "opening width");
  });

  test("stands its four curbs 12 in from the floor and rests the cover on their tops, over their outer faces", (): void => {
    // Bilco type S: a 30 x 36 in opening on a 12 in curb.
    const hatch = requireArchetypeFixture(
      AutoMovieArchetypeHatch.create({}, 3),
    );
    for (const id of ["curb-left", "curb-right", "curb-ladder", "curb-hinge"]) {
      const [foot, top] = span(hatch, "y", [id]);
      exact(foot, 0, `${id} foot`);
      exact(top, 12 * IN, `${id} top`);
    }
    exact(span(hatch, "y", ["cover"])[0], 12 * IN, "cover bottom");
    exact(span(hatch, "x", ["cover"])[0], span(hatch, "x", ["curb-right"])[0], "cover right");
    exact(span(hatch, "x", ["cover"])[1], span(hatch, "x", ["curb-left"])[1], "cover left");
    exact(span(hatch, "z", ["cover"])[0], span(hatch, "z", ["curb-hinge"])[0], "cover hinge side");
    exact(span(hatch, "z", ["cover"])[1], span(hatch, "z", ["curb-ladder"])[1], "cover ladder side");
  });

  test("pushes the cover over the whole clear opening and passes through it at the ladder curb", (): void => {
    const hatch = requireArchetypeFixture(
      AutoMovieArchetypeHatch.create({}, 3),
    );
    const push = hatch.affordance("push");
    exact(push.width!, 30 * IN, "push length");
    exact(push.depth!, 36 * IN, "push width");
    exact(
      hatch.affordance("opening").frame.translation.z,
      span(hatch, "z", ["curb-ladder"])[0],
      "opening at the ladder curb",
    );
  });
});

describe("a window", (): void => {
  test("refuses a pane calibration that is not positive", (): void => {
    for (const fractureEnergy of [0, -1])
      assert.ok(
        !AutoMovieArchetypeWindow.create({ kind: "casement", fractureEnergy })
          .success,
        `${fractureEnergy}`,
      );
  });

  const SIZES = [
    [0.6, 0.9],
    [1.2, 1.2],
  ] as const;
  const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  test("frames the pane in a sash of the window's width and height at both size ends of every kind", (): void => {
    const SASH: string[] = ["sash-left", "sash-right", "sash-bottom", "sash-top"];
    const within = (got: number, wanted: number, label: string): void =>
      assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted}`);
    for (const kind of AutoMovieArchetypeWindow.KINDS)
      for (const [width, height] of SIZES) {
        const window = requireArchetypeFixture(
          AutoMovieArchetypeWindow.create({ kind, width, height, fractureEnergy: 50 }),
        );
        const label: string = `${kind} ${width}`;
        const sill: number = window.dimensions.sillHeight!;
        // The sash fills the opening of the stated size above the sill.
        const [left, right] = span(window, "x", SASH);
        within(left, -width / 2, `${label} sash -X`);
        within(right, width / 2, `${label} sash +X`);
        const [foot, head] = span(window, "y", SASH);
        within(foot, sill, `${label} sash foot`);
        within(head, sill + height, `${label} sash head`);
        // The stiles run its whole height and the rails span between them.
        for (const stile of ["sash-left", "sash-right"]) {
          const [low, high] = span(window, "y", [stile]);
          within(low, sill, `${label} ${stile} foot`);
          within(high, sill + height, `${label} ${stile} head`);
        }
        for (const rail of ["sash-bottom", "sash-top"]) {
          within(span(window, "x", [rail])[0], span(window, "x", ["sash-left"])[1], `${label} ${rail} -X`);
          within(span(window, "x", [rail])[1], span(window, "x", ["sash-right"])[0], `${label} ${rail} +X`);
        }
        // The pane fills the clear space between the four, inside their depth.
        const pane = (along: "x" | "y" | "z"): readonly [number, number] => span(window, along, ["pane"]);
        within(pane("x")[0], span(window, "x", ["sash-left"])[1], `${label} pane -X`);
        within(pane("x")[1], span(window, "x", ["sash-right"])[0], `${label} pane +X`);
        within(pane("y")[0], span(window, "y", ["sash-bottom"])[1], `${label} pane foot`);
        within(pane("y")[1], span(window, "y", ["sash-top"])[0], `${label} pane head`);
        const [back, front] = span(window, "z", SASH);
        assert.ok(pane("z")[0] >= back && pane("z")[1] <= front, `${label} pane depth`);
      }
  });

  test("breaks only the pane at its authored 50 J, keeping every part and kilogram once", (): void => {
    const ids = (parts: readonly IAutoMovieModelPart[]): string[] =>
      parts.map(({ id }) => id).sort();
    for (const kind of AutoMovieArchetypeWindow.KINDS)
      for (const [width, height] of SIZES) {
        const window = requireArchetypeFixture(
          AutoMovieArchetypeWindow.create({ kind, width, height, fractureEnergy: 50 }),
        );
        assert.equal(window.body.contact?.fracture, 50);
        const broken = requireArchetypeFixture(
          window.broken({ energy: 50, momentum: STILL }),
        );
        assert.ok(broken !== null && broken.remainder !== null && broken.fragments.length === 1);
        const [shards] = broken.fragments;
        assert.equal(shards!.id, "shards");
        assert.deepEqual(ids(shards!.archetype.parts), ["pane"]);
        assert.deepEqual([...ids(broken.remainder.parts), "pane"].sort(), ids(window.parts));
        assert.ok(
          Math.abs(broken.remainder.body.mass + shards!.archetype.body.mass - window.body.mass) <= 1e-9,
          `${kind} ${width} mass`,
        );
        assert.ok(!broken.remainder.affordance("sash").parts?.includes("pane"));
      }
  });

  test("opens the sash with its pane and handle: a casement a quarter turn, a slider along -X, a hung sash up", (): void => {
    for (const kind of AutoMovieArchetypeWindow.KINDS)
      for (const [width, height] of SIZES) {
        const window = requireArchetypeFixture(
          AutoMovieArchetypeWindow.create({ kind, width, height, fractureEnergy: 50 }),
        );
        const broken = requireArchetypeFixture(
          window.broken({ energy: 50, momentum: STILL }),
        );
        assert.ok(broken !== null && broken.remainder !== null);
        const travel: number = kind === "casement" ? 90 : window.dimensions.travel!;
        const middle: number = window.dimensions.sillHeight! + height / 2;
        const opened = requireArchetypeFixture(window.articulate({ sash: travel }));
        const frame = requireArchetypeFixture(broken.remainder.articulate({ sash: travel }));
        // A quarter-turn casement swings its centre to (width / 2, y, -width / 2).
        point(
          placed(opened.parts, "pane"),
          kind === "casement"
            ? { x: width / 2, y: middle, z: -width / 2 }
            : { x: kind === "sliding" ? -travel : 0, y: middle + (kind === "hung" ? travel : 0), z: 0 },
          `${kind} ${width} pane`,
        );
        point(
          frame.affordance("handle").frame.translation,
          opened.affordance("handle").frame.translation,
          `${kind} ${width} handle`,
        );
        for (const piece of [window, opened, broken.remainder, frame, broken.fragments[0]!.archetype])
          assert.ok(
            AutoMovieCoreModelValidation.validateModel({ model: piece }).success,
            `${kind} ${width} ${piece.id}`,
          );
      }
  });

  test("keeps every kind's uncalibrated pane whole and refuses its nonpositive calibration", (): void => {
    for (const kind of AutoMovieArchetypeWindow.KINDS) {
      const unknown = requireArchetypeFixture(
        AutoMovieArchetypeWindow.create({ kind }),
      );
      assert.equal(unknown.body.contact?.fracture, undefined);
      assert.equal(
        requireArchetypeFixture(unknown.broken({ energy: 1e6, momentum: STILL })),
        null,
      );
      // The finding names the author's own input.
      for (const fractureEnergy of [0, -1])
        assertArchetypeRefused(
          AutoMovieArchetypeWindow.create({ kind, fractureEnergy }),
          {
            axis: "fractureEnergy",
            feasible: { kind: "range", minimum: 0, maximum: null, unit: "J", open: "minimum" },
          },
          `${kind} ${fractureEnergy}`,
        );
    }
  });

  test("states the 25 ft-lb bag test in joules", (): void => {
    near(
      AutoMovieArchetypeWindow.BREAKING,
      25 * 0.3048 * 0.45359237 * 9.80665,
      "joules",
    );
  });

  for (const kind of AutoMovieArchetypeWindow.KINDS)
    test(`moves what is left of a broken ${kind} window as it moved whole`, (): void => {
      const window = requireArchetypeFixture(
        AutoMovieArchetypeWindow.create({ kind, fractureEnergy: 50 }),
      );
      const { remainder } = requireArchetypeFixture(
        window.broken({ energy: 50, momentum: { x: 0, y: 0, z: 0 } }),
      )!;
      assert.deepEqual(
        remainder!.affordances.map(({ id }) => id),
        ["sash", "handle", "sill", "aperture"],
      );
      const travel: number =
        kind === "casement" ? 90 : window.dimensions.travel!;
      const opened = requireArchetypeFixture(
        window.articulate({ sash: travel }),
      );
      const frame = requireArchetypeFixture(
        remainder!.articulate({ sash: travel }),
      );
      for (const part of frame.parts)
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
