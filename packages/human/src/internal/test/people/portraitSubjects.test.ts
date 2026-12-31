import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { HUMAN_SHAPE_REGIONS } from "../../../executable/capture/HUMAN_SHAPE_REGIONS";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import * as shapeSubjectsModule from "../../../executable/shapeSubjects";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";
import { subjects } from "./portraitSubjects";
import { repeatHumanHeadViews } from "./repeatHumanHeadViews";

test("the portrait host offers the original adults separately from the numerical child", (): void => {
  const offered: Readonly<Record<string, IAutoMovieRenderDrawSubject>> = subjects();
  for (const name of Object.keys(HUMAN_TEST_PEOPLE))
    for (const subject of [name, `${name}@head`, `${name}.shape@head`, `${name}.shape@mannequin`])
      assert.equal(Object.hasOwn(offered, subject), name !== "child", subject);
  assert.equal(Object.hasOwn(offered, "human.shape"), false);
});

test("f1 is offered by her head alone", (): void => {
  assert.deepEqual(Object.keys(subjects()).filter((name) => name.startsWith("f1")).sort(), ["f1.shape@head", "f1@head"]);
});

test("the original adults have distinct skull, neck, shoulder and posed edge inspections", (): void => {
  const offered = subjects();
  for (const name of Object.keys(HUMAN_TEST_PEOPLE))
    for (const region of ["skull.beforeSeat", "skull", "neck", "neck.lined", "neck.sealed", "arm", "shoulder", "edges@head", "edges@mannequin"]) {
      const id: string = `${name}.shape.${region}`;
      assert.equal(Object.hasOwn(offered, id), name !== "child", id);
    }
});

test("an explicit shape lists only its own regions on both sides of the coverage boundary", (): void => {
  const person = HUMAN_TEST_PEOPLE.averageMan.params;
  for (const ageYears of [17, 18]) {
    const selected = shapeSubjectsModule.subjects({ ...person, body: { ...person.body, ageYears } });
    assert.deepEqual(Object.keys(selected), Object.keys(HUMAN_SHAPE_REGIONS));
  }
});

test("cast portraits require a finish and every cast member keeps both head and mannequin comparisons", (): void => {
  const offered: Readonly<Record<string, IAutoMovieRenderDrawSubject>> = subjects();
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST)) {
    const keys: string[] = Object.keys(offered).filter((id) =>
      id === name || id.startsWith(`${name}@`) || id.startsWith(`${name}.`));
    assert.deepEqual(keys, [
      ...(parameters.appearance === undefined ? [] : [name]),
      `${name}@head`, `${name}.shape@head`, `${name}.shape.edges@head`,
      `${name}.shape@mannequin`, `${name}.shape.edges@mannequin`,
    ], name);
  }
  assert.ok(offered.mira && offered.tomas);
});

test("a changed nose cannot recenter the portrait or change its lens", async () => {
  const camera = new THREE.PerspectiveCamera(5, 1, 0.05, 20);
  camera.position.set(0, 1.6, 4);
  camera.updateMatrixWorld(true);
  const label = "neutral | head | front";
  const view = {
    view: "film", projection: "perspective", position: { x: 0, y: 1.6, z: 4 }, target: { x: 0, y: 1.6, z: 3 },
    up: { x: 0, y: 1, z: 0 }, fovDeg: 5, near: 0.05, far: 20, metresPerPixel: null,
    projectionIdentity: {
      width: 960, height: 960, layers: 1,
      worldToView: camera.matrixWorldInverse.toArray(), viewToClip: camera.projectionMatrix.toArray(),
    },
  };
  const row: IAutoMovieCaptureCellRecord = {
    index: 0, name: "f0-film-clay", selection: { kind: "whole", parts: [] },
    time: { seconds: 0, frame: 0 }, view: "film", pass: "clay", label, sheet: "sheet-1.png", row: 0, column: 0,
    success: true, file: "f0-film-clay.png", hash: "sha256:" + "a".repeat(64), fileSha256: "b".repeat(64),
    backend: null, camera: JSON.stringify(view), repeat: null, resolved: null,
  };
  const subject: IAutoMovieRenderDrawSubject = {
    create: async () => ({
      scene: new THREE.Scene(), camera, fps: 1, durationSeconds: 2, width: 960, height: 960,
      instants: [{ seconds: 0, label }],
      async seek() {
        camera.position.z = 4.001;
        camera.updateMatrixWorld(true);
      },
      dispose() {},
    }),
  };
  const scene = await repeatHumanHeadViews(subject, [row, { ...row, pass: "beauty" }]).create();
  await scene.seek(0);
  assert.deepEqual(camera.matrixWorldInverse.toArray(), view.projectionIdentity.worldToView);
  await assert.rejects(scene.seek(1), /No matching head view/);
  camera.fov = 10;
  camera.updateProjectionMatrix();
  await assert.rejects(scene.seek(0), /framing changed/);
  assert.throws(() => repeatHumanHeadViews(subject, [row, { ...row, label: "blink" }]), /Inconsistent/);
  assert.throws(() => subjects({ state: "running" }), /earlier record/);
});
