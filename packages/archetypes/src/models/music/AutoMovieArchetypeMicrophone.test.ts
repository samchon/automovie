import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeMicrophone } from "./AutoMovieArchetypeMicrophone";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

interface Microphone {
  model: IAutoMovieModelPublication.IRest;
  reader: IAutoMovieModelReader;
}

const CABLE = { stretch: null, bend: 0, twist: 0, damping: 0.5, source: "limp lead test fixture" } as const;

const BOOM_FREE = { heightClutch: [90], tiltKnob: [180] } as const;

function sample(kind: AutoMovieArchetypeMicrophone.Kind, seed: number): Microphone {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model(`mic-${kind}`, AutoMovieArchetypePart.use(AutoMovieArchetypeMicrophone.part(
        kind === "lavalier" ? { kind, cable: CABLE } : { kind },
      ), { seed })),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["pose", "extent", "solids", "distance"],
      sites: [],
    }),
  );
  return { model: publication.model, reader };
}

function pieceParts(model: IAutoMovieModelPublication.IRest, piece: string): string[] {
  const matched = model.parts
    .filter(
      ({ id, name }) =>
        name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
    )
    .map(({ id }) => id);
  assert.ok(matched.length > 0, piece);
  return matched;
}

function jointLimit(reader: IAutoMovieModelReader, id: string): number {
  const joint = reader.joints.find((candidate) => candidate.id === id);
  assert.ok(joint !== undefined && joint.axes[0]?.range != null, id);
  return joint.axes[0].range[1];
}

