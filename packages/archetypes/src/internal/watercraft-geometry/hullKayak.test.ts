import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeKayak } from "../../vehicles/AutoMovieArchetypeKayak";
import type { KayakBuilder } from "./KayakBuilder";
import { hullKayak } from "./hullKayak";

type Kayak = ReturnType<KayakBuilder["build"]>;

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** A 4 m hull, 0.6 m beam and 0.32 m deep, its cockpit 0.9 by 0.42 m. */
function hull(): Kayak {
  const builder: KayakBuilder = new AutoMovieArchetypeBuilder({
    id: "kayak",
    name: "sit-inside kayak",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("kayak", AutoMovieArchetypeKayak.UNITS, undefined),
  });
  hullKayak(builder, { length: 4, beam: 0.6, depth: 0.32, cockpitLength: 0.9, cockpitWidth: 0.42, mass: 20 });
  return builder.build(20);
}

/** Every hull cell's corners, flattened. */
function corners(kayak: Kayak): number[][] {
  return kayak.parts.flatMap((part: IAutoMovieModelPart): number[][] => {
    if (part.geometry.type !== "mesh") return [];
    const p: number[] = part.geometry.mesh.positions;
    return Array.from({ length: p.length / 3 }, (_: unknown, i: number): number[] => p.slice(3 * i, 3 * i + 3));
  });
}

describe("hullKayak", (): void => {
  test("walls seven spans in five panels each, decks both sides, and rims only the cockpit's spans", (): void => {
    const ids: string[] = hull().parts.map((part: IAutoMovieModelPart): string => part.id);
    assert.equal(ids.filter((id: string): boolean => id.startsWith("side-")).length, 35);
    assert.equal(ids.filter((id: string): boolean => id.startsWith("deck-")).length, 14);
    assert.deepEqual(
      ids.filter((id: string): boolean => id.startsWith("coaming-")),
      ["coaming-2-0", "coaming-2-5", "coaming-3-0", "coaming-3-5", "coaming-4-0", "coaming-4-5"],
    );
  });

  test("keeps the hull inside its length and beam, from the -0.14 m floor to the rim the depth above", (): void => {
    const points: number[][] = corners(hull());
    const xs: number[] = points.map((p: number[]): number => Math.abs(p[0] ?? Number.NaN));
    const ys: number[] = points.map((p: number[]): number => p[1] ?? Number.NaN);
    const zs: number[] = points.map((p: number[]): number => Math.abs(p[2] ?? Number.NaN));
    near(Math.max(...xs), 0.3);
    near(Math.min(...ys), -0.14);
    near(Math.max(...ys), 0.18);
    near(Math.max(...zs), 2);
  });

  test("runs the coaming along the cockpit's edges, half its width out", (): void => {
    const rod: IAutoMovieModelPart | undefined = hull().parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === "coaming-3-5",
    );
    assert.ok(rod !== undefined && rod.transform !== null, "the coaming is placed");
    near(rod.transform.translation.x, 0.21);
    near(rod.transform.translation.y, 0.18);
    near(rod.transform.translation.z, 0);
  });
});
