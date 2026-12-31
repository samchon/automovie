import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import type { IRidingPlaceNode } from "./IRidingPlaceNode";
import { environmentFrame } from "./environmentFrame";
import { orderRidingPlaces } from "./orderRidingPlaces";
import { poseRidingPlaces } from "./poseRidingPlaces";

function dist3(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return hypotBinary64(hypotBinary64(a.x - b.x, a.y - b.y), a.z - b.z);
}

describe("orderRidingPlaces", () => {
  it("composes arbitrarily nested riding places once per instant and preserves interior distances", () => {
    const nodes: readonly IRidingPlaceNode[] = [
      // Declared out of topological order to verify parent-before-child sorting.
      {
        id: "cabin",
        parent: "train",
        part: ["train", "car-1"],
        port: "floor",
        restOffset: environmentFrame({ x: 1.0, y: 0.2, z: 0 }),
      },
      {
        id: "train",
        parent: "ferry",
        part: ["ferry", "deck"],
        port: "rail",
        restOffset: environmentFrame({ x: 2.0, y: 0.8, z: 0 }),
      },
      {
        id: "ferry",
        parent: null,
        part: ["world", "hull"],
        port: null,
        restOffset: environmentFrame(),
      },
    ];

    let layoutBuilds = 0;
    const tree = (() => {
      ++layoutBuilds;
      return orderRidingPlaces(nodes);
    })();
    assert.deepEqual(tree.faults, []);
    assert.deepEqual(tree.cycles, []);
    assert.deepEqual(
      tree.order.map((n) => n.id),
      ["ferry", "train", "cabin"],
    );

    // Ferry heels by 5 degrees about +Z: point (3.0, 1.0, 0) in ferry frame moves to (2.9014, 1.2577, 0).
    const heelRad: number = (5 * Math.PI) / 180;
    const heelQuat = {
      x: 0,
      y: 0,
      z: sinBinary64(heelRad / 2),
      w: cosBinary64(heelRad / 2),
    };

    const seatA: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const seatB: IAutoMovieVector3 = { x: 0.8, y: 0.5, z: 2.4 };
    const restDistance: number = dist3(seatA, seatB);

    const composedAt5 = poseRidingPlaces(tree, (node): IAutoMovieRigidTransform => {
      if (node.id === "ferry") {
        return { position: { x: 0, y: 0, z: 0 }, rotation: heelQuat };
      }
      return environmentFrame();
    });

    const cabinFrame = composedAt5.get("cabin")!;
    const cabinOriginWorld = preparePoint(cabinFrame)(seatA);
    const seatBWorld = preparePoint(cabinFrame)(seatB);
    assert.ok(Math.abs(cabinOriginWorld.x - 2.9014283515275784) < 1e-12);
    assert.ok(Math.abs(cabinOriginWorld.y - 1.25766192633472) < 1e-12);
    assert.ok(Math.abs(cabinOriginWorld.z) < 1e-12);
    assert.ok(Math.abs(dist3(cabinOriginWorld, seatBWorld) - restDistance) < 1e-12);

    // Sagitta counterexample on R = 300 m arc: 120 m monolithic train deviates by 6.0612 m, 14 m bogies by 0.0817 m.
    const sagitta = (r: number, chord: number): number =>
      r - Math.sqrt(r * r - (chord * chord) / 4);
    assert.ok(Math.abs(sagitta(300, 120) - 6.0612) < 1e-4);
    assert.ok(Math.abs(sagitta(300, 14) - 0.0817) < 1e-4);

    // Work proof: across F instants, rest layout runs 1 time and each riding link composes F frames.
    for (const frames of [5, 10]) {
      let frameCompositions = 0;
      for (let f = 0; f < frames; ++f) {
        const angle: number = ((f + 1) * Math.PI) / 180;
        const posed = poseRidingPlaces(
          tree,
          (node) =>
            node.id === "ferry"
              ? {
                  position: { x: 0, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: sinBinary64(angle / 2), w: cosBinary64(angle / 2) },
                }
              : environmentFrame(),
          () => {
            ++frameCompositions;
          },
        );
        const pA = preparePoint(posed.get("cabin")!)(seatA);
        const pB = preparePoint(posed.get("cabin")!)(seatB);
        assert.ok(Math.abs(dist3(pA, pB) - restDistance) < 1e-12);
      }
      assert.equal(layoutBuilds, 1);
      assert.equal(frameCompositions, frames * tree.order.length);
    }
  });

  it("reports a riding-place cycle with its members and keeps outside places intact", () => {
    const nodes: readonly IRidingPlaceNode[] = [
      { id: "loopA", parent: "loopB", part: null, port: null, restOffset: environmentFrame() },
      { id: "loopB", parent: "loopA", part: null, port: null, restOffset: environmentFrame() },
      { id: "station", parent: null, part: null, port: null, restOffset: environmentFrame({ x: 5, y: 0, z: 0 }) },
      { id: "kiosk", parent: "station", part: null, port: null, restOffset: environmentFrame({ x: 1, y: 0, z: 0 }) },
    ];
    const tree = orderRidingPlaces(nodes);
    assert.equal(tree.cycles.length, 1);
    assert.deepEqual(
      [...tree.cycles[0]!].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      ["loopA", "loopB"],
    );
    assert.equal(tree.faults.length, 1);
    assert.ok(tree.faults[0]!.message.includes("loopA"));
    assert.ok(tree.faults[0]!.message.includes("loopB"));
    assert.deepEqual(
      tree.order.map((n) => n.id),
      ["station", "kiosk"],
    );
    const posed = poseRidingPlaces(tree, () => environmentFrame());
    assert.equal(posed.get("kiosk")!.position.x, 6);
    assert.equal(posed.has("loopA"), false);
  });

  it("passes parentWorld and accepts absolute carrier frames without double composition or inversion", () => {
    const nodes: readonly IRidingPlaceNode[] = [
      {
        id: "ferry",
        parent: null,
        part: ["world", "hull"],
        port: null,
        restOffset: environmentFrame({ x: 10, y: 0, z: 0 }),
      },
      {
        id: "train",
        parent: "ferry",
        part: ["ferry", "deck"],
        port: "rail",
        restOffset: environmentFrame({ x: 2.0, y: 0.8, z: 0 }),
      },
      {
        id: "cabin",
        parent: "train",
        part: ["train", "car-1"],
        port: "floor",
        restOffset: environmentFrame({ x: 1.0, y: 0.2, z: -0.5 }),
      },
    ];
    const ordered = AutoMovieGeometryEnvironment.orderRidingPlaces(nodes);
    assert.deepEqual(ordered.errors, []);

    const heelRad: number = (12 * Math.PI) / 180;
    const ferryCarrier: IAutoMovieRigidTransform = {
      position: { x: 1.5, y: 0.3, z: -0.4 },
      rotation: { x: 0, y: 0, z: sinBinary64(heelRad / 2), w: cosBinary64(heelRad / 2) },
    };
    const trainRelativeCarrier: IAutoMovieRigidTransform = environmentFrame({ x: 0.5, y: 0, z: 1.2 });
    const cabinRelativeCarrier: IAutoMovieRigidTransform = environmentFrame({ x: 0, y: 0.1, z: 0.3 });

    const relativeFrames = AutoMovieGeometryEnvironment.poseRidingPlaces(
      ordered.order,
      (node) => {
        if (node.id === "ferry") return ferryCarrier;
        if (node.id === "train") return trainRelativeCarrier;
        return cabinRelativeCarrier;
      },
    );

    const seenParents: Record<string, IAutoMovieRigidTransform> = {};
    const composedOrder: string[] = [];
    const absoluteFrames = AutoMovieGeometryEnvironment.poseRidingPlaces(
      ordered.order,
      (node, parentWorld) => {
        seenParents[node.id] = parentWorld;
        if (node.id === "ferry") {
          return { frame: ferryCarrier, absolute: true };
        }
        if (node.id === "train") {
          return { frame: prepareCompose(parentWorld)(trainRelativeCarrier), absolute: true };
        }
        return { frame: prepareCompose(parentWorld)(cabinRelativeCarrier), absolute: true };
      },
      (placeId) => {
        composedOrder.push(placeId);
      },
    );

    assert.deepEqual(composedOrder, ["ferry", "train", "cabin"]);
    assert.deepEqual(seenParents["ferry"], environmentFrame());
    assert.deepEqual(seenParents["train"], absoluteFrames.get("ferry"));
    assert.deepEqual(seenParents["cabin"], absoluteFrames.get("train"));
    for (const id of ["ferry", "train", "cabin"]) {
      const rel = relativeFrames.get(id)!;
      const abs = absoluteFrames.get(id)!;
      assert.ok(dist3(rel.position, abs.position) < 1e-12);
      assert.ok(Math.abs(rel.rotation.x - abs.rotation.x) < 1e-12);
      assert.ok(Math.abs(rel.rotation.y - abs.rotation.y) < 1e-12);
      assert.ok(Math.abs(rel.rotation.z - abs.rotation.z) < 1e-12);
      assert.ok(Math.abs(rel.rotation.w - abs.rotation.w) < 1e-12);
    }
  });
});
