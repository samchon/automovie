import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeOval,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { MODEL_OVAL_SERVICE } from "./MODEL_OVAL_SERVICE";
import { formModelOval } from "./formModelOval";
import { sizeModelOval } from "./sizeModelOval";
import { stationModelOval } from "./stationModelOval";

const TRUNK = { across: 0.13, along: 0.18, sides: 32, latitudes: 4 } as const;

function at(offset: IAutoMovieVector3): IAutoMovieModelAnchor {
  return { part: null, offset };
}

function lay(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  more: Partial<IAutoMovieModelShapeOval> = {},
): IModelLaidService.ILaid {
  return MODEL_OVAL_SERVICE.lay(
    createModelContext(
      {
        name: "dog",
        dimensions: {
          family: "dog",
          values: {},
          choices: {},
          bands: {},
          figures: {},
          units: {},
        },
        parts: [],
        connections: [],
        physics: null,
      },
      new ModelFormCache(),
    ),
    undefined as unknown as IModelMember,
    { type: "oval", ...TRUNK, from: at(from), to: at(to), ...more },
  );
}

/** The farthest an oval reaches along a direction of the model. */
function reach(
  { form, frame }: IModelLaidService.ILaid,
  along: IAutoMovieVector3,
): number {
  return Math.max(
    ...form.solids[0]!.cell!.points.map((position): number => {
      const point: IAutoMovieVector3 = prepareCompose(frame)({
        position,
        rotation: MODEL_ORIGIN.rotation,
      }).position;
      return point.x * along.x + point.y * along.y + point.z * along.z;
    }),
  );
}

describe("MODEL_OVAL_SERVICE", () => {
  it("lies between its ends with its flanks level and a dome beyond each", () => {
    const trunk = lay({ x: 0, y: 0.5, z: -0.3 }, { x: 0, y: 0.5, z: 0.3 }, {
      start: 0.18,
      end: 0.1,
    });
    assert.ok(nclose(reach(trunk, { x: 1, y: 0, z: 0 }), 0.13, 1e-12));
    assert.ok(nclose(reach(trunk, { x: -1, y: 0, z: 0 }), 0.13, 1e-12));
    assert.ok(nclose(reach(trunk, { x: 0, y: 1, z: 0 }), 0.68, 1e-12));
    assert.ok(nclose(reach(trunk, { x: 0, y: -1, z: 0 }), -0.32, 1e-12));
    assert.ok(nclose(reach(trunk, { x: 0, y: 0, z: 1 }), 0.4, 1e-12));
    assert.ok(nclose(reach(trunk, { x: 0, y: 0, z: -1 }), 0.48, 1e-12));
  });

  it("keeps its X in the plane of the model's X and the line it runs along", () => {
    const { frame } = lay({ x: 0, y: 0, z: 0 }, { x: 0.3, y: 0.4, z: 0 });
    const axis = (position: IAutoMovieVector3): IAutoMovieVector3 => {
      const point = prepareCompose(frame)({
        position,
        rotation: MODEL_ORIGIN.rotation,
      }).position;
      return {
        x: point.x - frame.position.x,
        y: point.y - frame.position.y,
        z: point.z - frame.position.z,
      };
    };
    assert.ok(vclose(axis({ x: 0, y: 1, z: 0 }), { x: 0.6, y: 0.8, z: 0 }, 1e-12));
    assert.ok(vclose(axis({ x: 1, y: 0, z: 0 }), { x: 0.8, y: -0.6, z: 0 }, 1e-12));
  });

  it("refuses ends that meet and a run along X", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.throws(() => lay(origin, origin), /0 m apart/);
    assert.throws(
      () => lay(origin, { x: 1, y: 1, z: 0 }),
      /runs along the direction its width would lie along/,
    );
  });
});

