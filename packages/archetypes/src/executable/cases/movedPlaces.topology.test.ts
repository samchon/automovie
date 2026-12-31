import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { test } from "vitest";

import { assertBoundPart } from "../../internal/test/archetypes/assertBoundPart";
import { AutoMovieArchetypeCableMachine } from "../../templates/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeClimbingRope } from "../../templates/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeResistanceBand } from "../../templates/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";

type BoundMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

for (const [name, unit, value, make, worked] of [
  [
    "fixed carriage", "m", 0.5,
    (high: BoundMeasure) => AutoMovieArchetypeCableMachine.part({ low: 0.5, high }),
    // The handle hangs 0.2 below the pulley, which reaches 0.18 ahead of the post.
    { mass: 180, sites: { grip: { at: [0, 0.3, -0.18], out: [0, 0, -1] } } },
  ],
  [
    "closed band", "m", 0,
    (opening: BoundMeasure) => AutoMovieArchetypeResistanceBand.part({ opening }),
    // Two runs of 4.572 mm lie on each other over a length of 1.0414.
    {
      mass: 0.4,
      center: [0, 0.004572, 0.5207],
      sites: {
        near: { at: [0, 0.004572, 0], out: [0, 0, -1] },
        tread: { at: [0, 0.009144, 0], out: [0, 1, 0] },
        far: { at: [0, 0.004572, 1.0414], out: [0, 0, 1] },
      },
    },
  ],
  [
    "rope on floor", "m", 4,
    (length: BoundMeasure) => AutoMovieArchetypeClimbingRope.part({ anchor: 3, length }),
    // 2.98 m hang over the bend at 0.02 m and 1.02 m lie on the floor, which share 3.6 kg as 2.682
    // and 0.918. Each is a round rod: m (3 r² + l²) / 12 across it and m r² / 2 along it, with m d²
    // for its distance from the common center.
    {
      mass: 3.6,
      center: [0, 1.13005, 0.13005],
      inertia: {
        xx: 1.9850376 + 2.682 * 0.161275005 + 0.0796824 + 0.918 * 1.376573005,
        yy: 0.0005364 + 2.682 * 0.0169130025 + 0.0796824 + 0.918 * 0.1443620025,
        zz: 1.9850376 + 2.682 * 0.1443620025 + 0.0001836 + 0.918 * 1.2322110025,
      },
      sites: {
        anchor: { at: [0, 3, 0], out: [0, 1, 0] },
        line: { at: [0, 1.51, 0], out: [0, 0, 1] },
      },
    },
  ],
  [
    "car seat", "degrees", 0,
    (recline: BoundMeasure) => AutoMovieArchetypeCar.part({ kind: "sedan", recline }),
    // The hip stands 0.266 (the middle of 0.127 to 0.405) over a floor at 0.3. The cushion
    // lies 0.1 below the hip. From the front axle
    // at 1.35 go back 0.5786 to the door, 1.155 along it, and ahead 0.262 to the seating reference
    // and 0.24 to the front edge.
    {
      mass: 1380,
      sites: {
        driverSeat: { at: [0.381, 0.466, 0.1184], out: [0, 1, 0] },
        passengerSeat: { at: [-0.381, 0.466, 0.1184], out: [0, 1, 0] },
      },
    },
  ],
] as const)
  test(`Preserve clear gaps and pitch in repeated assemblies for a drawn ${name}`, () =>
    assertBoundPart(unit, value, make, worked));
