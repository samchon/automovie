import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createHorseArchetype } from "../equine-animation-data/createHorseArchetype";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number): boolean {
  return AutoMovieEngineVector3.distance(actual, expected) <= tolerance;
}

describe("EquineStirrup", (): void => {
  test("lets each leather run from the band's shortest to its longest drop", (): void => {
    const drop: number = 0.65;
    const horse = createHorseArchetype({ tack: "saddle", stirrupDrop: drop });
    for (const side of ["left", "right"] as const) {
      const leather = horse.affordance(`${side}StirrupLeather`);
      assert.equal(leather.kind, "slider");
      assert.equal(leather.rides, `${side}StirrupSwing`);
      assert.equal(horse.affordance(`${side}StirrupLevel`).rides, `${side}StirrupLeather`);
      assert.equal(drop + leather.travel!, HORSE_BANDS.stirrupDrop.maximum);
      assert.equal(drop - leather.reverse!, HORSE_BANDS.stirrupDrop.minimum);
    }
  });

  test("carries the tread along the free run by the slider's travel and keeps the rest at travel 0", (): void => {
    const horse = createHorseArchetype({ tack: "saddle", stirrupDrop: 0.65 });
    const rest: IAutoMovieVector3 = horse.affordance("leftStirrup").frame.translation;
    const same = horse.articulate({ leftStirrupLeather: 0 });
    assert.deepEqual(same.affordance("leftStirrup").frame, horse.affordance("leftStirrup").frame);
    assert.deepEqual(same.parts, horse.parts);

    const leather = horse.affordance("leftStirrupLeather");
    const top: IAutoMovieVector3 = leather.frame.translation;
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(rest, top),
    );
    for (const travel of [0.1, -0.05]) {
      const moved = horse.articulate({ leftStirrupLeather: travel });
      const tread: IAutoMovieVector3 = moved.affordance("leftStirrup").frame.translation;
      const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(tread, rest);
      // The tread moves the travel's length, straight along the leather's +X.
      assert.ok(Math.abs(AutoMovieEngineVector3.length(shift) - Math.abs(travel)) <= 1e-12);
      assert.ok(
        AutoMovieEngineVector3.dot(shift, along) * Math.sign(travel) > 0,
        "the tread moves away from where the leather leaves the barrel when lengthened",
      );
      // The right stirrup stays where it hung.
      assert.deepEqual(
        moved.affordance("rightStirrup").frame,
        horse.affordance("rightStirrup").frame,
      );
    }
  });

  test("stretches the free run between the barrel and the moved iron", (): void => {
    const horse = createHorseArchetype({ tack: "saddle", stirrupDrop: 0.65 });
    const ids: string[] = horse.spans
      .map((span: { id: string }): string => span.id)
      .filter((id: string): boolean => id.startsWith("leather-left"));
    assert.equal(ids.length, 2);
    const moved = horse.articulate({ leftStirrupLeather: 0.1 });
    for (const id of ids) {
      const before = horse.span(id);
      const after = moved.span(id);
      assert.ok(near(after.from, before.from, 1e-12), "the top stays where it leaves the barrel");
      const grown: number =
        AutoMovieEngineVector3.distance(after.from, after.to) -
        AutoMovieEngineVector3.distance(before.from, before.to);
      assert.ok(grown > 0.09 && grown <= 0.1 + 1e-12, `grew ${grown} m`);
    }
  });

  test("widens the range to an authored drop outside the leathers read", (): void => {
    const horse = createHorseArchetype({
      tack: "saddle",
      stirrupDrop: HORSE_BANDS.stirrupDrop.maximum,
    });
    const leather = horse.affordance("leftStirrupLeather");
    assert.equal(leather.travel, 0);
    assert.equal(
      HORSE_BANDS.stirrupDrop.maximum - leather.reverse!,
      HORSE_BANDS.stirrupDrop.minimum,
    );
  });
});
