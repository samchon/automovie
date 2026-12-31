import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDeskTools } from "./AutoMovieArchetypeDeskTools";

test("declares a stapler with hinged press arm and magazine cap", () => {
  const stapler = AutoMovieArchetypeDeskTools.part();
  assert.equal(stapler.type, "assembly");
  assert.equal(stapler.totalKg, AutoMovieArchetypeDeskTools.REFERENCE.stapler.mass);
  assert.ok(stapler.controls?.pressTop && stapler.controls.capLift);
  assert.ok(stapler.sites?.push && stapler.sites.magazine && stapler.sites.mouth && stapler.sites.rest);
});

test("declares rubber stamp, ink pad and file folder with expected joints and sites", () => {
  const stamp = AutoMovieArchetypeDeskTools.part({ kind: "rubberStamp" });
  assert.equal(stamp.totalKg, AutoMovieArchetypeDeskTools.REFERENCE.rubberStamp.mass);
  assert.ok(stamp.sites?.grip && stamp.sites.stampFace);

  const pad = AutoMovieArchetypeDeskTools.part({ kind: "inkPad" });
  assert.equal(pad.joins.lid?.type, "hinge");
  assert.ok(pad.controls?.lid && pad.sites?.padFace && pad.sites.lidEdge);

  const folder = AutoMovieArchetypeDeskTools.part({ kind: "fileFolder" });
  assert.equal(folder.joins.frontCover?.type, "hinge");
  assert.ok(folder.controls?.frontCover && folder.sites?.spine && folder.sites.coverEdge && folder.sites.tabGrip);
});
