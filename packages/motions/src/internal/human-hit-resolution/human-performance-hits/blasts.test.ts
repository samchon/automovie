import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { readHumanBlastImpulse } from "../readHumanBlastImpulse";
import type { IPersonResult } from "./IPersonResult";
import type { ITargetReaders } from "./ITargetReaders";
import { blasts } from "./blasts";

const blast = { id: "b1", time: 1.5, point: { x: 0, y: 1, z: 0 }, radius: 3, impulse: 40 };
const near: Record<string, IPersonResult> = {
  ann: { distance: 2, bone: "chest", point: { x: 0, y: 1, z: 2 }, normal: { x: 0, y: 0, z: -1 }, region: "sternum" },
  bo: { distance: 5, bone: "head", point: { x: 5, y: 1, z: 0 }, normal: { x: -1, y: 0, z: 0 } },
  cy: { distance: 0, bone: "hips", point: { x: 0, y: 1, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
};
const asked: [string, number, IAutoMovieVector3, IAutoMovieVector3][] = [];
const targets = {
  nearest: (subject: string, t: number, a: IAutoMovieVector3, b: IAutoMovieVector3) => {
    asked.push([subject, t, a, b]);
    return near[subject]!;
  },
  region: () => undefined,
} as ITargetReaders;
const self = {
  blasts: [blast],
  people: ["ann", "bo", "cy"].map((subject) => ({ performer: { subject } })),
} as unknown as IHumanPerformanceState;

test("strikes each person within the radius at the blast's second and none beyond it", () => {
  const hits = blasts(self, targets);
  assert.deepEqual(hits.map((h) => h.target), ["ann", "cy"]);
  assert.ok(hits.every((h) => h.time === 1.5 && h.object === "b1" && h.actor === null));
  assert.ok(asked.every(([, t, a, b]) => t === 1.5 && a === blast.point && b === blast.point));
});

test("pushes along the line from the blast to the struck point by the impulse at that distance", () => {
  const ann = blasts(self, targets).find((h) => h.target === "ann")!;
  const magnitude = readHumanBlastImpulse(blast as never, 2);
  assert.deepEqual(ann.impulse, { x: 0, y: 0, z: magnitude });
  assert.equal(ann.bone, "chest");
  assert.deepEqual(ann.normal, { x: 0, y: 0, z: -1 });
});

test("pushes along the struck surface's normal from the blast's own centre", () => {
  const cy = blasts(self, targets).find((h) => h.target === "cy")!;
  assert.deepEqual(cy.impulse, { x: readHumanBlastImpulse(blast as never, 0), y: 0, z: 0 });
});
