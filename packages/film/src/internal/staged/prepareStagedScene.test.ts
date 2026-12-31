import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide, IAutoMovieCompilerRequest, IAutoMovieCompilerStaging, IAutoMovieFrameReference, IAutoMovieRigidTransform, IAutoMovieShotSpatialSelectorFeature,
  IAutoMovieStagedLoad, IAutoMovieStagedMotion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import { frameInputs } from "../camera/frameInputs";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import { filmFinding } from "../diagnostics/filmFinding";
import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { IStagedScene } from "./IStagedScene";
import { prepareStagedScene } from "./prepareStagedScene";
import { prepareStages } from "./prepareStages";
import { stagedBody } from "./stagedBody";

type IFinding = NonNullable<ReturnType<IAutoMovieCompilerStaging["loads"]>["warnings"]>[number];

const FRAME: IAutoMovieRigidTransform = { position: { x: 7, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

function moving(): IAutoMovieStagedMotion {
  return postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
}

function site(body: string, frame: string): IAutoMovieFrameReference {
  return { type: "body", body, frame };
}

function selector(frame: IAutoMovieFrameReference): IAutoMovieShotSpatialSelectorFeature {
  return { kind: "feature", frame };
}

test("every frame that a shot names is followed where its body is", (): void => {
  const top: IAutoMovieFrameReference = site("post", "top");
  const flag: object = selector({ type: "offset", from: site("post", "flag"), by: { ...FRAME, position: { x: 1, y: 0, z: 0 } } });
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(moving(), {
    subjects: [{ id: "hero", hard: null, dead: null, frames: [top] }],
    events: [{ id: "arrive", predicates: [{ kind: "position", subject: flag, axis: "x", operator: "==", value: 0, tolerance: 1 }] }],
  });
  assert.ok(scene.success);
  const { place } = scene.value.follow(1);
  // At 1 s the post has gone from -4 m to -2 m. The arm rests at 30 degrees about the up axis.
  for (const [key, expected] of [
    [top, { x: -2, y: 0.5, z: 0 }], [flag, { x: -2 + 2 * Math.cos(Math.PI / 6), y: 0, z: -1 }],
  ] as const) {
    const point: IAutoMovieVector3 | null = place(key);
    assert.ok(point && AutoMovieGeometryVector3.distance(point, expected) < 1e-12, JSON.stringify(point));
  }
  assert.equal(place({}), null);
});

test("every name that does not exist is reported at once, where it was written", (): void => {
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(moving(), {
    subjects: [
      { id: "hero", hard: null, dead: null, frames: [site("post", "top")] },
      { id: "guest", hard: null, dead: null, frames: [site("post", "base"), site("post", "lamp")] },
    ],
    events: [{ id: "meet", predicates: [
      { kind: "coordinate", body: "post", of: "arm", operator: "==", value: 30, tolerance: 1 },
      { kind: "distance", from: selector(site("post", "base")), to: selector(site("cart", "wheel")), operator: "<=", value: 1, tolerance: 0 },
    ] }],
    replaces: new Map([["post", { path: ["gate"], iterations: [1] }]]),
    placements: [{ id: "gate-0", path: ["gate"], iterations: [0], frame: FRAME }],
  });
  assert.ok(!scene.success && scene.value);
  // The motion plays on without the frames that nothing has.
  assert.equal(scene.value.motion.bodies[0]!.id, "post");
  assert.deepEqual(scene.errors.map(({ segments }) => segments.slice(0, 4)),
    [["subjects", 1, "frames", 1], ["events", 0, "predicates", 1], ["scene", "staging"]]);
  assert.deepEqual(scene.errors.map(({ value }) => value), ["lamp", "cart", "gate/1"]);
});

test("a missing pickup keeps its rest placement beside the finding and never falls back to existence", () => {
  const scene = prepareTestScene(moving(), {
    replaces: new Map([["post", { path: ["gate"], iterations: [], from: { type: "instant", id: "missing" } }]]),
    placements: [{ id: "gate", path: ["gate"], iterations: [], frame: FRAME }],
  });
  assert.ok(!scene.success && scene.value);
  assert.deepEqual(scene.errors.map(({ value, segments }) => [value, segments]), [["post", ["scene", "staging"]]]);
  assert.equal(scene.value.placed.size, 0);
  assert.equal(scene.value.read(1).bodies[0]!.type, "absent");
});

test("the loads of a scene are prepared once, when first asked, and answer for its motion after the session is closed", (): void => {
  const error: IFinding = {
    domain: "compiler", producer: "staging.motion", kind: "missed", severity: "error", path: "$.steps[0]",
    segments: ["steps", 0], sources: [], iterations: [], value: 0.2,
    expected: "The post at its mark.", reason: "The post stops short.", fix: "Move the mark.",
  };
  const warning: IFinding = { ...error, kind: "missing", severity: "warning", reason: "The mass is unknown." };
  // The post bears one relation, up to 2 s and not after.
  const borne = (second: number, side: AutoMovieCompilerSide): readonly (IAutoMovieStagedLoad | null)[] =>
    [second < 2 || (second === 2 && side === "left") ? { type: "unknown", missing: `mass at ${second}` } : null];
  const reads: readonly (readonly [number, AutoMovieCompilerSide])[] =
    [[3, "right"], [2, "right"], [2, "left"], [0, "right"], [2, "left"], [1, "right"], [3, "right"]];
  const shot = {
    id: "shot", subjects: [], focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0 },
    placement: { type: "fixed", frame: FRAME },
  } as unknown as IBinding["shot"];
  const stale = { success: false, value: null, errors: [{ ...error, kind: "stale", reason: "The session is closed." }] } as const;
  for (const { beside, closes } of [
    { beside: { success: true }, closes: "after the first read" },
    { beside: { success: true, warnings: [warning] }, closes: "after the first read" },
    { beside: { success: false, errors: [error], warnings: [warning] }, closes: "after the first read" },
    { beside: { success: true }, closes: "before the first read" },
  ] as const) {
    const asked: string[] = [];
    let open: boolean = true;
    const request = { staging: {
      loads: ({ second, side }: IAutoMovieCompilerStaging.ILoadRequest) => {
        asked.push("loads");
        return open ? { ...beside, value: borne(second, side) } : stale;
      },
      prepareLoads: () => {
        asked.push("prepareLoads");
        return open ? { ...beside, value: {
          read: ({ second, side }: Pick<IAutoMovieCompilerStaging.ILoadRequest, "second" | "side">) => borne(second, side),
        } } : stale;
      },
    } } as unknown as IAutoMovieCompilerRequest;
    const scene: ReturnType<typeof prepareStagedScene> = prepareStagedScene(request, prepareStages(request), { shot, staging: {
      selection: { target: "staging", id: "yard" }, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 },
      replaces: new Map(), grounds: new Set(), asked: { staging: "yard" },
      compiled: { motion: moving(), report: { statements: [] } } as unknown as IBinding.IPlayed["compiled"],
    } }, frameInputs(shot), [], null);
    assert.ok(scene.success);
    scene.value.read(1);
    assert.deepEqual(asked, []);
    if (closes === "before the first read") open = false;
    for (const [second, side] of reads) {
      assert.deepEqual(scene.value.loads(second, side),
        closes === "before the first read" ? stale : { ...beside, value: borne(second, side) }, `${second} s ${side}, closed ${closes}`);
      open = false;
    }
    assert.deepEqual(asked, ["prepareLoads"]);
  }
});

