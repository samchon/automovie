import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieRigAxis,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { modelWheels } from "./modelWheels";

const upright = { x: 0, y: 0, z: 0, w: 1 };

/** Two wheels on each side, whose axes point along X and which are 0.2 m wide. */
const radii = { frontLeft: 0.3, rearLeft: 0.5, frontRight: 0.3, rearRight: 0.5 };
const joints = Object.keys(radii).map((id): IAutoMovieModelProducts.IJoint => ({
  id, kind: "hinge", parent: null, parts: [id],
  rest: {
    translation: { x: id.endsWith("Left") ? 1 : -1, y: 0.5, z: id.startsWith("front") ? 1 : -1 },
    rotation: upright, scale: { x: 1, y: 1, z: 1 },
  },
  axes: [{ channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "deg", range: null }],
}));
const links = (solids: boolean): readonly IAutoMovieRigLink[] => ["root", ...Object.keys(radii)].map((id) => ({
  id, mass: null, solids: !solids || id === "root" ? [] : [{
    kind: "box", id, material: "rubber", halfExtents: { x: 0.1, y: 0.2, z: 0.2 },
    transform: { position: { x: 0.05, y: 0, z: 0 }, rotation: upright },
  }],
}));
const affordances: readonly IAutoMovieModelPlace[] = joints.map(({ id, rest }) => ({
  id, kind: "hinge", frame: rest, extent: null, rollingRadius: radii[id as keyof typeof radii],
}));

