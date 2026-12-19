import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeMicrophone } from "./AutoMovieArchetypeMicrophone";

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
