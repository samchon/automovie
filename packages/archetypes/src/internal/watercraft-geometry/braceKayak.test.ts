import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeKayak } from "../../vehicles/AutoMovieArchetypeKayak";
import type { KayakBuilder } from "./KayakBuilder";
import { braceKayak } from "./braceKayak";

type Kayak = ReturnType<KayakBuilder["build"]>;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

function braces(): Kayak {
  const builder: KayakBuilder = new AutoMovieArchetypeBuilder({
    id: "kayak",
    name: "sit-inside kayak",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("kayak", AutoMovieArchetypeKayak.UNITS, undefined),
  });
  braceKayak(builder, "leftFoot", 1);
  braceKayak(builder, "rightFoot", -1);
  return builder.build(1);
}

describe("braceKayak", (): void => {
  test("sets each plate 0.16 m off the centreline, 0.125 m over the floor, 0.53 m ahead", (): void => {
    const kayak: Kayak = braces();
    for (const [id, sign] of [["leftFoot", 1], ["rightFoot", -1]] satisfies [string, number][]) {
      const plate: IAutoMovieModelPart | undefined = kayak.parts.find(
        (part: IAutoMovieModelPart): boolean => part.id === `${id}-plate`,
      );
      assert.ok(plate !== undefined && plate.transform !== null, "the plate is placed");
      nearVector(plate.transform.translation, sign * 0.16, -0.015, 0.53);
    }
  });

  test("faces the foot contact up and back toward the paddler, 70 degrees from level, on the plate's face", (): void => {
    const foot: IAutoMovieAffordance = braces().affordance("leftFoot");
    const angle: number = (70 * Math.PI) / 180;
    // Pitching +Y by -70 degrees about +X leaves it cos 70 up and sin 70 aft.
    nearVector(AutoMovieArchetypeFrame.axis(foot.frame, "y"), 0, Math.cos(angle), -Math.sin(angle));
    nearVector(
      foot.frame.translation,
      0.16,
      -0.015 + 0.012 * Math.cos(angle),
      0.53 - 0.012 * Math.sin(angle),
    );
    near(foot.width, 0.21);
    near(foot.depth, 0.105);
  });
});
