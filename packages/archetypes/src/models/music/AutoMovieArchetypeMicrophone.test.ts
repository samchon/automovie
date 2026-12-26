import assert from "node:assert/strict";
import { afterAll, test } from "vitest";
import type { IAutoMovieModelPublication, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { MICROPHONE_INPUTS } from "../../executable/cases/internal/MICROPHONE_INPUTS";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { archetypeRange } from "../../internal/test/archetypes/archetypeRange";
import { AutoMovieArchetypeMicrophone } from "./AutoMovieArchetypeMicrophone";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

afterAll(() => compiler.close());

interface Microphone {
  model: IAutoMovieModelPublication.IRest;
  reader: IAutoMovieModelReader;
}

function dimensionsOf(kind: AutoMovieArchetypeMicrophone.Kind, seed: number) {
  return requireArchetypeFixture(compiler.model.product(
    AutoMovieArchetypeMicrophone.create({ ...MICROPHONE_INPUTS[kind] }, seed),
    { type: "dimensions" },
  ));
}

function sample(kind: AutoMovieArchetypeMicrophone.Kind, seed: number): Microphone {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeMicrophone.create({ ...MICROPHONE_INPUTS[kind] }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["pose", "extent", "solids", "distance"],
    sites: [],
  }));
  return { model: publication.model, reader };
}

function travelOf(stand: Microphone): number {
  const travel = stand.model.affordances.find(({ id }) => id === "height")?.travel;
  assert.ok(travel !== undefined);
  return travel;
}

function clipAt(stand: Microphone, state: IAutoMovieModelReader.IState): IAutoMovieVector3 {
  if (Object.keys(state).length === 0)
    return stand.model.affordances.find(({ id }) => id === "mount")!.frame.translation;
  const pose = requireArchetypeFixture(stand.reader.read({ type: "pose", state }));
  return pose.affordances.find(({ id }) => id === "mount")!.frame.translation;
}

test("draws the handheld's measured length, head, tail and weight across their stated bands over 200 seeds, reporting a negative length", (): void => {
  const published = AutoMovieArchetypeMicrophone.BANDS.handheld;
  const length = archetypeRange(published.length!);
  const head = archetypeRange(published.head!);
  const tail = archetypeRange(published.tail!);
  const mass = archetypeRange(published.mass!);
  assert.deepEqual(
    archetypeBandSweep.verify(
      [
        { name: "length", minimum: length.minimum, maximum: length.maximum, source: length.source, drawn: (d): number => d.length!, measure: (microphone: Microphone): number => archetypeExtent(microphone.reader, "x").size },
        { name: "head", minimum: head.minimum, maximum: head.maximum, source: head.source, drawn: (d): number => d.head!, measure: (microphone: Microphone): number => archetypeExtent(microphone.reader, "y", ["grille"]).size },
        { name: "tail", minimum: tail.minimum, maximum: tail.maximum, source: tail.source, drawn: (d): number => d.tail!, measure: (microphone: Microphone): number => archetypeExtent(microphone.reader, "z", ["handle"]).size },
        { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, drawn: (d): number => d.mass!, measure: (microphone: Microphone): number => microphone.model.properties!.mass },
      ],
      {
        draw: (seed: number) => dimensionsOf("handheld", seed),
        produce: (seed: number): Microphone => sample("handheld", seed),
      },
    ),
    [],
  );
  const result = compiler.model.compile(
    AutoMovieArchetypeMicrophone.create({ kind: "handheld", length: -length.maximum }, 1),
  );
  const faults = requireDrawnFaults(result);
  assert.ok(faults.some(({ segments }) => segments.includes("length")));
});

test("draws the stand's measured lowest and highest clip, boom and weight across their stated bands over 200 seeds", (): void => {
  const published = AutoMovieArchetypeMicrophone.BANDS.boomStand;
  const minHeight = archetypeRange(published.minHeight!);
  const maxHeight = archetypeRange(published.maxHeight!);
  const boom = archetypeRange(published.boom!);
  const mass = archetypeRange(published.mass!);
  assert.deepEqual(
    archetypeBandSweep.verify(
      [
        { name: "lowest clip", minimum: minHeight.minimum, maximum: minHeight.maximum, source: minHeight.source, drawn: (d): number => d.minHeight!, measure: (stand: Microphone): number => clipAt(stand, {}).y },
        { name: "highest clip", minimum: maxHeight.minimum, maximum: maxHeight.maximum, source: maxHeight.source, drawn: (d): number => d.maxHeight!, measure: (stand: Microphone): number => clipAt(stand, { height: [travelOf(stand)] }).y },
        { name: "boom", minimum: boom.minimum, maximum: boom.maximum, source: boom.source, drawn: (d): number => d.boom!, measure: (stand: Microphone): number => clipAt(stand, {}).z },
        { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, drawn: (d): number => d.mass!, measure: (stand: Microphone): number => stand.model.properties!.mass },
      ],
      {
        draw: (seed: number) => dimensionsOf("boomStand", seed),
        produce: (seed: number): Microphone => sample("boomStand", seed),
      },
    ),
    [],
  );
});

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