test("what is in the way is prepared once, when first asked, and tells what is wrong with it only then", (): void => {
  const shot = {
    id: "shot", subjects: [], focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0.1 },
    placement: { type: "fixed", frame: FRAME },
  } as unknown as IBinding["shot"];
  const request = {} as IAutoMovieCompilerRequest;
  let asked: number = 0;
  const wrong: IFilmFinding = filmFinding("film.prepare", "service", ["clearance"], "yard", "A world", "The gate has no solid.", "Give it one.");
  function prepare(room: Parameters<typeof prepareStagedScene>[5]): IStagedScene {
    const scene: ReturnType<typeof prepareStagedScene> = prepareStagedScene(request, prepareStages(request), { shot, staging: {
      selection: { target: "staging", id: "yard" }, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 },
      replaces: new Map(), grounds: new Set(), asked: { staging: "yard" },
      compiled: { motion: moving(), report: { statements: [] } } as unknown as IBinding.IPlayed["compiled"],
    } }, frameInputs(shot), [], room);
    assert.ok(scene.success);
    scene.value.read(1);
    return scene.value;
  }
  const scene: IStagedScene = prepare({ radius: 0.1, world: () => {
    ++asked;
    return { success: false, value: null, errors: [wrong] };
  } });
  assert.equal(asked, 0);
  const said: ReturnType<IStagedScene["links"]> = scene.links();
  // The bodies of the staging are in the way still.
  assert.ok(!said.success && said.value?.solids.some(({ id }): boolean => id === "post/post"));
  assert.deepEqual(said.errors, [wrong]);
  assert.equal(scene.links(), said);
  assert.equal(asked, 1);
  assert.equal(prepare(null).links().value, null);
});

test("a read of chosen bodies poses them as a whole read does and leaves the others out", (): void => {
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(
    pairMotion(moving(), postMotion({ x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: 9 }), "cart"),
  );
  assert.ok(scene.success);
  const whole = scene.value.read(1);
  const chosen = scene.value.read(1, "right", false, new Set([1]));
  assert.equal(chosen.bodies[0]!.type, "absent");
  assert.deepEqual(chosen.bodies[1], whole.bodies[1]);
  // Choosing changes nothing for the reads after it.
  assert.deepEqual(scene.value.read(1), whole);
});

test("a body is found by its own id and by that of the placement it stands for", (): void => {
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(moving(), {
    replaces: new Map([["post", { path: ["gate"], iterations: [1] }]]),
    placements: [{ id: "gate-0", path: ["gate"], iterations: [0], frame: FRAME }, { id: "gate-1", path: ["gate"], iterations: [1], frame: FRAME }],
  });
  assert.ok(scene.success);
  assert.deepEqual(["post", "gate-1", "gate-0"].map((id) => stagedBody(scene.value, id)), [0, 0, null]);
});
