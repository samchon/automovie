import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieExplicitInstanceTransform, IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieRenderSceneLayout } from "@automovie/render";
import * as THREE from "three";
import { assert, describe, test } from "vitest";

import { WOOD_STUDY } from "./data/WOOD_STUDY";
import { prepareWoodStudy } from "./prepareWoodStudy";
import type { IWoodStudy } from "./structures/IWoodStudy";

/** The wood on a quarter of its area with a quarter of its trees, from another seed. */
const GROVE: IWoodStudy = {
  ...WOOD_STUDY,
  id: "grove",
  seed: 7,
  terrain: {
    ...WOOD_STUDY.terrain,
    plantings: WOOD_STUDY.terrain.plantings!.map((planting) => ({
      ...planting,
      count: 25,
      area: {
        type: "polygon" as const,
        vertices: [{ x: 130, z: 120 }, { x: 190, z: 120 }, { x: 190, z: 180 }, { x: 130, z: 180 }],
      },
    })),
  },
};

describe.each([WOOD_STUDY, GROVE])("prepareWoodStudy of $id", (study: IWoodStudy): void => {
  const placed: prepareWoodStudy.IPlaced = prepareWoodStudy(study);
  const trunks: readonly ITrunk[] = readTrunks(placed);

  test("finds nothing wrong with the study", (): void => {
    assert.deepEqual(placed.errors, []);
  });

  test("builds twice to equal data", (): void => {
    const again: prepareWoodStudy.IPlaced = prepareWoodStudy(study);
    assert.deepEqual(read(again), read(placed));
  });

  test("plants as many trees as asked for, of every species, standing on the ground", (): void => {
    const plantings = study.terrain.plantings!;
    assert.strictEqual(trunks.length, plantings.reduce((sum, { count }) => sum + count!, 0));
    assert.strictEqual(
      new Set(trunks.map(({ species }: ITrunk): string => species)).size,
      plantings.reduce((sum, { species }) => sum + species.length, 0),
    );
    for (const { x, y, z } of [...trunks, ...placed.plants.map(({ transform }) => transform.translation), placed.figure])
      assert.closeTo(y, placed.heightAt(x, z), 1e-9);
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

  test("stops an approaching camera at its height and its distance from the nearest trunk", (): void => {
    for (const [name, { position }] of Object.entries(study.views)) {
      if (!("distance" in position)) continue;
      const eye: IAutoMovieVector3 = placed.views[name]!.position;
      assert.closeTo(eye.y - placed.heightAt(eye.x, eye.z), position.height, 1e-9, name);
      assert.closeTo(Math.min(...trunks.map((trunk: ITrunk): number => distance(trunk, eye))), position.distance, 1e-9, name);
    }
  });

  // The places that only the one wood was laid out for.
  test.runIf(study === WOOD_STUDY)("stands the adult beside the nearest trunk and the inner camera at eye height, clear of the trunks", (): void => {
    const gap = (place: IAutoMovieVector3): number =>
      Math.min(...trunks.map((trunk: ITrunk): number => distance(trunk, place) - trunk.radius));
    // Half a stock adult's shoulder breadth is under 0.3 m; arm's length is under 1 m.
    assert.isAbove(gap(placed.figure), 0.3);
    assert.isBelow(gap(placed.figure), 1);
    const inside: IAutoMovieVector3 = placed.views["wood/inside"]!.position;
    assert.closeTo(inside.y - placed.heightAt(inside.x, inside.z), 1.6, 0.02, "inside");
    assert.isAbove(gap(inside), 1);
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
