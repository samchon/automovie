import type {
  IAutoMovieResolvedStatement,
  IAutoMovieSurfacePlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IProblemImage } from "./IProblemImage";
import { imageStatement } from "./imageStatement";

/** The mirror that turns the first axis of every frame over. */
const MIRRORED: IProblemImage = { hand: -1, side: { x: 1, y: 0, z: 0, w: 0 }, bodies: new Map() };

/** The image of the only place of a way over a surface. */
function imaged(place: IAutoMovieSurfacePlace): unknown {
  const image = imageStatement(
    {
      statement: { type: "path", id: "over", course: { type: "surface", on: { type: "body", body: "thing" }, places: [{ place }] } },
      frames: [{}], sets: [], coordinates: [], bodies: [], statements: [], moments: [],
    } as unknown as IAutoMovieResolvedStatement,
    MIRRORED,
  );
  assert.ok(image !== null && image.type === "path" && image.course.type === "surface");
  return image.course.places[0]!.place;
}

test("the image of a place on a surface is turned over and keeps the unit of its numbers", (): void => {
  assert.deepEqual(imaged({ along: 0.5, across: 0.25, unit: "share" }), { along: -0.5, across: 0.25, unit: "share" });
  // A place that states no unit gets none.
  assert.deepEqual(imaged({ along: 0.5 }), { along: -0.5 });
});
