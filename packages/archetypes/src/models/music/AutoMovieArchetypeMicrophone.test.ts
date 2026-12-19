import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieResult } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeMicrophone } from "./AutoMovieArchetypeMicrophone";

type Microphone = Extract<ReturnType<typeof AutoMovieArchetypeMicrophone.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

test("draws the handheld's measured length, head, tail and weight across their stated bands over 200 seeds, refusing a length beyond them", (): void => {
  const { length, head, tail, mass } = AutoMovieArchetypeMicrophone.BANDS.handheld;
  assert.ok(length !== undefined && head !== undefined && tail !== undefined && mass !== undefined);
  assert.deepEqual(
    archetypeBandSweep.measure(
      [
        { name: "length", minimum: length.minimum, maximum: length.maximum, source: length.source, measure: (microphone: Microphone): number => archetypeExtent(microphone, "x").size },
        { name: "head", minimum: head.minimum, maximum: head.maximum, source: head.source, measure: (microphone: Microphone): number => archetypeExtent(microphone, "y", ["grille"]).size },
        { name: "tail", minimum: tail.minimum, maximum: tail.maximum, source: tail.source, measure: (microphone: Microphone): number => archetypeExtent(microphone, "z", ["handle"]).size },
        { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, measure: (microphone: Microphone): number => microphone.body.mass },
      ],
      (seed: number): Microphone => requireArchetypeFixture(AutoMovieArchetypeMicrophone.create({ kind: "handheld" }, seed)),
    ),
    [],
  );
  assertArchetypeRefused(AutoMovieArchetypeMicrophone.create({ kind: "handheld", length: length.maximum + 0.02 }, 1), { axis: "length" });
});

test("draws the stand's measured lowest and highest clip, boom and weight across their stated bands over 200 seeds", (): void => {
  const { minHeight, maxHeight, boom, mass } = AutoMovieArchetypeMicrophone.BANDS.boomStand;
  assert.ok(minHeight !== undefined && maxHeight !== undefined && boom !== undefined && mass !== undefined);
  const raised = (stand: Microphone): Microphone => requireArchetypeFixture(stand.articulate({ height: stand.affordance("height").travel! }));
  assert.deepEqual(
    archetypeBandSweep.measure(
      [
        { name: "lowest clip", minimum: minHeight.minimum, maximum: minHeight.maximum, source: minHeight.source, measure: (stand: Microphone): number => stand.affordance("clip").frame.translation.y },
        { name: "highest clip", minimum: maxHeight.minimum, maximum: maxHeight.maximum, source: maxHeight.source, measure: (stand: Microphone): number => raised(stand).affordance("clip").frame.translation.y },
        { name: "boom", minimum: boom.minimum, maximum: boom.maximum, source: boom.source, measure: (stand: Microphone): number => stand.affordance("clip").frame.translation.z },
        { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, measure: (stand: Microphone): number => stand.body.mass },
      ],
      (seed: number): Microphone => requireArchetypeFixture(AutoMovieArchetypeMicrophone.create({ kind: "boomStand" }, seed)),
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

test("stands the tripod on three feet on the spread's circle, one straight back from the boom", (): void => {
  for (const seed of [1, 2, 3]) {
    const stand = requireArchetypeFixture(
      AutoMovieArchetypeMicrophone.create({ kind: "boomStand" }, seed),
    );
    const legs: string[] = stand
      .shapes()
      .map(({ id }) => id)
      .filter((id) => id.startsWith("leg"));
    assert.equal(legs.length, 3, `seed ${seed}`);
    for (const leg of legs)
      near(archetypeExtent(stand, "y", [leg]).low, 0, `seed ${seed} ${leg} on the floor`);
    // The round foot reaches one leg radius past its centre on the circle.
    const radius: number = AutoMovieArchetypeMicrophone.ESTIMATES.leg / 2;
    const circle: number = stand.dimensions.spread! / 2;
    const back: string[] = legs.filter(
      (leg) => archetypeExtent(stand, "z", [leg]).low < -circle,
    );
    assert.equal(back.length, 1, `seed ${seed} one leg back`);
    const behind = archetypeExtent(stand, "x", [back[0]!]);
    near(behind.low + behind.high, 0, `seed ${seed} the back leg straight behind`);
    near(
      archetypeExtent(stand, "z", [back[0]!]).low,
      -circle - radius,
      `seed ${seed} the back foot on the circle`,
    );
    const [left, right] = legs
      .filter((leg) => leg !== back[0])
      .map((leg) => archetypeExtent(stand, "x", [leg]));
    near(left!.low + right!.high, 0, `seed ${seed} the front feet mirrored`);
    // The front feet sit a third of a turn either side of the back one.
    near(
      Math.max(Math.abs(left!.low), Math.abs(left!.high)),
      circle * Math.sin(Math.PI / 3) + radius,
      `seed ${seed} the front feet on the circle`,
    );
  }
});

test("raises the upper tube, the boom and the clip together through the stand's travel to its full height", (): void => {
  for (const seed of [1, 2, 3]) {
    const stand = requireArchetypeFixture(
      AutoMovieArchetypeMicrophone.create({ kind: "boomStand" }, seed),
    );
    const { minHeight, maxHeight, boom } = stand.dimensions;
    const travel: number | undefined = stand.affordance("height").travel;
    assert.ok(travel !== undefined, `seed ${seed} height travel`);
    const raised = requireArchetypeFixture(stand.articulate({ height: travel }));
    for (const [pose, height] of [
      [stand, minHeight!],
      [raised, maxHeight!],
    ] as const) {
      const label: string = `seed ${seed} at ${height}`;
      near(archetypeExtent(pose, "y", ["upper-tube"]).high, height, `${label} upright`);
      const clip = pose.affordance("clip").frame.translation;
      near(clip.y, height, `${label} clip height`);
      near(clip.z, boom!, `${label} clip on the boom's end`);
      near(
        archetypeExtent(pose, "y", ["boom"]).high,
        archetypeExtent(stand, "y", ["boom"]).high + height - minHeight!,
        `${label} boom`,
      );
      near(
        archetypeExtent(pose, "y", ["lower-tube"]).high,
        archetypeExtent(stand, "y", ["lower-tube"]).high,
        `${label} lower tube stays`,
      );
    }
  }
});

test("lays the handheld microphone on the floor and holds it by its handle up to the head", (): void => {
  for (const seed of [1, 2, 3]) {
    const microphone = requireArchetypeFixture(
      AutoMovieArchetypeMicrophone.create({ kind: "handheld" }, seed),
    );
    const { length, head, tail } = microphone.dimensions;
    const label: string = `seed ${seed}`;
    near(archetypeExtent(microphone, "y").low, 0, `${label} on the floor`);
    near(archetypeExtent(microphone, "y", ["grille"]).size, head!, `${label} head`);
    near(archetypeExtent(microphone, "z", ["handle"]).size, tail!, `${label} tail`);
    const grip = microphone.affordance("grip");
    const handle = archetypeExtent(microphone, "x", ["handle"]);
    near(grip.frame.translation.x, (handle.low + handle.high) / 2, `${label} grip at the handle's middle`);
    near(grip.length!, handle.size, `${label} grip up to the head`);
    near(handle.size + archetypeExtent(microphone, "x", ["grille"]).size, length!, `${label} length`);
    near(grip.aperture!, archetypeExtent(microphone, "z", ["handle"]).size, `${label} grip round the handle`);
  }
});
