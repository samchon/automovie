import { nclose } from "@automovie/config";
import type { IAutoMovieAffordance, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import { modelFlow } from "./modelFlow";
import { modelLosses } from "./modelLosses";
import { modelMaterials } from "./modelMaterials";

const frame = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function contact(id: string, given: Partial<IAutoMovieAffordance>): IAutoMovieAffordance {
  return { id, kind: "knob", frame, extent: null, ...given };
}

describe("What a rig cannot carry of a model", (): void => {
  test("is named once for each kind of statement, as a warning", (): void => {
    const found = modelLosses(modelSource({
      affordances: [
        contact("dial", { follows: { type: "ratio", id: "shaft", ratio: 2, reversible: false } }),
        contact("needle", { follows: { type: "ratio", id: "shaft", ratio: 3, reversible: false } }),
        contact("shaft", { follows: { type: "ratio", id: "motor", ratio: 1, reversible: true } }),
        contact("latch", { travel: 30 }),
        contact("rail", { kind: "bar", symmetry: "half" }),
      ],
    }), []);
    assert.deepEqual(found.map(({ severity, kind, value }) => [severity, kind, value]), [
      ["warning", "unsupported", "dial, needle"],
      ["warning", "unsupported", "latch"],
      ["warning", "unsupported", "rail"],
    ]);
  });

  test("is nothing where the joint of a contact carries its travel", (): void => {
    assert.deepEqual(modelLosses(modelSource({
      affordances: [contact("dial", { travel: 30 })],
      joints: [{
        id: "dial", kind: "knob", parent: null, rest: frame, parts: [],
        axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 30] }],
      }],
    }), []), []);
  });

  test("is the drag and the rolling of any body but a single ball, and what a hit does to each", (): void => {
    const source = modelSource({ drag: { coefficient: 0.5, area: 0.02 }, outcome: { rolling: 0.03, embed: 0.1 } });
    const ball: IAutoMovieRigSolid = {
      kind: "sphere", id: "ball", material: "felt", radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const named = (...solids: readonly IAutoMovieRigSolid[]): readonly unknown[] =>
      modelLosses(source, [{ id: "root", mass: null, solids }]).map(({ value }) => value);
    assert.deepEqual(named(ball), ["embed"]);
    assert.deepEqual(named(ball, { ...ball, id: "twin" }), ["drag", "rolling, embed"]);
    // The same numbers in the terms of a rig: over the disc of the ball, and as a length ahead of its touch.
    const links = modelFlow(source, [{ id: "root", mass: null, solids: [ball] }]);
    assert.ok(nclose(links[0]!.flow!.round! * Math.PI * 0.01, 0.5 * 0.02, 1e-15));
    assert.ok(nclose(modelMaterials({ ...source, substances: {} }, links, [], [], [])[0]!.rolling!, 0.003, 1e-15));
  });

  test("is each wheel of a running gear whose joint states no rolling radius", (): void => {
    const source = modelSource({
      affordances: [contact("left", { rollingRadius: 0.4 }), contact("right", {})],
      gear: {
        type: "tracked", rear: 1, track: 2,
        belts: [{ path: [{ x: 1, y: 0, z: 0 }], shoes: [] }, { path: [{ x: -1, y: 0, z: 0 }], shoes: [] }],
        wheels: [{ spin: "left", radius: 0.4 }, { spin: "right", radius: 0.4 }],
      },
    });
    assert.deepEqual(modelLosses(source, []).map(({ severity, value }) => [severity, value]), [
      ["warning", "belts"],
      ["warning", "right"],
    ]);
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