describe("The wheels of a model", (): void => {
  const tree = AutoMovieGeometryRigReadingOperations.modelTree({ joints, entity: null });

  test("only the last turning axis fixed in the link can carry its tread", (): void => {
    const slide: IAutoMovieRigAxis = {
      id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0,
    };
    const turn: IAutoMovieRigAxis = {
      id: "spin", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0,
    };
    const motions: IAutoMovieRigAxis[][] = [[slide], [turn, slide], [slide, turn], []];
    const actual: IModelTree = AutoMovieGeometryRigReadingOperations.modelTree({
      entity: null,
      joints: joints.map((joint: IAutoMovieModelProducts.IJoint, i: number): IAutoMovieModelProducts.IJoint => ({
        ...joint, motion: { type: "axes", axes: motions[i]! },
      })),
    });
    const bare: readonly IAutoMovieRigLink[] = links(true);
    const report: IRigFinding[] = [];
    const made: ReturnType<typeof modelWheels> = modelWheels({ affordances }, actual, bare, report);
    assert.deepEqual(made.sites.map(({ id }: IAutoMovieRigSite): string => id), ["frontRight#tread"]);
    assert.deepEqual(report.map(
      ({ value, severity }: IRigFinding): [IRigFinding["value"], string] => [value, severity],
    ), [
      ["frontLeft", "warning"], ["rearLeft", "warning"], ["rearRight", "warning"],
    ]);
    for (const [i, link] of made.links.entries()) if (link.id !== "frontRight") assert.equal(link, bare[i]);
    const site: IAutoMovieRigSite = made.sites[0]!;
    assert.ok(site.on.type === "link" && site.rolls);
    const spin: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, site.rolls);
    assert.ok(nclose(spin.z, 1, 1e-12));
    const tread: IAutoMovieRigSolid = made.links.find(
      ({ id }: IAutoMovieRigLink): boolean => id === "frontRight",
    )!.solids.at(-1)!;
    assert.ok(tread.kind === "cylinder");
    assert.equal(tread.halfLength, 0.2);
  });

  test("rejects invalid radii before reading the wheel solids", (): void => {
    const report: IRigFinding[] = [];
    const invalid: IAutoMovieModelPlace[] = [0, -0.1].map((rollingRadius: number, i: number): IAutoMovieModelPlace => ({
      id: joints[i]!.id, kind: "hinge", frame: joints[i]!.rest, extent: null, rollingRadius,
    }));
    let reads: number = 0;
    const bare: IAutoMovieRigLink[] = links(true).map((link: IAutoMovieRigLink): IAutoMovieRigLink => ({
      ...link, get solids(): IAutoMovieRigLink["solids"] { ++reads; return link.solids; },
    }));
    const made: ReturnType<typeof modelWheels> = modelWheels({ affordances: invalid }, tree, bare, report);
    assert.equal(reads, 0);
    assert.deepEqual(made.sites, []);
    assert.deepEqual(report.map(
      ({ kind, value, severity }: IRigFinding): [string, IRigFinding["value"], string] => [kind, value, severity],
    ), [
      ["range", 0, "error"], ["range", -0.1, "error"],
    ]);
    for (const [i, link] of made.links.entries()) assert.equal(link, bare[i]);
  });

  test("each has a round tread about its axis, as wide as its solids", (): void => {
    const report: IRigFinding[] = [];
    const made = modelWheels({ affordances }, tree, links(true), report);
    assert.deepEqual(report, []);
    for (const [id, radius] of Object.entries(radii)) {
      const tread = made.links.find((link) => link.id === id)!.solids.at(-1)!;
      assert.ok(tread.kind === "cylinder");
      assert.equal(tread.radius, radius);
      assert.ok(nclose(tread.halfLength, 0.1, 0.001) && nclose(tread.transform.position.x, 0.05, 0.001));
      const site = made.sites.find((one) => one.id === `${id}#tread`)!;
      assert.deepEqual(site.surface, { type: "solid", solid: tread.id });
      assert.ok(site.on.type === "link" && site.rolls !== undefined);
      const axis = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, site.rolls);
      assert.ok(nclose(axis.x, 1, 0.001));
    }
  });

  test("one without a solid is named and has no tread", (): void => {
    const report: IRigFinding[] = [];
    assert.deepEqual(modelWheels({ affordances }, tree, links(false), report).sites, []);
    assert.deepEqual(report.map(({ severity, value }) => [severity, value]), Object.keys(radii).map((id) => ["warning", id]));
  });

  test("a joint that states no rolling radius turns without a tread", (): void => {
    const report: IRigFinding[] = [];
    const some = affordances.map((one) => one.id === "rearLeft" ? { ...one, rollingRadius: undefined } : one);
    const made = modelWheels({ affordances: some }, tree, links(true), report);
    assert.deepEqual(made.sites.map(({ id }) => id), ["frontLeft#tread", "frontRight#tread", "rearRight#tread"]);
    assert.equal(made.links.find((link) => link.id === "rearLeft")!.solids.length, 1);
    assert.deepEqual(report, []);
  });
});

test("rolling joints and links are indexed once and keep the first match", () => {
  for (const count of [8, 16]) {
    let children = 0;
    let ids = 0;
    const wheel = AutoMovieGeometryRigReadingOperations.modelTree({ joints, entity: null }).joints[0]!;
    const names = Array.from({ length: count }, (_, index) => "wheel" + index);
    const tree: IModelTree = {
      ...AutoMovieGeometryRigReadingOperations.modelTree({ joints, entity: null }),
      joints: names.map((name) => ({ ...wheel, get child() { ++children; return name; } })),
    };
    const entries = names.map((name) => ({ ...links(true)[1]!, get id() { ++ids; return name; } }));
    const source = { affordances: names.map((id) => ({ ...affordances[0]!, id })) };
    const report: IRigFinding[] = [];
    const made = modelWheels(source, tree, [...entries, { ...links(false)[0]!, id: names[0]! }], report);
    assert.deepEqual(report, []);
    assert.deepEqual(made.sites.map((site) => site.id), names.map((id) => id + "#tread"));
    assert.equal(children, count);
    assert.ok(ids <= 3 * count);
    const empty = modelWheels({ affordances: [] }, tree, entries, []);
    assert.equal(empty.links, entries);
    assert.equal(children, count);
  }
});
