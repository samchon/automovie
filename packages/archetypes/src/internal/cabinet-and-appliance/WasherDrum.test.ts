import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { WasherDrum } from "./WasherDrum";

// A 0.6 m by 0.85 m body whose front plane is 0.55 m from the back, the door
// centred 0.5 m up. The 30 mm lip puts the drum's front at 0.52 m; the 65 litre
// drum is an octagon of circumradius 0.22 m, so its back lies its volume over
// its section behind that.
const FRONT: number = 0.55;
const CENTRE: number = 0.5;
const DRUM_FRONT: number = FRONT - 0.03;
const SECTION: number = (8 * 0.22 ** 2 * Math.sin(Math.PI / 4)) / 2;
const DRUM_BACK: number = DRUM_FRONT - 0.065 / SECTION;

describe("WasherDrum", (): void => {
  test("backs the drum with a solid body block and surrounds its 65 litre octagon and the lip", (): void => {
    const washer = built();
    const back: IAutoMovieModelPart | undefined = washer.parts.find((part): boolean => part.id === "body-back");
    assert.ok(back && back.geometry.type === "primitive" && back.geometry.shape.type === "box");
    assert.ok(Math.abs(back.geometry.shape.depth - DRUM_BACK) <= 1e-12);
    near(back.transform?.translation, { x: 0, y: 0.425, z: DRUM_BACK / 2 });
    // The drum's surround: the body's section less the octagon, between the drum's back and front.
    const drum: number = [...washer.convexCells.entries()]
      .filter(([id]): boolean => id.startsWith("drum-"))
      .reduce((sum: number, [, cell]): number => sum + cell.volume, 0);
    assert.ok(Math.abs(drum - (0.6 * 0.85 - SECTION) * (DRUM_FRONT - DRUM_BACK)) <= 1e-9, `${drum}`);
    assert.equal([...washer.convexCells.keys()].filter((id: string): boolean => id.startsWith("lip-")).length, 12 + 4);
  });

  test("opens the port across the lip's flats and stops a load on its axis and at the drum floor's front edge", (): void => {
    const washer = built();
    const aperture = washer.affordance("drumAperture");
    near(aperture.frame.translation, { x: 0, y: CENTRE, z: FRONT });
    const span: number = 2 * 0.15 * Math.cos(Math.PI / 12);
    assert.ok(Math.abs((aperture.width ?? NaN) - span) <= 1e-12);
    assert.ok(Math.abs((aperture.height ?? NaN) - span) <= 1e-12);
    near(washer.affordance("loadOpening").frame.translation, { x: 0, y: CENTRE, z: FRONT });
    near(washer.affordance("drumEntry").frame.translation, { x: 0, y: CENTRE, z: DRUM_FRONT });
    near(washer.affordance("drumSeat").frame.translation, { x: 0, y: CENTRE - 0.22 * Math.cos(Math.PI / 8), z: DRUM_FRONT });
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeAppliance.Dimension> = new AutoMovieArchetypeDrawSession(
    "appliance",
    AutoMovieArchetypeAppliance.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "steel", name: "washer", draw });
  WasherDrum(builder, 0.6, 0.85, FRONT, CENTRE);
  return builder.build(70);
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