test("stands the tripod on three feet on the spread's circle, one straight under the boom", (): void => {
  for (const seed of [1, 2, 3]) {
    const stand = sample("boomStand", seed);
    const legs: string[] = requireArchetypeFixture(stand.reader.read({ type: "solids", state: {} })).solids
      .map(({ id }) => id)
      .filter((id) => id.startsWith("leg"));
    assert.equal(legs.length, 3, `seed ${seed}`);
    for (const leg of legs)
      near(archetypeExtent(stand.reader, "y", [leg]).low, 0, `seed ${seed} ${leg} on the floor`);
    // The round foot reaches one leg radius past its centre on the circle.
    const radius: number = MICROPHONE_INPUTS.boomStand.leg / 2;
    const circle: number = stand.model.dimensions.spread! / 2;
    const ahead: string[] = legs.filter(
      (leg) => archetypeExtent(stand.reader, "z", [leg]).high > circle,
    );
    assert.equal(ahead.length, 1, `seed ${seed} one leg ahead`);
    const under = archetypeExtent(stand.reader, "x", [ahead[0]!]);
    near(under.low + under.high, 0, `seed ${seed} the leg straight under the boom`);
    near(
      archetypeExtent(stand.reader, "z", [ahead[0]!]).high,
      circle + radius,
      `seed ${seed} its foot on the circle`,
    );
    const sides = legs
      .filter((leg) => leg !== ahead[0])
      .map((leg) => archetypeExtent(stand.reader, "x", [leg]));
    near(
      Math.min(...sides.map(({ low }) => low)) + Math.max(...sides.map(({ high }) => high)),
      0,
      `seed ${seed} the other feet mirrored`,
    );
    // The other feet sit a third of a turn either side of the first.
    near(
      Math.max(...sides.map(({ high }) => high)),
      circle * Math.sin(Math.PI / 3) + radius,
      `seed ${seed} the other feet on the circle`,
    );
  }
});

test("keeps its balance on the leg under the boom with a microphone in the clip, level or tilted", (): void => {
  const load: number = archetypeRange(AutoMovieArchetypeMicrophone.BANDS.handheld.mass!).maximum;
  for (const seed of [1, 2, 3]) {
    const stand = sample("boomStand", seed);
    const { mass, spread, tilt } = stand.model.dimensions;
    for (const turn of [0, tilt!, -tilt!]) {
      const state = { tilt: [turn], height: [travelOf(stand)] };
      const own: number = requireArchetypeFixture(
        stand.reader.read({
          type: "distance",
          state,
          from: { at: {} },
          to: { centreOfMass: true },
          along: "z",
        }),
      ).metres;
      const loaded: number =
        (own * mass! + clipAt(stand, state).z * load) / (mass! + load);
      assert.ok(
        loaded < spread! / 2 && loaded > (-spread! / 2) * Math.cos(Math.PI / 3),
        `seed ${seed} tilt ${turn}: ${loaded}`,
      );
    }
  }
});

test("tilts the boom and its clip about the upright's top, up and down by the clamp's range", (): void => {
  const stand = sample("boomStand", 1);
  const { minHeight, boom, tilt } = stand.model.dimensions;
  for (const turn of [tilt!, -tilt!]) {
    const clip = clipAt(stand, { tilt: [turn] });
    const angle: number = (turn * Math.PI) / 180;
    near(clip.y, minHeight! + boom! * Math.sin(angle), `${turn} height`);
    near(clip.z, boom! * Math.cos(angle), `${turn} reach`);
  }
  near(
    archetypeExtent(stand.reader, "y", ["upper-tube"], { tilt: [tilt!] }).high,
    minHeight!,
    "the upright stays",
  );
});

