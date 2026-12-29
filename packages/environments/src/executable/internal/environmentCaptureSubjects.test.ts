import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentEntry } from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { plainBox } from "../../internal/test/place-changes/plainBox";
import { requireFixture } from "../cases/requireFixture";
import { CAPTURE_HOUSE } from "./CAPTURE_HOUSE";
import type { IEnvironmentCaptureFault } from "./capture-subjects/IEnvironmentCaptureFault";
import { environmentCaptureSubjects } from "./environmentCaptureSubjects";

const FAULTS: IEnvironmentCaptureFault[] = [];
const SUBJECTS: Readonly<Record<string, IAutoMovieRenderDrawSubject>> =
  environmentCaptureSubjects((faults) => FAULTS.push(...faults));

/** The errors told of a place, whose warnings leave it as it is stated. */
const errorsOf = (name: string): readonly IEnvironmentCaptureFault[] =>
  FAULTS.filter(({ label, finding }) => label === name && finding.severity === "error");

for (const [name, rooms] of [
  ["environment-house", ["house", "living", "kitchen", "bedroom", "study"]],
  ["environment-passages", ["bridge", "ramp", "stairs"]],
  ["environment-lift", ["lift/walls", "lift/cab", "lift/stops/roof/doors"]],
  ["environment-ride", ["ride/track", "ride/carrier", "ride/stops/entry"]],
] as const)
  test(`${name} compiles without a fault and draws every one of its parts`, async () => {
    const drawn: IAutoMovieRenderDrawScene = await SUBJECTS[name]!.create();
    assert.deepEqual(errorsOf(name), []);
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

test("a place is drawn with the typed findings on it, each told once and errors first", async () => {
  const kerb = (
    id: string, finish: { color: string; roughness?: number }, on?: readonly [string],
  ): IAutoMovieEnvironmentEntry => ({
    type: "place", id, ...(on && { place: { on } }),
    content: { type: "mass", height: 1, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 }, finish },
  });
  const dull = { color: "#ffffff" };
  const matt = { color: "#ffffff", roughness: 0.9 };
  const told: IEnvironmentCaptureFault[] = [];
  const places = environmentCaptureSubjects((faults) => told.push(...faults), {
    sound: { type: "environment", id: "yard", entries: [kerb("kerb", matt)] },
    warned: { type: "environment", id: "yard", entries: [kerb("kerb", dull)] },
    mixed: { type: "environment", id: "yard", entries: [kerb("kerb", dull), kerb("lost", matt, ["nowhere"])] },
  });
  for (const [name, severities] of [
    ["sound", []],
    ["warned", ["warning"]],
    ["mixed", ["error", "warning"]],
  ] as const) {
    told.length = 0;
    const drawn = await places[name]!.create();
    try {
      assert.ok(drawn.scene.getObjectByName("set")!.children.some((node) => node.name.includes("kerb")), name);
    } finally {
      drawn.dispose();
    }
    assert.deepEqual(told.map(({ label, finding }) => [label, finding.severity]), severities.map((severity) => [name, severity]));
    const finish = told.find(({ finding }) => finding.severity === "warning")?.finding;
    if (finish === undefined) continue;
    assert.ok(finish.domain === "compiler");
    assert.equal(finish.producer, "environment.finish");
    assert.match(finish.path, /kerb.*finish\.roughness$/);
    assert.match(finish.reason, /^No roughness is stated by kerb/);
  }
});

test("the slope carries the visible pond mesh at its authored height and extent", async () => {
  const drawn = await SUBJECTS["environment-land"]!.create();
  try {
    assert.deepEqual(errorsOf("environment-land"), []);
    const set = drawn.scene.getObjectByName("set")!;
    const slope = set.children.find((node) => node.name === "slope/ground");
    assert.ok(slope?.visible);
    assert.ok(slope.getObjectByName("ground")?.visible);
    const pond = slope.getObjectByName("water/pond");
    assert.ok(pond?.visible && pond.type === "Mesh");
    const bounds = new THREE.Box3().setFromObject(pond, true);
    assert.deepEqual(bounds.min.toArray(), [10, Math.fround(1.2), 11]);
    assert.deepEqual(bounds.max.toArray(), [20, Math.fround(1.2), 16]);
  } finally {
    drawn.dispose();
  }
});

test("follows a changed house footprint", () => {
  using session = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, wallThickness: number, wide: boolean, moved: boolean) => {
    const entries = CAPTURE_HOUSE.entries.map((entry): IAutoMovieEnvironmentEntry => {
      if (entry.type !== "place") return entry;
      const { content } = entry;
      if (content.type === "building") return { ...entry, content: {
        ...content, wallThickness,
        levels: content.levels.map((level) => ({
          ...level, openings: level.openings?.map((opening) =>
            moved && (opening.id === "arch" || opening.id === "living-view")
              ? { ...opening, along: { align: "center", offset: opening.id === "arch" ? -1 : 0.5 } } : opening),
        })),
      } };
      if (content.type !== "furnishing" || !wide || entry.id !== "living") return entry;
      return { ...entry, content: {
        ...content, pieces: content.pieces?.map((piece) => piece.id === "bookcase"
          ? { ...piece, model: { part: plainBox([5.4, 1.9, 0.35]) } } : piece),
      } };
    });
    const api = owner.environment;
    const answer = api.compile({ ...CAPTURE_HOUSE, entries });
    assert.ok(answer.value, JSON.stringify(!answer.success && answer.errors));
    const errors = answer.success ? [] : answer.errors;
    assert.deepEqual(errors.map(({ segments }) => segments.slice(-2)),
      wide && !moved ? [["pieces", "bookcase"]] : [], JSON.stringify(errors));
    const place = answer.value;
    const anchor = (name: string) => requireFixture(api.anchor({
      environment: place, path: ["house", "ground", name],
    })).frame.position;
    const room = place.spaces.find(({ path }) => path.join("/") === "house/ground/living");
    assert.ok(room);
    const floor = requireFixture(api.supports({ environment: place, spaceId: room.id }))
      .find(({ surfaceId }) => surfaceId.endsWith("/floor"));
    assert.ok(floor);
    const xs = floor.boundary.map(({ x }) => x);
    const back = Math.max(...floor.boundary.map(({ z }) => z));
    const bookcase = place.placements.find(({ path }) => path.join("/") === "living/bookcase")!.bounds!;
    assert.ok(nclose(bookcase.max.z, back, 1e-9));
    const arch = anchor("arch");
    const jambs = ["left", "right"].map((side) => requireFixture(api.anchor({
      environment: place, path: ["house", "ground", "arch", "clear", side],
    })).frame.position.z);
    // Reserve half a metre on the living-room side of the actual clear opening.
    const blocked = bookcase.min.z < Math.max(...jambs) && bookcase.max.z > Math.min(...jambs)
      ? Math.max(0, arch.x + 0.5 - bookcase.min.x) : 0;
    if (errors.length) {
      assert.match(errors[0]!.reason, /archway/);
      const measured = /by ([\d.e+-]+) m/.exec(errors[0]!.reason);
      assert.ok(measured && nclose(Number(measured[1]), blocked, 1e-9), errors[0]!.reason);
    }
    const routes = requireFixture(api.routeGraph(place)).links.filter(({ connectorId }) => connectorId.endsWith("/service"));
    return {
      arch: arch.z, window: anchor("living-view"), bookcase, blocked, routes,
      clearWidth: Math.max(...xs) - Math.min(...xs), errors,
      pieces: place.placements.map(({ path, frame }) => ({ path, frame })), warnings: answer.warnings ?? [],
    };
  };
  const first = read(session, 0.15, false, false);
  assert.ok(first.routes.length > 0);
  assert.ok(nclose(first.clearWidth, 5.85, 1e-9));
  assert.ok(nclose(first.bookcase.max.z, 4.925, 1e-9));
  assert.equal(first.blocked, 0);
  for (const [wall, wide, moved] of [
    [0.25, false, false], [0.25, true, false], [0.25, true, true], [0.15, false, false],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const edit = read(session, wall, wide, moved);
    assert.deepEqual(edit, read(fresh, wall, wide, moved));
    assert.ok(nclose(edit.clearWidth, 6 - wall, 1e-9));
    assert.ok(nclose(edit.bookcase.max.z, wall === 0.25 ? 4.875 : 4.925, 1e-9));
    assert.ok(nclose(edit.blocked, wide && !moved ? 0.2 : 0, 1e-9));
    assert.ok(nclose(edit.arch, moved ? 3.5 : 4.1, 1e-9));
    assert.ok(nclose(Math.abs(first.window.z - edit.window.z), moved ? 0.5 : 0, 1e-9));
    assert.deepEqual(edit.routes.map(({ from, to }) => [from, to]), first.routes.map(({ from, to }) => [from, to]));
    assert.deepEqual(edit.pieces.map(({ path }) => path), first.pieces.map(({ path }) => path));
    if (wall === 0.15) assert.deepEqual(edit, first);
  }
});

test("the house's furniture stands clear of its doors and its arch", async () => {
  const drawn: IAutoMovieRenderDrawScene =
    await SUBJECTS["environment-house"]!.create();
  const set: THREE.Object3D = drawn.scene.getObjectByName("set")!;
  const bounds = (object: THREE.Object3D): THREE.Box3 =>
    new THREE.Box3().setFromObject(object, true);
  const nodes: string = set.children.map(({ name }) => name).join(", ");
  const leaves: THREE.Object3D[] = set.children.filter(({ name }) =>
    /house\/.*(door|service|entrance)/.test(name),
  );
  const furniture: THREE.Object3D[] = set.children.filter(({ name }) =>
    /^[^/]+\/(living|kitchen|bedroom|study)\//.test(name),
  );
  assert.ok(leaves.length >= 4 && furniture.length >= 10, nodes);
  // The arch of 1.4 by 2.2 m, 0.5 m deep on both sides of its wall.
  const arch: THREE.Box3 = new THREE.Box3(
    new THREE.Vector3(3.5, 0.01, 3.4),
    new THREE.Vector3(4.5, 2.2, 4.8),
  );
  for (const piece of furniture) {
    const box: THREE.Box3 = bounds(piece);
    for (const leaf of leaves)
      assert.ok(
        !box.intersectsBox(bounds(leaf)),
        `${piece.name} in ${leaf.name}`,
      );
    assert.ok(!box.intersectsBox(arch), `${piece.name} in the arch`);
  }
  drawn.dispose();
});
