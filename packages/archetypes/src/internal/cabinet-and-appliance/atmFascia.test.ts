import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeAtm } from "../../architecture/AutoMovieArchetypeAtm";
import { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { atmFascia } from "./atmFascia";

const MM: number = 0.001;
// NCR SS32's 770 mm fascia on an 800 mm cabinet: the shelf's front stands
// 400 + 174 mm out from the centre.
const FRONT: number = 0.4 + 174 * MM;

describe("atmFascia", (): void => {
  test("runs the 30 mm shelf across the fascia with its top at 763 mm, 174 mm out", (): void => {
    const shelf: IAutoMovieModelPart | undefined = built().parts.find((part): boolean => part.id === "shelf");
    assert.ok(shelf && shelf.geometry.type === "primitive" && shelf.geometry.shape.type === "box");
    const { width, height, depth } = shelf.geometry.shape;
    assert.ok(vclose({ x: width, y: height, z: depth }, { x: 0.77, y: 0.03, z: 0.174 }, 1e-12));
    near(shelf.transform?.translation, { x: 0, y: 0.748, z: 0.4 + 0.087 });
  });

  test("places each slot off the No. 5 key by the level leg of its elevation distance, to its clock side", (): void => {
    const atm = built();
    near(atm.affordance("key5").frame.translation, { x: 0, y: 786 * MM, z: FRONT - 89 * MM });
    // Card reader: 388 mm away at 2 o'clock, 253 mm higher.
    near(atm.affordance("cardReader").frame.translation, { x: Math.sqrt(388 ** 2 - 253 ** 2) * MM, y: 1039 * MM, z: FRONT - 152 * MM });
    // Cash: 152 mm away at 9 o'clock, 36 mm higher.
    near(atm.affordance("cash").frame.translation, { x: -Math.sqrt(152 ** 2 - 36 ** 2) * MM, y: 822 * MM, z: FRONT - 152 * MM });
    // Receipt: 472 mm away at 1 o'clock, 368 mm higher.
    near(atm.affordance("receipt").frame.translation, { x: Math.sqrt(472 ** 2 - 368 ** 2) * MM, y: 1154 * MM, z: FRONT - 170 * MM });
  });

  test("splits the 381 mm screen diagonal 4:3 into a 304.8 by 228.6 mm surface on the cabinet's front", (): void => {
    const screen = built().affordance("screen");
    near(screen.frame.translation, { x: 0, y: 1126 * MM, z: 0.4 });
    assert.ok(Math.abs((screen.width ?? NaN) - 0.3048) <= 1e-12);
    assert.ok(Math.abs((screen.depth ?? NaN) - 0.2286) <= 1e-12);
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeAtm.Affordance, AutoMovieArchetypeMachine.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMachine.Dimension> = new AutoMovieArchetypeDrawSession(
    "machine",
    AutoMovieArchetypeMachine.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeAtm.Affordance, AutoMovieArchetypeMachine.Dimension> = new AutoMovieArchetypeBuilder({
    material: "steel",
    name: "atm",
    draw,
  });
  builder.box("cabinet", AutoMovieEngineVector3.create(0.77, 1.575, 0.8), AutoMovieEngineVector3.create(0, 0.7875, 0));
  atmFascia(builder, 0.77, 0.8);
  return builder.build(300);
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
