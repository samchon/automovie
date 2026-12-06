import {
  AutoMovieArchetypeBasketballHoop,
  AutoMovieArchetypeFrame,
} from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The hoop publishes the two side bars a two-hand dunk hooks, on the ring's
 * metal axis 45 degrees round from its front.
 *
 * Scenarios:
 *
 * 1. `rimLeft` and `rimRight` lie on the ring's circle through the front bar's
 *    centre line, mirrored across `X = 0`, each at its rod's middle.
 * 2. Each frame points `+Y` out from the ring's centre and `+X` along the
 *    tangent, as the front bar's does.
 * 3. The bars are hook-grip rods of the front bar's length, and the hands on
 *    them sit the chord `sqrt(2) r` apart, `r` the front bar's distance from the
 *    ring's centre: about a shoulder breadth (0.30 to 0.36 m) on a regulation
 *    ring.
 *
 * Positions and axes compare within 1e-9 m, the round-off of the builder's
 * trigonometry on metre-scale values; the rod lengths are copied, so within
 * 1e-12.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the ring circle, the mirrored 45 degree places, the radial and tangent axes and the chord.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a regulation hoop through the public producer and reads its published affordances and site.
 * @evidence contracts/development/testing.md#independent-expectations Each place is the ring's centre plus the front bar's radius turned 45 degrees about +Y, its +Y that radial direction and +X the tangent `(z, 0, -x)`, and the bars' spacing the chord `sqrt(2) r`, all closed forms of the 0.45 m ring and 0.016 m bar.
 */
export function test_archetypes_sport_basketball_hoop_rim_arc(): void {
  const hoop: ReturnType<typeof AutoMovieArchetypeBasketballHoop.create> =
    AutoMovieArchetypeBasketballHoop.create({ ring: 0.45, bar: 0.016 }, 0);
  const front: IAutoMovieAffordance = hoop.affordance("rim");
  const centre: IAutoMovieVector3 = hoop.site("rimOpening").translation;
  const radius: number = AutoMovieEngineVector3.distance(
    front.frame.translation,
    centre,
  );
  const sides: readonly (readonly [
    IAutoMovieAffordance,
    number,
  ])[] = [
    [hoop.affordance("rimLeft"), 1],
    [hoop.affordance("rimRight"), -1],
  ];
  for (const [bar, sign] of sides) {
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(bar.frame.translation, centre),
    );
    TestValidator.predicate(
      `the ${sign > 0 ? "+X" : "-X"} bar lies on the ring 45 degrees round`,
      nclose(
        AutoMovieEngineVector3.distance(bar.frame.translation, centre),
        radius,
        1e-9,
      ) &&
        vclose(
          out,
          { x: sign * Math.SQRT1_2, y: 0, z: Math.SQRT1_2 },
          1e-9,
        ),
    );
    TestValidator.predicate(
      "its frame points out of the ring and along the tangent",
      vclose(AutoMovieArchetypeFrame.axis(bar.frame, "y"), out, 1e-9) &&
        vclose(
          AutoMovieArchetypeFrame.axis(bar.frame, "x"),
          { x: out.z, y: 0, z: -out.x },
          1e-9,
        ),
    );
    TestValidator.predicate(
      "it is a hook-grip rod as long as the front bar",
      bar.kind === "bar" &&
        bar.grip === "hook" &&
        bar.length !== undefined &&
        front.length !== undefined &&
        nclose(bar.length, front.length, 1e-12),
    );
  }
  const apart: number = AutoMovieEngineVector3.distance(
    hoop.affordance("rimLeft").frame.translation,
    hoop.affordance("rimRight").frame.translation,
  );
  TestValidator.predicate(
    `the two bars lie the chord sqrt(2) r apart, about a shoulder breadth (${apart.toFixed(3)} m)`,
    nclose(apart, Math.SQRT2 * radius, 1e-9) && apart > 0.3 && apart < 0.36,
  );
}
