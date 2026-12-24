import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieExplicitInstanceTransform, IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieRenderSceneLayout } from "@automovie/render";
import * as THREE from "three";
import { assert, describe, test } from "vitest";

import { WOOD_STUDY } from "./data/WOOD_STUDY";
import { prepareWoodStudy } from "./prepareWoodStudy";

describe("prepareWoodStudy", (): void => {
  const placed: prepareWoodStudy.IPlaced = prepareWoodStudy(WOOD_STUDY);
  const trunks: readonly ITrunk[] = readTrunks(placed);

  test("builds twice to equal data", (): void => {
    const again: prepareWoodStudy.IPlaced = prepareWoodStudy(WOOD_STUDY);
    assert.deepEqual(read(again), read(placed));
  });

  test("plants about a hundred oaks and firs standing on the ground", (): void => {
    assert.strictEqual(trunks.length, 100);
    for (const species of ["whiteOak", "douglasFir"])
      assert.isAtLeast(trunks.filter((trunk: ITrunk): boolean => trunk.species === species).length, 30, species);
    for (const { x, y, z } of [...trunks, ...placed.plants.map(({ transform }) => transform.translation), placed.figure])
      assert.closeTo(y, placed.heightAt(x, z), 1e-9);
  });

  test("stands the adult beside the nearest trunk without touching one", (): void => {
    const gaps: number[] = trunks.map((trunk: ITrunk): number => distance(trunk, placed.figure) - trunk.radius);
    const nearest: number = Math.min(...gaps);
    // Half a stock adult's shoulder breadth is under 0.3 m; arm's length is under 1 m.
    assert.isAbove(nearest, 0.3);
    assert.isBelow(nearest, 1);
  });

  test("sinks each rock into the ground and turns it onto the slope", (): void => {
    for (const { id, model, transform } of placed.rocks) {
      const { x, y, z }: IAutoMovieVector3 = transform.translation;
      assert.isBelow(y, placed.heightAt(x, z), id);
      const top: IAutoMovieVector3 = AutoMovieGeometryTransform.compose(transform, model.affordance("top").frame).translation;
      assert.isAbove(top.y, placed.heightAt(top.x, top.z), id);
      // The slope under the rock, read along two chords across its own width.
      const reach: number = 0.2;
      const normal: THREE.Vector3 = new THREE.Vector3(0, placed.heightAt(x, z + reach) - placed.heightAt(x, z - reach), 2 * reach)
        .cross(new THREE.Vector3(2 * reach, placed.heightAt(x + reach, z) - placed.heightAt(x - reach, z), 0));
      const axis: IAutoMovieVector3 = AutoMovieGeometryTransform.axis(transform, "y");
      const angle: number = THREE.MathUtils.radToDeg(normal.angleTo(new THREE.Vector3(axis.x, axis.y, axis.z)));
      assert.isBelow(angle, 2, id);
    }
  });

  test("keeps the review cameras at eye height, ten metres from the trunk, and above the wood", (): void => {
    const edge: IAutoMovieVector3 = placed.views["wood/edge"]!.position;
    const inside: IAutoMovieVector3 = placed.views["wood/inside"]!.position;
    const whole: IAutoMovieVector3 = placed.views["wood/whole"]!.position;
    assert.closeTo(edge.y - placed.heightAt(edge.x, edge.z), 1.6, 0.02, "edge");
    assert.closeTo(inside.y - placed.heightAt(inside.x, inside.z), 1.6, 0.02, "inside");
    assert.closeTo(Math.min(...trunks.map((trunk: ITrunk): number => distance(trunk, edge))), 10, 0.05);
    assert.closeTo(whole.y, 20, 1);
    assert.isAbove(Math.min(...trunks.map((trunk: ITrunk): number => distance(trunk, inside) - trunk.radius)), 1);
  });
});

/** The plain placements of a study, without its closures. */
function read(placed: prepareWoodStudy.IPlaced): unknown {
  return {
    instanceSets: placed.instanceSets,
    objects: [...placed.plants, ...placed.rocks].map(({ id, transform, model }) => ({ id, transform, parts: model.parts })),
    trees: [...placed.models.values()].map(({ id, parts }: IAutoMovieModel) => ({ id, parts })),
    figure: placed.figure,
    views: placed.views,
  };
}

/** Every planted trunk's foot and radius. */
function readTrunks(placed: prepareWoodStudy.IPlaced): ITrunk[] {
  return placed.instanceSets.flatMap((set): ITrunk[] => {
    if (set.layout.kind !== "explicit") throw new Error(`"${set.id}" does not place its trees explicitly.`);
    const radii: Map<string, number> = new Map(
      set.prototypes!.map(({ id, model }): [string, number] => {
        const built = AutoMovieRenderSceneLayout.buildModel(placed.models.get(model)!);
        const size: THREE.Vector3 = new THREE.Box3().setFromObject(built.parts.get("trunk")!).getSize(new THREE.Vector3());
        return [id, size.x / 2];
      }),
    );
    return set.layout.transforms.map(
      ({ translation, prototype, scale }: IAutoMovieExplicitInstanceTransform): ITrunk => ({
        species: prototype!,
        radius: radii.get(prototype!)! * scale.x,
        x: set.anchor.x + translation.x,
        y: set.anchor.y + translation.y,
        z: set.anchor.z + translation.z,
      }),
    );
  });
}

/** The plan distance between two places, metres. */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

interface ITrunk extends IAutoMovieVector3 {
  species: string;
  radius: number;
}
