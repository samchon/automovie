import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapePlate,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { MODEL_PLATE_SERVICE } from "./MODEL_PLATE_SERVICE";

const FOOT: IAutoMovieVector3 = { x: 0.2, y: 0, z: -1 };
const HEAD: IAutoMovieVector3 = { x: 0.2, y: 3, z: 3 };

function lay(
  lies: IAutoMovieModelShapePlate["lies"],
  from: IAutoMovieVector3 = FOOT,
  to: IAutoMovieVector3 = HEAD,
  across?: IAutoMovieVector3,
): IModelLaidService.ILaid {
  return MODEL_PLATE_SERVICE.lay(
    createModelContext(
      {
        name: "ramp",
        dimensions: {
          family: "ramp",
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
    {
      type: "plate",
      width: 1.2,
      thickness: 0.1,
      from: { part: null, offset: from },
      to: { part: null, offset: to },
      lies,
      ...(across === undefined ? {} : { across }),
    },
  );
}

/** A point of the board, by shares of its half sizes, in the model. */
function corner(
  { frame }: IModelLaidService.ILaid,
  x: number,
  y: number,
  z: number,
): IAutoMovieVector3 {
  return prepareCompose(frame)({
    position: { x: x * 0.6, y: y * 0.05, z: z * 2.5 },
    rotation: MODEL_ORIGIN.rotation,
  }).position;
}

describe("MODEL_PLATE_SERVICE", () => {
  it("puts its upper face on the line when it lies below", () => {
    const ramp = lay("below");
    assert.ok(nclose(ramp.form.solids[0]!.volume, 1.2 * 0.1 * 5, 1e-12));
    assert.ok(vclose(corner(ramp, 0, 1, -1), FOOT, 1e-12));
    assert.ok(vclose(corner(ramp, 0, 1, 1), HEAD, 1e-12));
    assert.ok(corner(ramp, 0, -1, 0).y < corner(ramp, 0, 1, 0).y);
  });

  it("puts its lower face on the line when it lies above", () => {
    const shelf = lay("above");
    assert.ok(vclose(corner(shelf, 0, -1, -1), FOOT, 1e-12));
    assert.ok(vclose(corner(shelf, 0, -1, 1), HEAD, 1e-12));
  });

  it("stays level across", () => {
    const ramp = lay("below");
    assert.ok(vclose(corner(ramp, 1, 1, -1), { ...FOOT, x: 0.8 }, 1e-12));
  });

  it("refuses a run along X", () => {
    assert.throws(
      () => lay("above", FOOT, { ...FOOT, x: 2 }),
      /runs along the direction its width would lie along/,
    );
  });

  it("stands on its edge along X with its width stated upright", () => {
    // A cell front's flat bar from x = -2.3 to 2.7 at a height of 1 m, its width
    // up and its thickness toward the front, as build123d's Plane takes x_dir.
    const left: IAutoMovieVector3 = { x: -2.3, y: 1, z: 0 };
    const right: IAutoMovieVector3 = { x: 2.7, y: 1, z: 0 };
    const flat = lay("above", left, right, { x: 0, y: 2, z: 0 });
    assert.ok(nclose(flat.form.solids[0]!.volume, 1.2 * 0.1 * 5, 1e-12));
    assert.ok(vclose(corner(flat, 0, -1, -1), left, 1e-12));
    assert.ok(vclose(corner(flat, 0, -1, 1), right, 1e-12));
    assert.ok(vclose(corner(flat, 1, -1, -1), { ...left, y: 1.6 }, 1e-12));
    assert.ok(vclose(corner(flat, 0, 1, -1), { ...left, z: 0.1 }, 1e-12));
    assert.throws(
      () => lay("above", left, { ...left, y: 2 }, { x: 0, y: 1, z: 0 }),
      /runs along the direction its width would lie along/,
    );
  });
});
