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

test("names an attachment by what it joins and when, whatever stands before it", () => {
  const { id, root } = cubeModel("cube", 1);
  const cube = AutoMovieGeometryModel.assemblePart({ id, root });
  assert.ok(cube.success);
  const parts = new Map([["shelf", cube.value], ["parcel", cube.value]]);
  const attach = (port: string, from: string): IAutoMoviePartAttachment => ({
    during: { type: "interval", from: { type: "instant", id: from }, to: null },
    support: { body: "shelf", port },
    base: { body: "parcel", port: "side" },
  });
  const names = (...rows: IAutoMoviePartAttachment[]): string[] => {
    const errors: IAutoMovieCompilerFinding[] = [];
    const built = buildAttachmentRelations(rows, parts, errors, (name) => name);
    assert.deepEqual(errors, []);
    assert.deepEqual([...built.metadataById.keys()], built.relations.map((relation) => relation.id));
    return built.relations.map((relation) => relation.id);
  };
  const [held] = names(attach("middle", "drive/begin"));
  // A statement name may not hold a slash, whatever the instants of its interval are called.
  assert.equal(held!.includes("/"), false);
  const [other, kept] = names(attach("side", "start"), attach("middle", "drive/begin"));
  assert.equal(kept, held);
  assert.notEqual(other, held);
  // A slash and the text of its escape name two instants.
  assert.notEqual(names(attach("middle", "drive\\u002fbegin"))[0], held);
});
