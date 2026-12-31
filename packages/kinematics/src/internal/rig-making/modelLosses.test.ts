import { nclose } from "@automovie/config";
import type { IAutoMovieModelPlace, IAutoMovieRigSolid } from "@automovie/interface";
import { AutoMoviePhysicsFluidDrag } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import { modelLosses } from "./modelLosses";
import { modelMaterials } from "./modelMaterials";

const frame = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function contact(id: string, given: Partial<IAutoMovieModelPlace>): IAutoMovieModelPlace {
  return { id, kind: "hinge", frame, extent: null, ...given };
}

describe("What a rig cannot carry of a model", (): void => {
  test("is named once for each kind of statement, as a warning", (): void => {
    const found = modelLosses(modelSource({
      affordances: [
        contact("dial", {}),
        contact("latch", { travel: 30 }),
        contact("bolt", { travel: 2 }),
        contact("rail", { symmetry: "half" }),
        contact("strap", {
          symmetry: "half", aperture: 0.2, surface: {
            type: "point", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: frame.rotation },
          },
        }),
      ],
    }), []);
    assert.deepEqual(found.map(({ severity, kind, value }) => [severity, kind, value]), [
      ["warning", "unsupported", "latch, bolt"],
      ["warning", "unsupported", "strap"],
    ]);
  });

  test("is nothing where the joint of a contact carries its travel", (): void => {
    assert.deepEqual(modelLosses(modelSource({
      affordances: [contact("dial", { travel: 30 })],
      joints: [{
        id: "dial", kind: "hinge", parent: null, rest: frame, parts: [],
        axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 30] }],
      }],
    }), []), []);
  });

  test("is the rolling of any body but a single ball and what a hit does to each, and its drag is told by the law", (): void => {
    const source = modelSource({ drag: { coefficient: 0.5, area: 0.02 }, outcome: { rolling: 0.03, embed: 0.1 } });
    const ball: IAutoMovieRigSolid = {
      kind: "sphere", id: "ball", material: "felt", radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const named = (...solids: readonly IAutoMovieRigSolid[]): readonly unknown[] =>
      modelLosses(source, [{ id: "root", mass: null, solids }]).map(({ value }) => value);
    assert.deepEqual(named(ball), ["embed"]);
    const twin: IAutoMovieRigSolid = { ...ball, id: "twin" };
    assert.deepEqual(named(ball, twin), ["rolling, embed"]);
    // Two balls show another area to each side, and nobody states the side of the measurement.
    const pair: Parameters<typeof AutoMoviePhysicsFluidDrag.normalizeLinks>[0]["links"] = [{ id: "root", mass: null, solids: [ball, twin] }];
    const told: (readonly [string, string])[] = [];
    assert.equal(AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: source.drag, links: pair, frames: new Map([["root", ball.transform]]),
      report: ({ severity, kind }) => { told.push([severity, kind]); },
    }), pair);
    assert.deepEqual(told, [["warning", "missing"]]);
    // The same numbers in the terms of a rig: over the disc of the ball, and as a length ahead of its touch.
    const links = AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: source.drag,
      links: [{ id: "root", mass: null, solids: [ball] }],
      frames: new Map([["root", ball.transform]]),
    });
    assert.ok(nclose(links[0]!.flow!.drag! * Math.PI * 0.01, 0.5 * 0.02, 0.00001));
    assert.ok(nclose(modelMaterials({ ...source, substances: {} }, links, [], [])[0]!.rolling!, 0.003, 0.000003));
  });

  test("is the weight that the beam of a limb states beside that of its parts", (): void => {
    const beam = { length: 1, radius: 0.01, tip: 0.01, stiffness: 1e9, density: 500, leaves: 0, damping: 0.1 };
    const found = modelLosses(modelSource({ affordances: [contact("bough", { beam }), contact("dial", {})] }), []);
    assert.deepEqual(found.map(({ severity, value }) => [severity, value]), [["warning", "bough"]]);
    assert.match(found[0]!.reason, /density of its beam/);
  });

  test("leaves out a part that the rig of the model states as loose", (): void => {
    const matter = { material: "hemp", rest: new Float64Array(), fixed: [], damping: 0 };
    const source = modelSource({
      beams: { grass: { length: 1, radius: 0.01, tip: 0.001, stiffness: 1e9, density: 500, leaves: 0, damping: 0.1 } },
      statedRig: { loose: [{ type: "cord", id: "grass", closed: false, radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0, ...matter }] },
    });
    assert.deepEqual(modelLosses(source, []), []);
    assert.deepEqual(modelLosses({ ...source, statedRig: null }, []).map(({ value }) => value), ["grass"]);
  });
});
