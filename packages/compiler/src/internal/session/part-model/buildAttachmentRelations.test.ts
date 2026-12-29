import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePartAttachment,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cubeModel } from "../../test/saloonRooms";
import { buildAttachmentRelations } from "./buildAttachmentRelations";

test.each([8, 16])("indexes %i staged bodies only when a site needs a separate rig", (count) => {
  const { id, root } = cubeModel("cube", 1);
  const cube = AutoMovieGeometryModel.assemblePart({ id, root });
  assert.ok(cube.success);
  const parts = new Map([["shelf", cube.value], ["parcel", cube.value]]);
  let reads = 0;
  const bodies = Array.from({ length: count }, (_, i): IAutoMovieStagingBody => ({
    get id(): string {
      ++reads;
      return "rig" + i;
    },
    rig: { type: "rig", id: "stand", links: [{ id: "top", mass: null, solids: [] }], joints: [] },
  }));
  const attach = (body: string, site?: string): IAutoMoviePartAttachment => ({
    during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
    support: { body, port: "middle", ...(site && { site }) },
    base: { body: "parcel", port: "side" },
  });
  const errors: IAutoMovieCompilerFinding[] = [];
  const build = (...rows: IAutoMoviePartAttachment[]) =>
    buildAttachmentRelations(rows, parts, errors, (name) => name, bodies);
  assert.equal(build().relations.length, 0);
  const empty = reads;
  reads = 0;
  const ports = build(attach("shelf"), attach("shelf", "middle"), attach("missing"));
  assert.equal(ports.relations.length, 2);
  assert.deepEqual(errors.map((error) => error.segments), [["attachments", 2, "support", "body"]]);
  const compiled = reads;
  reads = 0;
  const mounts = build(attach("rig0", "top"), attach("rig" + (count - 1), "top"));
  assert.deepEqual(mounts.relations.map(({ a }) => a), [
    { type: "body", body: "rig0", frame: "top" },
    { type: "body", body: "rig" + (count - 1), frame: "top" },
  ]);
  assert.deepEqual([empty, compiled, reads], [0, 0, count]);
});
