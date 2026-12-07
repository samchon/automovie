import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { ITrackedLink } from "./ITrackedLink";
import { prepareTrackedShoe } from "./prepareTrackedShoe";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };

function transform(x: number, y: number, z: number): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation: identity, scale: unit };
}

describe("prepareTrackedShoe", () => {
  const path: readonly IAutoMovieVector3[] = [
    { x: 0.5, y: 0, z: -0.5 },
    { x: 0.5, y: 0.6, z: 0.8 },
    { x: 0.5, y: 0, z: 1.0 },
  ];
  const origin = transform(0.5, 0, 0);

  function buildLinks(
    axisB: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.8 },
    maxLimit: number = 3,
    chassisFixed: boolean = true,
  ): Map<string, ITrackedLink<string>> {
    const bones: IAutoMovieArticulatedRig.IBone[] = [
      {
        bone: "chassis",
        parent: null,
        rest: transform(0, 0, 0),
        joint: chassisFixed
          ? { type: "fixed" }
          : { type: "continuous", axis: { x: 0, y: 1, z: 0 } },
      },
      {
        bone: "slideB",
        parent: "chassis",
        rest: transform(0, 0, 0),
        joint: {
          type: "prismatic",
          axis: axisB,
          limit: { type: "range", min: -maxLimit, max: maxLimit },
        },
      },
      {
        bone: "slideA",
        parent: "slideB",
        rest: transform(0, 0, 0),
        joint: {
          type: "prismatic",
          axis: { x: 0, y: 1, z: 0 },
          limit: { type: "range", min: -maxLimit, max: maxLimit },
        },
      },
      {
        bone: "shoe0",
        parent: "slideA",
        rest: origin,
        joint: { type: "continuous", axis: { x: -1, y: 0, z: 0 } },
      },
    ];
    return new Map(bones.map((bone) => [bone.bone, { bone, rest: bone.rest }]));
  }

  test("solves skewed YZ slide axes by Cramer's rule and signs the hinge travel by the shoe axis", () => {
    const driven = new Set<string>();
    const prepared = prepareTrackedShoe({
      shoe: "shoe0",
      field: "belts[0].shoes[0]",
      path,
      origin,
      links: buildLinks(),
      driven,
    });
    assert.ok(!("success" in prepared));
    assert.deepEqual([...driven].sort(), ["shoe0", "slideA", "slideB"]);

    // Target delta = (0, 0.9, 0.4). With u = (0, 1, 0) and v = (0, 0.6, 0.8),
    // da * u + db * v = (0, da + 0.6*db, 0.8*db) => db = 0.5, da = 0.6.
    const pitched: IAutoMovieTransform = {
      translation: { x: 0.5, y: 0.9, z: 0.4 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
      scale: unit,
    };
    const travels: Partial<Record<string, number>> = {};
    prepared.write(pitched, travels);
    assert.ok(nclose(travels.slideA!, 0.6, 1e-12));
    assert.ok(nclose(travels.slideB!, 0.5, 1e-12));
    assert.ok(nclose(travels.shoe0!, -90, 1e-9));
  });

  test("refuses reused driven links, non-fixed ancestors, collinear slides, off-station origins, and short slide limits", () => {
    const alreadyDriven = new Set<string>(["slideA"]);
    const reused = prepareTrackedShoe({
      shoe: "shoe0",
      field: "shoe",
      path,
      origin,
      links: buildLinks(),
      driven: alreadyDriven,
    });
    assert.ok("success" in reused && !reused.success);

    const unfixed = prepareTrackedShoe({
      shoe: "shoe0",
      field: "shoe",
      path,
      origin,
      links: buildLinks({ x: 0, y: 0, z: 1 }, 3, false),
      driven: new Set<string>(),
    });
    assert.ok("success" in unfixed && !unfixed.success);

    const collinear = prepareTrackedShoe({
      shoe: "shoe0",
      field: "shoe",
      path,
      origin,
      links: buildLinks({ x: 0, y: 1, z: 0 }),
      driven: new Set<string>(),
    });
    assert.ok("success" in collinear && !collinear.success);

    const offStation = prepareTrackedShoe({
      shoe: "shoe0",
      field: "shoe",
      path,
      origin: transform(0.5, 0.1, 0),
      links: buildLinks(),
      driven: new Set<string>(),
    });
    assert.ok("success" in offStation && !offStation.success);

    const shortRange = prepareTrackedShoe({
      shoe: "shoe0",
      field: "shoe",
      path,
      origin,
      links: buildLinks({ x: 0, y: 0, z: 1 }, 0.5),
      driven: new Set<string>(),
    });
    assert.ok("success" in shortRange && !shortRange.success);
  });
});
