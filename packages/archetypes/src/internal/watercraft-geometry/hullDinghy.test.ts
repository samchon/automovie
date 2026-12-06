import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeDinghy } from "../../vehicles/AutoMovieArchetypeDinghy";
import type { DinghyBuilder } from "./DinghyBuilder";
import { hullDinghy } from "./hullDinghy";

type Dinghy = ReturnType<DinghyBuilder["build"]>;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

function part(dinghy: Dinghy, id: string): IAutoMovieModelPart {
  const found: IAutoMovieModelPart | undefined = dinghy.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(found !== undefined, `${id} is built`);
  return found;
}

function builder(): DinghyBuilder {
  return new AutoMovieArchetypeBuilder({
    id: "dinghy",
    name: "two-person sailing dinghy",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("dinghy", AutoMovieArchetypeDinghy.UNITS, undefined),
  });
}

/** A 4 m hull of 1.4 m beam. */
function hull(): Dinghy {
  const b: DinghyBuilder = builder();
  hullDinghy(b, 4, 1.4);
  return b.build(80);
}

describe("hullDinghy", (): void => {
  test("walls four spans in five panels each and closes the transom and stem", (): void => {
    const ids: string[] = hull().parts.map((candidate: IAutoMovieModelPart): string => candidate.id);
    assert.equal(ids.filter((id: string): boolean => id.startsWith("shell-")).length, 20);
    assert.ok(ids.includes("transom") && ids.includes("stem"), "both ends are closed");
  });

  test("keeps the skin inside the length and beam, from the -0.2 m keel to the 0.31 m rim", (): void => {
    const p: number[] = hull().parts.flatMap((candidate: IAutoMovieModelPart): number[] =>
      candidate.geometry.type === "mesh" ? candidate.geometry.mesh.positions : [],
    );
    const axis = (k: number): number[] => p.filter((_: number, i: number): boolean => i % 3 === k);
    near(Math.max(...axis(0).map(Math.abs)), 0.7);
    near(Math.min(...axis(1)), -0.2);
    near(Math.max(...axis(1)), 0.31);
    near(Math.max(...axis(2).map(Math.abs)), 2);
  });

  test("floors 78 percent of the beam over 62 percent of the length, with the helm's and crew's stances on it", (): void => {
    const dinghy: Dinghy = hull();
    const cockpit: IAutoMovieModelPart = part(dinghy, "cockpit");
    assert.ok(cockpit.geometry.type === "primitive" && cockpit.geometry.shape.type === "box", "the floor is a box");
    assert.ok(cockpit.transform !== null, "the floor is placed");
    near(cockpit.geometry.shape.width, 1.092);
    near(cockpit.geometry.shape.depth, 2.48);
    nearVector(cockpit.transform.translation, 0, 0.02 - 0.0275, -0.44);
    for (const [id, z] of [["helmDeck", -0.3], ["crewDeck", 0.34]] satisfies [AutoMovieArchetypeDinghy.Affordance, number][]) {
      const stance: IAutoMovieAffordance = dinghy.affordance(id);
      nearVector(stance.frame.translation, 0, 0.02, z);
      near(stance.width, 1.092);
      near(stance.depth, 0.76);
    }
  });
});
