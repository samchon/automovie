import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeOval,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelContext } from "../createModelContext";
import { MODEL_OVAL_SERVICE } from "./MODEL_OVAL_SERVICE";
import { formModelOval } from "./formModelOval";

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
      new Map(),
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
    assert.throws(() => lay(origin, { x: 1, y: 1, z: 0 }), /along X/);
  });
});

describe("formModelOval", () => {
  it("is a straight oval prism between flat ends", () => {
    const area: number = 16 * 0.13 * 0.18 * Math.sin(Math.PI / 16);
    const solid = formModelOval(TRUNK, 0.6);
    assert.ok(nclose(solid.volume, area * 0.6, 1e-12));
    assert.ok(vclose(solid.centroid, { x: 0, y: 0, z: 0 }, 1e-12));
  });

  it("nears a cylinder with two half ellipsoids from within", () => {
    const exact: number = Math.PI * 0.13 * 0.18 * (0.6 + (4 / 3) * 0.18);
    const { volume } = formModelOval({ ...TRUNK, start: 0.18, end: 0.18 }, 0.6);
    assert.ok(volume < exact && volume > 0.97 * exact);
  });

  it("refuses a flat section and a hollow dome", () => {
    assert.throws(() => formModelOval({ ...TRUNK, across: 0 }, 1), /no positive/);
    assert.throws(() => formModelOval({ ...TRUNK, end: -0.1 }, 1), /no length/);
    assert.throws(() => formModelOval({ ...TRUNK, sides: 2 }, 1), /half a circle/);
  });
});
