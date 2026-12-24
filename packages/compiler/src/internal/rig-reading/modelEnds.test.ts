import { nclose } from "@automovie/config";
import type { IAutoMovieEffector, IAutoMovieModelProducts, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { modelEnds } from "./modelEnds";
import { modelTree } from "./modelTree";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const lift = (y: number) => ({ translation: { x: 0, y, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } });
const across = { x: 1, y: 0, z: 0 };

/** A strut of two bars that stands upright on a base plate 0.2 m wide and 0.4 m deep. */
function strut(effector: Partial<IAutoMovieEffector>): IModelSource {
  const joint = (id: string, parent: string | null, y: number): IAutoMovieModelProducts.IJoint => ({
    id, parent, kind: "hinge", rest: lift(y), parts: [], axes: [{ channel: "travel", direction: across, unit: "deg", range: [-90, 90] }],
  });
  const limit = { type: "range", min: -90, max: 90 } as const;
  return modelSource({
    joints: [joint("upper", null, 2), joint("lower", "upper", -1)],
    entity: {
      id: "strut", profile: null, bodies: [], sites: [], slots: [],
      rig: { id: "strut", bones: [
        { bone: "head", parent: null, rest: lift(0), joint: { type: "fixed" } },
        { bone: "upper", parent: "head", rest: lift(2), joint: { type: "revolute", axis: across, limit } },
        { bone: "lower", parent: "upper", rest: lift(-1), joint: { type: "revolute", axis: across, limit } },
      ] },
      effectors: [{
        id: "pad", kind: "tool", link: "lower", contact: { position: { x: 0, y: -1, z: 0 }, rotation: upright },
        chain: ["upper", "lower"], swingFold: { link: "lower", direction: 1 }, ...effector,
      }],
    },
  });
}

const links: readonly IAutoMovieRigLink[] = ["head", "upper", "lower"].map((id) => ({
  id, mass: null, solids: id !== "lower" ? [] : [{
    kind: "box", id: "shoe", material: "rubber", halfExtents: { x: 0.1, y: 0.5, z: 0.2 },
    transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: upright },
  }],
}));

describe("The ends of a model", (): void => {
  test("an effector is a site on the face of its link and the end of its chain", (): void => {
    const source = strut({});
    const report: IRigFinding[] = [];
    const { sites, ends } = modelEnds(source, modelTree(source), links, new Set(), report);
    assert.deepEqual(report, []);
    const [site] = sites;
    assert.ok(site?.surface.type === "patch");
    assert.equal(site.material, "rubber");
    assert.equal(site.surface.outline.length, 4);
    for (const { x, z } of site.surface.outline) assert.ok(nclose(Math.abs(x), 0.1, 1e-12) && nclose(Math.abs(z), 0.2, 1e-12));
    assert.deepEqual(ends.map(({ id, from, site: on }) => [id, from, on]), [["pad", "head", "pad"]]);
  });

  test("the chain bends away from where the fold carries its end", (): void => {
    for (const direction of [1, -1] as const) {
      const source = strut({ swingFold: { link: "lower", direction } });
      const bend = modelEnds(source, modelTree(source), links, new Set(), []).ends[0]!.bend;
      assert.ok(bend?.type === "travel");
      assert.equal(bend.joint, "lower");
      // A positive turn about X carries a point below the joint to -Z, so the joint goes to +Z.
      assert.ok(nclose(bend.direction.z, direction, 1e-12) && nclose(bend.direction.y, 0, 1e-12));
    }
  });

  test("a name that is taken gets a mark, and an effector without a chain is no end and is told", (): void => {
    const source = strut({ chain: [] });
    const report: IRigFinding[] = [];
    const { sites, ends } = modelEnds(source, modelTree(source), links, new Set(["pad"]), report);
    assert.deepEqual(report.map(({ severity, value }) => [severity, value]), [["warning", "pad"]]);
    assert.deepEqual(sites.map((site) => site.id), ["pad#contact"]);
    assert.deepEqual(ends, []);
  });
});