test("opens the lavalier's jaws until the lever meets the front jaw", (): void => {
  const lavalier = sample("lavalier", 1);
  const jaw = lavalier.model.affordances.find(({ id }) => id === "jaw")!;
  assert.ok(jaw.travel !== undefined && jaw.travel > 0 && jaw.travel < 180, "ends");
  const state = { jaw: [jaw.travel] };
  const { clipHeight } = lavalier.model.dimensions;
  const closed = archetypeExtent(lavalier.reader, "y", ["jawBack"]);
  near(closed.high, clipHeight! / 2, "the closed tip is as high as the front jaw's");
  near(archetypeExtent(lavalier.reader, "z", ["jawBack"]).high, 0, "and lies on it");
  near(
    archetypeExtent(lavalier.reader, "z", ["jawBack"], state).high,
    0,
    "the lever's end meets the front jaw",
  );
  assert.ok(
    archetypeExtent(lavalier.reader, "z", ["jawBack"], state).low <
      -lavalier.model.dimensions.jawGap!,
    "the tip opens behind it",
  );
});

test("weighs the desk stand's base by its stated mass and sinks the button no deeper than it stands", (): void => {
  const desk = sample("deskStand", 1);
  const { baseMass, baseHeight, muteHeight, muteReach, topDiameter } = desk.model.dimensions;
  near(desk.model.masses.base!, baseMass!, "base");
  const button = archetypeExtent(desk.reader, "y", ["muteButton"]);
  near(button.low, baseHeight!, "button on the base");
  near(button.size, muteHeight!, "button height");
  const depth = archetypeExtent(desk.reader, "z", ["muteButton"]);
  near((depth.low + depth.high) / 2, muteReach!, "button in front of the neck");
  assert.ok(depth.high < topDiameter! / 2, "on the flat top");
  for (const [change, reason] of [
    [{ muteReach: 0.062 }, "flat top"],
    [{ muteReach: 0.01 }, "clear of the gooseneck"],
  ] as const) {
    const faulty = compiler.model.compile(
      AutoMovieArchetypeMicrophone.create({
        ...MICROPHONE_INPUTS.deskStand,
        ...change,
      }),
    );
    assert.ok(
      requireDrawnFaults(faulty).some((error) => error.reason.includes(reason)),
      reason,
    );
  }
  for (const [name, value] of [
    ["muteTravel", 0.0035],
    ["baseMass", 0.85],
    ["topDiameter", 0.14],
  ] as const) {
    const faulty = compiler.model.compile(
      AutoMovieArchetypeMicrophone.create({
        ...MICROPHONE_INPUTS.deskStand,
        [name]: value,
      }),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ segments }) => segments.includes(name)),
      name,
    );
  }
});

test("takes a handheld microphone and a boom stand in the author's own sizes, and asks for each of them", (): void => {
  const specimens = {
    handheld: { ...MICROPHONE_INPUTS.handheld, size: "specimen", length: 0.24, head: 0.055, tail: 0.036, mass: 0.29 },
    boomStand: { ...MICROPHONE_INPUTS.boomStand, size: "specimen", minHeight: 0.6, maxHeight: 0.95, boom: 0.45, spread: 0.55, mass: 1.6 },
  } as const;
  for (const [kind, specimen] of Object.entries(specimens)) {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeMicrophone.create({ ...specimen })),
    );
    for (const name of Object.keys(AutoMovieArchetypeMicrophone.BANDS[kind as keyof typeof specimens])) {
      assert.equal(model.dimensions[name], specimen[name as keyof typeof specimen], `${kind} ${name}`);
      const missing = compiler.model.compile(
        AutoMovieArchetypeMicrophone.create({ ...specimen, [name]: undefined }),
      );
      assert.ok(
        requireDrawnFaults(missing).some(({ segments }) => segments.includes(name)),
        `${kind} without ${name}`,
      );
    }
  }
});

