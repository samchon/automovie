import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeDoubleScull } from "../../vehicles/AutoMovieArchetypeDoubleScull";
import type { DoubleScullBuilder } from "./DoubleScullBuilder";
import { shellDoubleScull } from "./shellDoubleScull";

type Scull = ReturnType<DoubleScullBuilder["build"]>;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

function centre(scull: Scull, id: string): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = scull.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined && part.transform !== null, `${id} is placed`);
  return part.transform.translation;
}

/** A 9.4 m shell of 0.33 m beam. */
function shell(): Scull {
  const builder: DoubleScullBuilder = new AutoMovieArchetypeBuilder({
    id: "doubleScull",
    name: "double scull",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("doubleScull", AutoMovieArchetypeDoubleScull.UNITS, undefined),
  });
  shellDoubleScull(builder, 9.4, 0.33);
  return builder.build(1);
}

describe("shellDoubleScull", (): void => {
  test("walls five spans in five panels each and decks all but the footwell span", (): void => {
    const ids: string[] = shell().parts.map((part: IAutoMovieModelPart): string => part.id);
    assert.equal(ids.filter((id: string): boolean => id.startsWith("shell-")).length, 25);
    assert.deepEqual(
      ids.filter((id: string): boolean => id.startsWith("deck-")),
      ["deck-0", "deck-1", "deck-3", "deck-4"],
    );
  });

  test("keeps the walls inside the length, flaring 10 percent past the beam to the 0.13 m rim over the -0.14 m keel", (): void => {
    const p: number[] = shell().parts.flatMap((part: IAutoMovieModelPart): number[] =>
      part.geometry.type === "mesh" ? part.geometry.mesh.positions : [],
    );
    const axis = (k: number): number[] => p.filter((_: number, i: number): boolean => i % 3 === k);
    near(Math.max(...axis(0).map(Math.abs)), 0.33 * 0.55);
    near(Math.min(...axis(1)), -0.14);
    near(Math.max(...axis(1)), 0.13);
    near(Math.max(...axis(2).map(Math.abs)), 4.7);
  });
});
