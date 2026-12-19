import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IModelContext } from "../IModelContext";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { placeModelAnchor } from "../placeModelAnchor";
import { placeModelMembers } from "../placeModelMembers";
import { completeModelSite } from "./completeModelSite";
import { placeModelSite } from "./placeModelSite";

type Declared = Omit<IAutoMovieModelSite, "id">;

const INCH: number = 0.0254;

function complete(
  parts: readonly IAutoMovieModelElement[],
  declared: Declared,
): Omit<IAutoMovieAffordance, "frame" | "rides"> {
  const site: IAutoMovieModelSite = { id: "site", ...declared };
  const context: IModelContext = situate(parts, site);
  return completeModelSite(context, site, placeModelAnchor(context, site.at));
}

function situate(
  parts: readonly IAutoMovieModelElement[],
  site: IAutoMovieModelSite,
): IModelContext {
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
    new ModelFormCache(),
  );
  placeModelMembers(context);
  assert.deepEqual(context.errors, []);
  return context;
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

  it("measures a slanted vent through the wall from the bore out", () => {
    const walls: IAutoMovieModelElement = {
      id: "walls",
      shape: {
        type: "loft",
        closed: true,
        outer: [
          { y: 0, radius: 0.5, segments: 8 },
          { y: 1, radius: 0.5, segments: 8 },
        ],
        inner: [
          { y: 0, radius: 0.4, segments: 8 },
          { y: 1, radius: 0.4, segments: 8 },
        ],
      },
    };
    const vent = (lean: number, through: string = "walls") =>
      complete([walls], {
        kind: "socket",
        at: { part: null, offset: { y: 0.5 }, turn: { x: 90 - lean } },
        depth: { through },
      }).depth!;
    // One wall only, though the line backward leaves through the other.
    const level: number = vent(0);
    assert.ok(level > 0 && level <= 0.1 + 1e-12);
    assert.ok(
      nclose(vent(30), level / Math.cos(Math.PI / 6), 1e-9),
      `${vent(30)}`,
    );
    // Straight up the bore it meets no wall.
    assert.throws(() => vent(90));
  });

  it("takes a size from the distance between two places", () => {
    const at: IAutoMovieModelSite["at"] = { part: "beam" };
    const { length } = complete(
      [{ id: "beam", shape: { type: "box", width: 3, height: 4, depth: 1 } }],
      {
        kind: "bar",
        at,
        length: {
          between: [
            { part: "beam", align: { x: "min", y: "min" } },
            { part: "beam", align: { x: "max", y: "max" } },
          ],
        },
      },
    );
    assert.ok(nclose(length!, 5, 1e-12));
  });

  it("runs a grip along one straight rod of a hoop", () => {
    const ring: IAutoMovieModelElement = {
      id: "ring",
      shape: {
        type: "torus",
        radius: 0.2,
        tube: 0.01,
        segments: 12,
        radii: "face",
      },
    };
    const grip = (declared: Partial<Declared>): number | undefined =>
      complete([ring], { kind: "bar", at: { part: "ring" }, ...declared })
        .length;
    // The side of a twelve-sided polygon about a circle of 0.2 m.
    const side: number = 2 * 0.2 * Math.tan(Math.PI / 12);
    assert.ok(nclose(grip({})!, side, 1e-12));
    assert.equal(grip({ length: 0.03 }), 0.03);
    assert.equal(grip({ kind: "hook" }), undefined);
  });

  it("takes a grip's length and width from the limb it lies on", () => {
    const square = (half: number) => [
      { x: -half, y: -half },
      { x: half, y: -half },
      { x: half, y: half },
      { x: -half, y: half },
    ];
    const frame: IAutoMovieModelElement = {
      id: "frame",
      shape: {
        type: "extrusion",
        outer: square(0.1),
        holes: [square(0.07)],
        depth: 0.04,
      },
    };
    const grip = (declared: Partial<Declared>) =>
      complete([frame], {
        kind: "handle",
        at: {
          part: "frame",
          limb: { hole: 0, side: "x-min", face: "z-max" },
        },
        ...declared,
      });
    const { length, aperture } = grip({});
    // As long as the opening, and 30 by 40 mm through: 140 mm round.
    assert.ok(nclose(length!, 0.14, 1e-12));
    assert.ok(nclose(Math.PI * aperture!, 0.14, 1e-12));
    assert.throws(() => grip({ grip: "precision" }), /aperture/);
    assert.equal(grip({ grip: "precision", aperture: 0.03 }).aperture, 0.03);
    const stated = grip({ length: 0.09, aperture: 0.03 });
    assert.equal(stated.length, 0.09);
    assert.equal(stated.aperture, 0.03);
  });

  it("stretches a string from its bridge to its nut", () => {
    const body: IAutoMovieModelElement = {
      id: "body",
      shape: { type: "box", width: 0.1, height: 0.02, depth: 0.1 },
    };
    const site: IAutoMovieModelSite = {
      id: "string",
      kind: "bar",
      at: { part: null, offset: { x: 0.1, y: 0.2 } },
      to: { part: null, offset: { x: 0.4, y: 0.6 } },
    };
    const context: IModelContext = situate([body], site);
    const { frame, span } = placeModelSite(context, site);
    assert.ok(nclose(span!, 0.5, 1e-12));
    assert.equal(completeModelSite(context, site, frame, span).length, span);
    assert.ok(vclose(frame.position, { x: 0.25, y: 0.4, z: 0 }, 1e-12));
    const axis = (name: "x" | "y"): IAutoMovieVector3 =>
      rotateVector(frame.rotation, { x: 0, y: 0, z: 0, [name]: 1 });
    assert.ok(vclose(axis("x"), { x: 0.6, y: 0.8, z: 0 }, 1e-12));
    // Still facing up, as square to the string as up can be.
    assert.ok(vclose(axis("y"), { x: -0.8, y: 0.6, z: 0 }, 1e-12));
    assert.throws(() =>
      placeModelSite(context, { at: site.at, to: site.at }),
    );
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

  it("covers what the rails on a deck leave free about its middle", () => {
    const deck: IAutoMovieModelElement = {
      id: "deck",
      shape: { type: "box", width: 1, height: 0.1, depth: 2 },
    };
    const rail: IAutoMovieModelElement = {
      id: "rail",
      shape: {
        type: "strut",
        radius: 0.05,
        from: { part: "deck", offset: { x: 0.4, y: 0.1, z: -1 } },
        to: { part: "deck", offset: { x: 0.4, y: 0.1, z: 1 } },
      },
    };
    const on = (kind: "surface" | "stack-top", clear: string[]) =>
      complete([deck, rail], {
        kind,
        at: { part: "deck", align: { y: "max" } },
        cover: { clear },
      });
    const whole = on("surface", []);
    assert.ok(nclose(whole.width!, 1, 1e-9));
    assert.ok(nclose(whole.depth!, 2, 1e-9));
    const free = on("surface", ["rail"]);
    assert.ok(nclose(free.width!, 0.7, 1e-9));
    assert.ok(nclose(free.depth!, 2, 1e-9));
    const { extent, width } = on("stack-top", ["rail"]);
    assert.equal(width, undefined);
    assert.equal(extent!.length, 4);
    for (const { x, z } of extent!) {
      assert.ok(nclose(Math.abs(x), 0.35, 1e-9));
      assert.ok(nclose(Math.abs(z), 1, 1e-9));
    }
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
