import { nclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelContext } from "../IModelContext";
import { createModelContext } from "../createModelContext";
import { placeModelAnchor } from "../placeModelAnchor";
import { placeModelMembers } from "../placeModelMembers";
import { completeModelSite } from "./completeModelSite";

type Declared = Omit<IAutoMovieModelSite, "id">;

const INCH: number = 0.0254;

function complete(
  parts: readonly IAutoMovieModelElement[],
  declared: Declared,
): Omit<IAutoMovieAffordance, "frame" | "rides"> {
  const site: IAutoMovieModelSite = { id: "site", ...declared };
  const context: IModelContext = createModelContext(
    {
      name: "sited",
      dimensions: {
        family: "sited",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [...parts],
      sites: [site],
      physics: null,
    },
    new Map(),
  );
  placeModelMembers(context);
  assert.deepEqual(context.errors, []);
  return completeModelSite(context, site, placeModelAnchor(context, site.at));
}

/** A round branch that leaves the trunk's face at x = 1, level, 4 m long. */
function branch(radius: number): IAutoMovieModelElement {
  return {
    id: "branch",
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x: 1 } },
      to: { part: null, offset: { x: 5 } },
    },
  };
}

function load(radius: number, out: number, rupture: number = 50e6): number {
  return complete([branch(radius)], {
    kind: "seat",
    materialPart: "branch",
    at: { part: null, offset: { x: 1 + out, y: radius } },
    bears: { rupture, root: { part: null, offset: { x: 1 } } },
  }).load!;
}

describe("completeModelSite", () => {
  it("loads a bar until the stress at its root's surface is its strength", () => {
    const radius: number = 0.05;
    const force: number = load(radius, 2);
    // Bending stress: moment times radius over the second moment of area.
    const stress: number = (force * 2 * radius) / ((Math.PI * radius ** 4) / 4);
    assert.ok(nclose(stress / 50e6, 1, 1e-12));
    assert.ok(nclose(load(2 * radius, 2) / force, 8, 1e-12));
    assert.ok(nclose(load(radius, 4) / force, 0.5, 1e-12));
  });

  it("refuses a load no bar can be read for", () => {
    assert.throws(() => load(0.05, 0));
    assert.throws(() => load(0.05, 2, 0));
    assert.throws(() => load(0.05, 2, Infinity));
    const beam: IAutoMovieModelElement = {
      id: "beam",
      shape: { type: "box", width: 4, height: 0.1, depth: 0.1 },
    };
    assert.throws(() =>
      complete([beam], {
        kind: "bar",
        at: { part: "beam" },
        bears: { rupture: 1, root: { part: "beam", align: { x: "min" } } },
      }),
    );
  });

  it("reads the sizes of a leaning bar along the site's own axes", () => {
    const rail: IAutoMovieModelElement = {
      id: "rail",
      shape: {
        type: "strut",
        radius: 0.02,
        from: { part: null },
        to: { part: null, offset: { x: 3, y: 4 } },
      },
    };
    const { length, aperture, radius } = complete([rail], {
      kind: "bar",
      at: {
        part: "rail",
        axes: "model",
        facing: { along: "y", out: { x: 0, y: 1, z: 0 } },
      },
      length: { part: "rail" },
      aperture: { part: "rail" },
      radius: { part: "rail" },
    });
    assert.ok(nclose(length!, 5, 1e-12));
    assert.ok(nclose(aperture!, 0.04, 1e-12));
    assert.ok(nclose(radius!, 0.02, 1e-12));
  });

  it("outlines a surface by the face it lies on, and refuses one off it", () => {
    const sign: IAutoMovieModelElement = {
      id: "sign",
      shape: {
        type: "extrusion",
        outer: [
          { x: 2, y: -1 },
          { x: 2, y: 1 },
          { x: 0, y: 3 },
          { x: -2, y: 1 },
          { x: -2, y: -1 },
        ],
        depth: 0.1,
      },
    };
    const at: IAutoMovieModelSite["at"] = {
      part: "sign",
      align: { z: "max" },
      facing: { out: { x: 0, y: 0, z: 1 } },
    };
    const { outline, width, depth } = complete([sign], {
      kind: "surface",
      at,
      outline: "face",
    });
    assert.equal(outline!.length, 5);
    assert.ok(nclose(width!, 4, 1e-9));
    assert.ok(nclose(depth!, 6, 1e-9));
    // A viewer in front sees the point on top, toward local -Z.
    assert.ok(nclose(Math.min(...outline!.map(({ z }) => z)), -3, 1e-9));
    assert.throws(() =>
      complete([sign], {
        kind: "surface",
        at: { ...at, offset: { z: 0.01 } },
        outline: "face",
      }),
    );
  });

  it("opens a cuff up to the inclined post behind it", () => {
    // A forearm crutch: the post leans back 60 mm over 9 in to the cuff's
    // height, so its 11 mm radius reaches 11 mm over the cosine of the lean.
    const post: IAutoMovieModelElement = {
      id: "post",
      shape: {
        type: "strut",
        radius: 0.011,
        from: { part: null },
        to: { part: null, offset: { y: 9 * INCH, z: -0.06 } },
      },
    };
    const { radius } = complete([post], {
      kind: "circular-aperture",
      at: { part: null, offset: { y: 9 * INCH, z: -0.004 } },
    });
    const lean: number = Math.atan2(0.06, 9 * INCH);
    assert.ok(nclose(radius!, 0.056 - 0.011 / Math.cos(lean), 1e-12));
  });

  it("refuses an opening that a part covers or none bounds", () => {
    const plug: IAutoMovieModelElement = {
      id: "plug",
      shape: { type: "sphere", radius: 0.1 },
    };
    for (const y of [0, 1])
      assert.throws(() =>
        complete([plug], {
          kind: "circular-aperture",
          at: { part: null, offset: { y } },
        }),
      );
  });
});