describe("formModelOval", () => {
  it("is a straight oval prism between flat ends", () => {
    const area: number = 16 * 0.13 * 0.18 * Math.sin(Math.PI / 16);
    const solid = formModelOval(TRUNK, TRUNK, 0.6);
    assert.ok(nclose(solid.volume, area * 0.6, 1e-12));
    assert.ok(vclose(solid.centroid, { x: 0, y: 0, z: 0 }, 1e-12));
  });

  it("nears a cylinder with two half ellipsoids from within", () => {
    const exact: number = Math.PI * 0.13 * 0.18 * (0.6 + (4 / 3) * 0.18);
    const { volume } = formModelOval(
      { ...TRUNK, start: 0.18, end: 0.18 },
      TRUNK,
      0.6,
    );
    assert.ok(volume < exact && volume > 0.97 * exact);
  });

  it("takes a dome by its share of the length", () => {
    assert.deepEqual(
      formModelOval({ ...TRUNK, start: { share: 0.25 } }, TRUNK, 0.6),
      formModelOval({ ...TRUNK, start: 0.15 }, TRUNK, 0.6),
    );
  });

  it("refuses a hollow dome and two sides", () => {
    for (const end of [-0.1, { share: -0.1 }, { share: NaN }])
      assert.throws(() => formModelOval({ ...TRUNK, end }, TRUNK, 1), /no length/);
    assert.throws(
      () => formModelOval({ ...TRUNK, sides: 2 }, TRUNK, 1),
      /half a circle/,
    );
  });
});

describe("sizeModelOval", () => {
  it("takes a circle from its girth and keeps the ratio of an oval", () => {
    const round = sizeModelOval({ perimeter: 2 * Math.PI * 0.3, ratio: 1 });
    assert.ok(nclose(round.across, 0.3, 1e-12) && nclose(round.along, 0.3, 1e-12));
    const oval = sizeModelOval({ perimeter: 1, ratio: 0.5 });
    assert.ok(nclose(oval.across / oval.along, 0.5, 1e-12));
    // The sides of a fine polygon on the ellipse measure the same girth.
    const at = (i: number): IAutoMovieVector3 => ({
      x: oval.across * Math.cos((i * Math.PI) / 5000),
      y: 0,
      z: oval.along * Math.sin((i * Math.PI) / 5000),
    });
    let girth: number = 0;
    for (let i: number = 0; i < 10_000; ++i)
      girth += Math.hypot(at(i + 1).x - at(i).x, at(i + 1).z - at(i).z);
    assert.ok(nclose(girth, 1, 1e-4));
  });

  it("refuses both pairs, half a pair and a flat section", () => {
    for (const section of [
      {},
      { across: 1 },
      { across: 1, ratio: 1 },
      { across: 1, along: 1, perimeter: 1, ratio: 1 },
      { across: 1, along: 1, ratio: 1 },
      { across: 0, along: 1 },
      { perimeter: 1, ratio: -1 },
    ])
      assert.throws(() => sizeModelOval(section));
  });
});

describe("stationModelOval", () => {
  const size = { across: 3, along: 4 };

  it("lies on the axis without an angle", () => {
    const { position } = stationModelOval(size, 2, { at: 0.75 });
    assert.ok(vclose(position, { x: 0, y: 0.5, z: 0 }, 1e-12));
  });

  it("looks out of the surface and along the bar", () => {
    for (const angle of [0, 37, 90, 200, 300]) {
      const { position, rotation } = stationModelOval(size, 2, { at: 1, angle });
      const { x, y, z } = position;
      assert.ok(nclose((x / 3) ** 2 + (z / 4) ** 2, 1, 1e-12));
      assert.equal(y, 1);
      const along = rotateVector(rotation, { x: 1, y: 0, z: 0 });
      assert.ok(vclose(along, { x: 0, y: 1, z: 0 }, 1e-12));
      // The normal is the gradient of the ellipse's own equation.
      const out = rotateVector(rotation, { x: 0, y: 1, z: 0 });
      const slope: number = Math.hypot(x / 9, z / 16);
      assert.ok(
        vclose(out, { x: x / 9 / slope, y: 0, z: z / 16 / slope }, 1e-12),
      );
    }
  });

  it("refuses a place off the bar and an angle that is no number", () => {
    assert.throws(() => stationModelOval(size, 2, { at: 1.5, angle: 0 }));
    assert.throws(() => stationModelOval(size, 2, { at: 0, angle: NaN }));
  });
});
