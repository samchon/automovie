import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapePath,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelRod } from "./createModelRod";
import { formModelPath } from "./formModelPath";

/** Where a bar's axis ends, low end first. */
function ends(solid: IModelSolid): IAutoMovieVector3[] {
  const { shape } = solid.geometry as { shape: { height: number } };
  return [-0.5, 0.5].map(
    (share): IAutoMovieVector3 =>
      prepareCompose(solid.local)({
        position: { x: 0, y: share * shape.height, z: 0 },
        rotation: MODEL_ORIGIN.rotation,
      }).position,
  );
}

const CORNERS: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 2 },
  { x: 0, y: -3, z: 2 },
  { x: 4, y: -3, z: 2 },
];

function path(more: Partial<IAutoMovieModelShapePath> = {}): IModelSolid[] {
  return formModelPath({ type: "path", points: CORNERS, radius: 0.1, ...more });
}

describe("formModelPath", () => {
  it("lays a bar from each point to the next, +Y along it", () => {
    const bars: IModelSolid[] = path();
    assert.equal(bars.length, 3);
    bars.forEach((bar, i): void => {
      const [low, high] = ends(bar);
      assert.ok(vclose(low!, CORNERS[i]!, 1e-12));
      assert.ok(vclose(high!, CORNERS[i + 1]!, 1e-12));
    });
    assert.ok(nclose(bars[1]!.volume, Math.PI * 0.01 * 3, 1e-12));
  });

  it("joins the last point to the first when closed", () => {
    const bars: IModelSolid[] = path({ closed: true });
    assert.equal(bars.length, 4);
    const [low, high] = ends(bars[3]!);
    assert.ok(vclose(low!, CORNERS[3]!, 1e-12));
    assert.ok(vclose(high!, CORNERS[0]!, 1e-12));
  });

  it("takes an arc's corners among its points, in its own plane of X and Y", () => {
    const bars: IModelSolid[] = path({
      points: [
        { x: 1, y: -2, z: 0 },
        { center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 0, to: 180, segments: 2 },
        { x: -1, y: -2, z: 0 },
      ],
    });
    assert.equal(bars.length, 4);
    assert.ok(vclose(ends(bars[1]!)[1]!, { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(vclose(ends(bars[3]!)[0]!, { x: -1, y: 0, z: 0 }, 1e-12));
  });

  it("refuses too few points and neighbours that meet", () => {
    assert.throws(() => path({ points: CORNERS.slice(0, 1) }), /no open path/);
    assert.throws(
      () => path({ points: CORNERS.slice(0, 2), closed: true }),
      /no closed path/,
    );
    assert.throws(
      () => path({ points: [CORNERS[0]!, CORNERS[0]!] }),
      /0 m apart/,
    );
    assert.throws(() => path({ points: [{ part: "a" }, CORNERS[0]!] }), /not placed/);
    assert.throws(() => path({ radius: 0 }), /radius of 0/);
  });
});

describe("createModelRod", () => {
  it("weighs a round, a rounded and a rectangular bar by their sections", () => {
    const disc: number = Math.PI * 0.04;
    assert.ok(nclose(createModelRod({ radius: 0.2 }, 3).volume, disc * 3, 1e-12));
    assert.ok(
      nclose(
        createModelRod({ radius: 0.2, round: true }, 3).volume,
        disc * 3 + (4 / 3) * Math.PI * 0.008,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        createModelRod({ section: { width: 0.2, depth: 0.5 } }, 3).volume,
        0.3,
        1e-12,
      ),
    );
  });

  it("refuses no section, two of them and a rounded box", () => {
    const section = { width: 1, depth: 1 };
    assert.throws(() => createModelRod({}, 1), /one of radius and section/);
    assert.throws(() => createModelRod({ radius: 1, section }, 1), /one of/);
    assert.throws(() => createModelRod({ section, round: true }, 1), /round ends/);
  });
});
