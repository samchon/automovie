import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { environmentCaptureSubjects } from "./environmentCaptureSubjects";

const SUBJECTS: Readonly<Record<string, IAutoMovieRenderDrawSubject>> =
  environmentCaptureSubjects();

for (const [name, rooms] of [
  ["environment-house", ["house", "living", "kitchen", "bedroom", "study"]],
  ["environment-passages", ["bridge", "ramp", "stairs"]],
  ["environment-land", ["ground", "ground/water/pond"]],
  ["environment-lift", ["lift/walls", "lift/cab", "lift/stops/roof/doors"]],
  ["environment-ride", ["ride/track", "ride/carrier", "ride/stops/entry"]],
] as const)
  test(`${name} compiles and draws every one of its parts`, async () => {
    const drawn: IAutoMovieRenderDrawScene = await SUBJECTS[name]!.create();
    const nodes: string[] = drawn.scene
      .getObjectByName("set")!
      .children.map((child) => child.name);
    for (const room of rooms)
      assert.ok(
        nodes.some((node) => node.includes(`/${room}`)),
        `${room} in ${nodes.join(", ")}`,
      );
    drawn.dispose();
  });