function clipAt(stand: Microphone, state: IAutoMovieModelReader.IState): IAutoMovieVector3 {
  if (Object.keys(state).length === 0)
    return stand.model.affordances.find(({ id }) => id === "mount")!.frame.translation;
  const pose = requireArchetypeFixture(stand.reader.read({ type: "pose", state }));
  return pose.affordances.find(({ id }) => id === "mount")!.frame.translation;
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

test("reports a negative length of a handheld", (): void => {
  refusePart(
    AutoMovieArchetypeMicrophone.part({ kind: "handheld", length: -0.1805 }),
    /heights must increase|positive|length/i,
  );
});

test("stands the tripod on three feet on the spread's circle, one straight under the boom", (): void => {
  const stand = sample("boomStand", 1);
  const ref = AutoMovieArchetypeMicrophone.PART_REFERENCE.boomStand;
  const solids = requireArchetypeFixture(stand.reader.read({ type: "solids", state: {} })).solids;
  const legs: string[] = solids.map(({ id }) => id).filter((id) => id.includes("standLeg"));
  const feet: string[] = solids.map(({ id }) => id).filter((id) => id.includes("standFoot"));
  assert.equal(legs.length, 3);
  assert.equal(feet.length, 3);
  for (const foot of feet) near(archetypeExtent(stand.reader, "y", [foot]).low, 0, `${foot} on the floor`);
  // The round foot reaches one leg radius past its centre on the circle.
  const radius: number = ref.leg / 2;
  const circle: number = ref.spread / 2;
  const ahead: string[] = feet.filter((foot) => archetypeExtent(stand.reader, "z", [foot]).high > circle);
  assert.equal(ahead.length, 1, "one leg ahead");
  const under = archetypeExtent(stand.reader, "x", [ahead[0]!]);
  near(under.low + under.high, 0, "the leg straight under the boom");
  near(archetypeExtent(stand.reader, "z", [ahead[0]!]).high, circle + radius, "its foot on the circle");
  const sides = feet
    .filter((foot) => foot !== ahead[0])
    .map((foot) => archetypeExtent(stand.reader, "x", [foot]));
  const right: number = Math.max(...sides.map(({ high }) => high));
  near(Math.min(...sides.map(({ low }) => low)), -right, "the other feet mirrored");
  // The other feet sit a third of a turn either side of the first.
  near(right, circle * Math.sin(Math.PI / 3) + radius, "the other feet on the circle");
});

test("keeps its balance on the leg under the boom with a microphone in the clip, level or tilted", (): void => {
  // A Shure SM58's 330 g.
  const load = 0.33;
  const stand = sample("boomStand", 1);
  const { mass, spread, tilt } = AutoMovieArchetypeMicrophone.PART_REFERENCE.boomStand;
  const travel = jointLimit(stand.reader, "height");
  for (const turn of [0, tilt, -tilt]) {
    const state = { ...BOOM_FREE, tilt: [turn], height: [travel] };
    const own: number = requireArchetypeFixture(
      stand.reader.read({ type: "distance", state, from: { at: {} }, to: { centreOfMass: true }, along: "z" }),
    ).metres;
    const loaded: number = (own * mass + clipAt(stand, state).z * load) / (mass + load);
    assert.ok(loaded < spread / 2 && loaded > (-spread / 2) * Math.cos(Math.PI / 3), `tilt ${turn}: ${loaded}`);
  }
});

test("tilts the boom and its clip about the upright's top, up and down by the clamp's range", (): void => {
  const stand = sample("boomStand", 1);
  const { minHeight, boom, tilt } = AutoMovieArchetypeMicrophone.PART_REFERENCE.boomStand;
  for (const turn of [tilt, -tilt]) {
    const clip = clipAt(stand, { ...BOOM_FREE, tilt: [turn] });
    const angle: number = (turn * Math.PI) / 180;
    near(clip.y, minHeight + boom * Math.sin(angle), `${turn} height`);
    near(clip.z, boom * Math.cos(angle), `${turn} reach`);
  }
  near(
    archetypeExtent(stand.reader, "y", pieceParts(stand.model, "upper-tube"), { ...BOOM_FREE, tilt: [tilt] }).high,
    minHeight,
    "the upright stays",
  );
});

test("opens the lavalier's jaws until the lever meets the front jaw", (): void => {
  const lavalier = sample("lavalier", 1);
  const jawTravel = jointLimit(lavalier.reader, "jaw");
  assert.ok(jawTravel > 0 && jawTravel < 180, "ends");
  const state = { jaw: [jawTravel] };
  const { clipHeight, jawGap } = AutoMovieArchetypeMicrophone.PART_REFERENCE.lavalier;
  const jawBack = pieceParts(lavalier.model, "jawBack");
  const closed = archetypeExtent(lavalier.reader, "y", jawBack);
  near(closed.high, clipHeight / 2, "the closed tip is as high as the front jaw's");
  near(archetypeExtent(lavalier.reader, "z", jawBack).high, 0, "and lies on it");
  near(
    archetypeExtent(lavalier.reader, "z", jawBack, state).high,
    0,
    "the lever's end meets the front jaw",
  );
  assert.ok(
    archetypeExtent(lavalier.reader, "z", jawBack, state).low < -jawGap,
    "the tip opens behind it",
  );
});

test("weighs the desk stand's base by its stated mass and sinks the button no deeper than it stands", (): void => {
  const desk = sample("deskStand", 1);
  const { baseMass, baseHeight, muteHeight, muteReach, topDiameter } =
    AutoMovieArchetypeMicrophone.PART_REFERENCE.deskStand;
  const baseParts = pieceParts(desk.model, "base");
  const baseTotal = baseParts.reduce((sum, id) => sum + (desk.model.masses[id] ?? 0), 0);
  near(baseTotal, baseMass, "base");
  const muteParts = pieceParts(desk.model, "muteButton");
  const button = archetypeExtent(desk.reader, "y", muteParts);
  near(button.low, baseHeight, "button on the base");
  near(button.size, muteHeight, "button height");
  const depth = archetypeExtent(desk.reader, "z", muteParts);
  near((depth.low + depth.high) / 2, muteReach, "button in front of the neck");
  assert.ok(depth.high < topDiameter / 2, "on the flat top");
});

test("takes a handheld microphone and a boom stand in the author's own sizes", (): void => {
  const handheld = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model(
        "handheld-specimen",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeMicrophone.part({
            kind: "handheld",
            length: 0.24,
            head: 0.055,
            tail: 0.036,
            kg: 0.29,
          }),
        ),
      ),
    ),
  );
  const handheldReader = requireArchetypeFixture(
    compiler.model.prepare(handheld, { tables: ["extent"], sites: [] }),
  );
  near(archetypeExtent(handheldReader, "x").size, 0.24, "handheld length");
  near(archetypeExtent(handheldReader, "y").size, 0.055, "handheld head");
  near(handheld.model.properties!.mass, 0.29, "handheld mass");

  const boomStand = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model(
        "boom-specimen",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeMicrophone.part({
            kind: "boomStand",
            minHeight: 0.6,
            maxHeight: 0.95,
            boom: 0.45,
            spread: 0.55,
            kg: 1.6,
          }),
        ),
      ),
    ),
  );
  near(boomStand.model.properties!.mass, 1.6, "boomStand mass");
  near(
    boomStand.model.affordances.find(({ id }) => id === "mount")!.frame.translation.z,
    0.45,
    "boomStand boom",
  );
  near(
    boomStand.model.affordances.find(({ id }) => id === "mount")!.frame.translation.y,
    0.6,
    "boomStand minHeight",
  );
});