test("raises the upper tube, the boom and the clip together through the stand's travel to its full height", (): void => {
  for (const seed of [1, 2, 3]) {
    const stand = sample("boomStand", seed);
    const { minHeight, maxHeight, boom } = stand.model.dimensions;
    const travel: number | undefined = travelOf(stand);
    assert.ok(travel !== undefined, `seed ${seed} height travel`);
    for (const [state, height] of [
      [{}, minHeight!],
      [{ height: [travel] }, maxHeight!],
    ] as const) {
      const label: string = `seed ${seed} at ${height}`;
      const upper = archetypeExtent(stand.reader, "y", ["upper-tube"], state);
      const lower = archetypeExtent(stand.reader, "y", ["lower-tube"], state);
      near(upper.high, height, `${label} upright`);
      assert.ok(upper.low >= 0 && upper.low < lower.high, label);
      const clip = clipAt(stand, state);
      near(clip.y, height, `${label} clip height`);
      near(clip.z, boom!, `${label} clip on the boom's end`);
      near(
        archetypeExtent(stand.reader, "y", ["boom"], state).high,
        archetypeExtent(stand.reader, "y", ["boom"]).high + height - minHeight!,
        `${label} boom`,
      );
      near(
        lower.high,
        archetypeExtent(stand.reader, "y", ["lower-tube"]).high,
        `${label} lower tube stays`,
      );
    }
  }
});

test("lays the handheld microphone on the floor and holds it by its handle up to the head", (): void => {
  for (const seed of [1, 2, 3]) {
    const microphone = sample("handheld", seed);
    const { length, head, tail } = microphone.model.dimensions;
    const label: string = `seed ${seed}`;
    near(archetypeExtent(microphone.reader, "y").low, 0, `${label} on the floor`);
    near(archetypeExtent(microphone.reader, "y", ["grille"]).size, head!, `${label} head`);
    near(archetypeExtent(microphone.reader, "z", ["handle"]).size, tail!, `${label} tail`);
    const grip = microphone.model.affordances.find(({ id }) => id === "grip")!;
    const handle = archetypeExtent(microphone.reader, "x", ["handle"]);
    near(grip.frame.translation.x, (handle.low + handle.high) / 2, `${label} grip at the handle's middle`);
    near(grip.length!, handle.size, `${label} grip up to the head`);
    near(handle.size + archetypeExtent(microphone.reader, "x", ["grille"]).size, length!, `${label} length`);
    near(grip.aperture!, archetypeExtent(microphone.reader, "z", ["handle"]).size, `${label} grip round the handle`);
  }
});

test("bends the desk stand gooseneck through its neck hinges, carrying capsule, grille, band and head while base stays put", (): void => {
  const desk = sample("deskStand", 1);
  const neckJoints = desk.model.affordances.filter(
    ({ id, kind }) => kind === "hinge" && id.startsWith("neck"),
  );
  assert.ok(neckJoints.length >= 2, "gooseneck bends through multiple hinges");
  const rest = requireArchetypeFixture(desk.reader.read({ type: "pose", state: {} }));
  const bent = requireArchetypeFixture(
    desk.reader.read({
      type: "pose",
      state: Object.fromEntries(neckJoints.map(({ id, travel }) => [id, [travel! / 2]])),
    }),
  );
  const partId = (name: string): string => {
    const found = desk.model.parts.find((candidate) => candidate.name === name);
    assert.ok(found, name);
    return found.id;
  };
  for (const part of ["capsule", "grille", "grilleBand"]) {
    const id: string = partId(part);
    const before = rest.parts.find((candidate) => candidate.id === id)!.transform!.translation;
    const after = bent.parts.find((candidate) => candidate.id === id)!.transform!.translation;
    const moved = Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z);
    assert.ok(moved > 1e-3, `${part} moves with the bent gooseneck (${moved})`);
  }
  const restHead = rest.affordances.find(({ id }) => id === "head")!.frame.translation;
  const bentHead = bent.affordances.find(({ id }) => id === "head")!.frame.translation;
  assert.ok(
    Math.hypot(bentHead.x - restHead.x, bentHead.y - restHead.y, bentHead.z - restHead.z) > 1e-3,
    "head site moves with the grille",
  );
  for (const part of ["base", "rubber"]) {
    const id: string = partId(part);
    assert.deepEqual(
      bent.parts.find((candidate) => candidate.id === id)!.transform!.translation,
      rest.parts.find((candidate) => candidate.id === id)!.transform!.translation,
      `${part} stays fixed`,
    );
  }
});

test("reports a boom stand overlap that pushes the retracted upper tube below the floor", (): void => {
  const result = compiler.model.compile(
    AutoMovieArchetypeMicrophone.create(
      { ...MICROPHONE_INPUTS.boomStand, overlap: 0.2 },
      1,
    ),
  );
  requireDrawnFaults(result);
});