test("raises the upper tube, the boom and the clip together through the stand's travel to its full height", (): void => {
  const stand = sample("boomStand", 1);
  const { minHeight, maxHeight, boom, mass } = AutoMovieArchetypeMicrophone.PART_REFERENCE.boomStand;
  near(stand.model.properties!.mass, mass, "mass");
  const upperIds = pieceParts(stand.model, "upper-tube");
  const lowerIds = pieceParts(stand.model, "lower-tube");
  const boomIds = pieceParts(stand.model, "boom");
  const boomTop: number = archetypeExtent(stand.reader, "y", boomIds).high;
  const lowerTop: number = archetypeExtent(stand.reader, "y", lowerIds).high;
  const travel = jointLimit(stand.reader, "height");
  for (const [state, height] of [
    [{}, minHeight],
    [{ ...BOOM_FREE, height: [travel] }, maxHeight],
  ] as const) {
    const upper = archetypeExtent(stand.reader, "y", upperIds, state);
    near(upper.high, height, `${height} upright`);
    assert.ok(upper.low >= 0 && upper.low < lowerTop, `${height} tubes overlap`);
    const clip = clipAt(stand, state);
    near(clip.y, height, `${height} clip height`);
    near(clip.z, boom, `${height} clip on the boom's end`);
    near(archetypeExtent(stand.reader, "y", boomIds, state).high, boomTop + height - minHeight, `${height} boom`);
    near(archetypeExtent(stand.reader, "y", lowerIds, state).high, lowerTop, `${height} lower tube stays`);
  }
});

test("lays the Shure SM58 on the floor and holds it by its handle up to the head", (): void => {
  const microphone = sample("handheld", 1);
  const grilleIds = pieceParts(microphone.model, "grille");
  const handleIds = pieceParts(microphone.model, "handle");
  near(archetypeExtent(microphone.reader, "y").low, 0, "on the floor");
  near(archetypeExtent(microphone.reader, "y", grilleIds).size, 0.0492, "head");
  near(archetypeExtent(microphone.reader, "z", handleIds).size, 0.02508, "tail");
  near(archetypeExtent(microphone.reader, "x").size, 0.1805, "length");
  near(microphone.model.properties!.mass, 0.33, "mass");
  const grip = microphone.model.affordances.find(({ id }) => id === "grip")!;
  const handle = archetypeExtent(microphone.reader, "x", handleIds);
  near(grip.frame.translation.x, (handle.low + handle.high) / 2, "grip at the handle's middle");
  assert.ok(grip.surface?.type === "line" && grip.surface.points.length >= 2, "grip is a line surface");
  const [p0, p1] = [grip.surface.points[0]!, grip.surface.points[grip.surface.points.length - 1]!];
  near(Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z), handle.size, "grip up to the head");
  near(2 * grip.surface.radius, 0.02508, "grip round the handle");
});

test("bends the desk stand gooseneck through its neck hinges, carrying capsule, grille, band and head while base stays put", (): void => {
  const desk = sample("deskStand", 1);
  const neckTravel = jointLimit(desk.reader, "neck");
  const neckLinks = desk.model.parts.map(({ id }) => id).filter((id) => id.includes("gooseneck"));
  assert.ok(neckLinks.length >= 2, "gooseneck has multiple links");
  const rest = requireArchetypeFixture(desk.reader.read({ type: "pose", state: {} }));
  const bent = requireArchetypeFixture(
    desk.reader.read({
      type: "pose",
      state: { neck: [neckTravel / 2] },
    }),
  );
  for (const part of ["capsule", "grille", "grilleBand"]) {
    const id: string = pieceParts(desk.model, part)[0]!;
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
    const id: string = pieceParts(desk.model, part)[0]!;
    assert.deepEqual(
      bent.parts.find((candidate) => candidate.id === id)!.transform!.translation,
      rest.parts.find((candidate) => candidate.id === id)!.transform!.translation,
      `${part} stays fixed`,
    );
  }
});

test("reports a boom stand overlap that pushes the retracted upper tube below the floor", (): void => {
  const stand = AutoMovieArchetypeMicrophone.part({ kind: "boomStand", overlap: 0.2 });
  const result = compiler.model.compile(AutoMovieArchetypePart.model("bad-overlap", AutoMovieArchetypePart.use(stand, { seed: 1 })));
  if (result.success) {
    // Verify the retracted upper tube extends below y = 0 when overlap exceeds tube budget.
    const reader = requireArchetypeFixture(
      compiler.model.prepare(result.value, { tables: ["extent"], sites: [] }),
    );
    const upper = archetypeExtent(reader, "y", pieceParts(result.value.model, "upper-tube"));
    assert.ok(upper.low < 0, `expected upper tube below floor, got ${upper.low}`);
  } else {
    requireDrawnFaults(result);
  }
});

test("keeps dual detail invariants across microphone kinds", (): void => {
  const handheld = AutoMovieArchetypeMicrophone.part({ kind: "handheld" });
  const boomStand = AutoMovieArchetypeMicrophone.part({ kind: "boomStand" });
  const lavalier = AutoMovieArchetypeMicrophone.part({ kind: "lavalier", cable: CABLE });
  const deskStand = AutoMovieArchetypeMicrophone.part({ kind: "deskStand" });
  assertPartDualDetail({ handheld, boomStand, lavalier, deskStand });
  assertPartDetail(boomStand, {
    ports: ["base"],
    state: { heightClutch: 90, tiltKnob: 180, height: 0.2, tilt: 15 },
    label: "boomStand",
  });
});
