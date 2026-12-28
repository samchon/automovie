import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerModel, IAutoMovieCompilerQueryContext, IAutoMovieCompilerRequest, IAutoMovieFilmView, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieSequence, IAutoMovieSequenceShot, IAutoMovieShotPredicate,
  IAutoMovieStagedMotion, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import { projectStaging } from "../binding/projectStaging";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import type { IStagedScene } from "../staged/IStagedScene";
import { prepareStages } from "../staged/prepareStages";
import { existsFrom } from "../test/staged/existsFrom";
import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { contactParticipants } from "./contactParticipants";
import { eventFact } from "./eventFact";
import type { IEventMeasure } from "./IEventMeasure";
import { preparePlay } from "./preparePlay";
import { stagedContinuity } from "./stagedContinuity";
import { stagedFacts } from "./stagedFacts";
import { stagedOccurrence } from "./stagedOccurrence";
import { undeclaredTouches } from "./undeclaredTouches";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function scene(motion: IAutoMovieStagedMotion, options: Parameters<typeof prepareTestScene>[1] = {}): IStagedScene {
  const prepared: ReturnType<typeof prepareTestScene> = prepareTestScene(motion, options);
  assert.ok(prepared.success);
  return prepared.value;
}

/** The motion with fields of its first body replaced. */
function changed(motion: IAutoMovieStagedMotion, fields: Partial<IAutoMovieStagedMotion["bodies"][number]>): IAutoMovieStagedMotion {
  return { ...motion, bodies: motion.bodies.map((body, i) => i ? body : { ...body, ...fields }) };
}

/** The rig of the first body with fields of its declaration replaced. */
function rigged({ bodies }: IAutoMovieStagedMotion, fields: Partial<IAutoMovieRig>): IAutoMovieResolvedRig {
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({ rig: { ...bodies[0]!.rig.rig, ...fields } });
  assert.ok(rig.success);
  return rig.value;
}

/** A post that begins to exist at 2 s. */
function late(): IAutoMovieStagedMotion {
  return existsFrom(postMotion(ORIGIN, ORIGIN), 2);
}

test("a fact of a staging is measured at any coordinate and any place of any body", (): void => {
  const flag = { kind: "feature", frame: { type: "body", body: "post", frame: "flag" } };
  const events: readonly unknown[] = [{ id: "e", predicates: [{ kind: "position", subject: flag }] }];
  const environment: IAutoMovieFilmView["environment"] = { placements: [{ id: "rock", frame: {
    position: { x: 3, y: 4, z: 0 }, rotation: { ...ORIGIN, w: 1 } } }] } as unknown as IAutoMovieFilmView["environment"];
  function measure(motion: IAutoMovieStagedMotion, fact: object): IEventMeasure {
    const staged: IStagedScene = scene(motion, { events });
    return eventFact(stagedFacts(staged, staged.read(1), environment), { operator: "==", value: 0, tolerance: 0, ...fact } as unknown as IAutoMovieShotPredicate);
  }
  const post: IAutoMovieStagedMotion = postMotion(ORIGIN, ORIGIN);
  const turn = { kind: "coordinate", body: "post", of: "arm", axis: "turn", value: 30 };
  assert.deepEqual(measure(post, turn), { holds: true, value: 30, reason: "" });
  assert.equal(measure(post, { ...turn, axis: undefined }).value, 30);
  assert.match(measure(post, { ...turn, value: 31 }).reason, /30 deg/u);
  // A channel moves no link and is a coordinate all the same.
  const lamp: IAutoMovieResolvedRig = rigged(post, { channels: [{ id: "glow", unit: "share", range: null, rest: 0 }] });
  const lit: IAutoMovieStagedMotion = changed(post, { rig: lamp, coordinates: Int32Array.of(-1, -1), still: Float64Array.of(30, 0.25) });
  assert.equal(measure(lit, { kind: "coordinate", body: "post", of: "glow", value: 0.25 }).value, 0.25);
  // The arm of one metre stands at 30 degrees about the up axis, and the rock is 5 m away.
  const depth: IEventMeasure = measure(post, { kind: "position", subject: flag, axis: "z", value: -0.5, tolerance: 1e-12 });
  assert.ok(depth.holds, depth.reason);
  assert.equal(measure(post, { kind: "distance", from: { kind: "node", id: "post" }, to: { kind: "node", id: "rock" }, value: 5 }).value, 5);
  for (const [motion, fact, reason] of [
    [post, { ...turn, axis: "lift" }, /axes of "arm" are turn/u],
    [post, { ...turn, of: "leg" }, /no coordinate/u],
    [post, { ...turn, body: "cart" }, /no body/u],
    [post, { kind: "position", subject: { kind: "node", id: "cart" }, axis: "x" }, /neither/u],
    [late(), turn, /does not exist at 1 s/u],
    [late(), { kind: "position", subject: flag, axis: "x" }, /does not exist at 1 s/u],
  ] as const) {
    const missing: IEventMeasure = measure(motion, fact);
    assert.equal(missing.value, null);
    assert.equal(missing.holds, false);
    assert.match(missing.reason, reason);
  }
});

test("a limb that jumps over a cut is found although the root stays", (): void => {
  function compare(after: IAutoMovieStagedMotion, component: IAutoMovieSequenceShot.IContinuity["component"], tolerance: number): ReturnType<typeof stagedContinuity> {
    return stagedContinuity(scene(postMotion(ORIGIN, ORIGIN)), scene(after), 1, 1, { node: "post", component, tolerance });
  }
  // The arm turns from 30 to 90 degrees, which is a third of pi.
  const raised: IAutoMovieStagedMotion = changed(postMotion(ORIGIN, ORIGIN), { still: Float64Array.of(90) });
  const jump: ReturnType<typeof stagedContinuity> = compare(raised, "rotation", 1.04);
  assert.ok(typeof jump === "string" && jump.includes("post/arm") && jump.includes("1.047"), String(jump));
  const turned: ReturnType<typeof stagedContinuity> = compare(raised, "rotation", 1.05);
  assert.ok(typeof turned !== "string" && Math.abs(turned.change - Math.PI / 3) < 1e-7);
  assert.deepEqual([turned.compared, turned.part], ["links", "arm"]);
  assert.deepEqual(compare(raised, "translation", 0), { compared: "links", part: "post", change: 0 });
  assert.deepEqual(compare(postMotion({ x: 0.25, y: 0, z: 0 }, ORIGIN), "translation", 0.25), { compared: "links", part: "post", change: 0.25 });
  const [{ rig }] = raised.bodies as readonly [IAutoMovieStagedMotion["bodies"][number]];
  for (const [answer, reason] of [
    [compare(changed(raised, { rig: { ...rig, digest: "another" } }), "rotation", 9), /another rig/u],
    [compare(late(), "rotation", 9), /does not exist at 1 s after/u],
    [compare(changed(raised, { id: "pole" }), "rotation", 9), /no body of the staging after/u],
    [compare(raised, "weights", 9), /no channel/u],
  ] as const) {
    assert.ok(typeof answer === "string");
    assert.match(answer, reason);
  }
});

test("continuity measures the outgoing left limit and the incoming opening independently", (): void => {
  const visits: [number, string][] = [];
  const at = (speed: number): IStagedScene => {
    const staged = scene(postMotion(ORIGIN, { x: speed, y: 0, z: 0 }));
    return { ...staged, read(second, side) {
      visits.push([second, side ?? "right"]);
      return staged.read(second, side);
    } };
  };
  const before = at(0.5);
  const after = at(-1);
  const rule = { node: "post", link: "arm", component: "translation", tolerance: 1.25 } as const;
  const measure = stagedContinuity(before, after, 2, 0.25, rule);
  assert.deepEqual(measure, { compared: "links", part: "arm", change: 1.25 });
  const unknown = stagedContinuity(before, after, 2, 0.25, { ...rule, node: "another" });
  assert.match(String(unknown), /before/u);
  assert.deepEqual(visits, [[2, "left"], [0.25, "right"]]);
});

test("the weights of a body are its channels, and a joint that turns is none of them", (): void => {
  const plain: IAutoMovieStagedMotion = postMotion(ORIGIN, ORIGIN);
  const rig: IAutoMovieResolvedRig = rigged(plain, { channels: [
    { id: "dim", unit: "share", range: null, rest: 0 }, { id: "glow", unit: "share", range: null, rest: 0 }] });
  function lit(turn: number, dim: number, glow: number): IStagedScene {
    return scene(changed(plain, { rig, coordinates: Int32Array.of(-1, -1, -1), still: Float64Array.of(turn, dim, glow) }));
  }
  function compare(tolerance: number, link?: string): ReturnType<typeof stagedContinuity> {
    return stagedContinuity(lit(30, 0, 0.25), lit(90, 0.25, 0.75), 1, 1, { node: "post", component: "weights", tolerance, ...(link ? { link } : {}) });
  }
  assert.deepEqual(compare(0.5), { compared: "values", part: "glow", change: 0.5 });
  const changes: ReturnType<typeof stagedContinuity> = compare(0.4);
  assert.ok(typeof changes === "string" && changes.includes("post/glow") && changes.includes("0.5"), String(changes));
  const linked: ReturnType<typeof stagedContinuity> = compare(0.5, "arm");
  assert.ok(typeof linked === "string" && linked.includes("arm"));
});

/**
 * Two posts whose knobs of 0.2 m touch at 1.8 s, when the first has come from -4 m to
 * -0.4 m with 2 m/s. The first one says that it sounds as metal, the other does not say.
 */
function knock(): IAutoMovieStagedMotion {
  const coming: IAutoMovieStagedMotion = postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  const pair: IAutoMovieStagedMotion = pairMotion(
    changed(coming, { rig: rigged(coming, { materials: [{ id: "wood", acoustic: "metal" }] }) }), postMotion(ORIGIN, ORIGIN), "wall");
  function side(body: number, x: number): IAutoMovieStagedMotion["relations"][number]["a"] {
    return { type: "fixed", body, link: 0, site: -1, transform: { position: { x, y: 0, z: 0 }, rotation: { ...ORIGIN, w: 1 } } };
  }
  return {
    ...pair,
    relations: [{ statement: { path: ["knock"], passes: [] }, interval: { start: 1.8, end: 4 }, a: side(0, 0.2), b: side(1, -0.2),
      lead: -1 }],
    events: [{ kind: "begin", second: 1.8, statement: { path: ["knock"], passes: [] }, bodies: Int32Array.of(0, 1), relation: 0,
      normal: null, point: null, impulse: null, speed: null }],
  };
}

/** A shot that starts at 1 s of the film, with its camera 3 m from the place of the knock. */
function heard(motion: IAutoMovieStagedMotion, events: readonly object[]): Parameters<typeof stagedOccurrence>[0] {
  return {
    binding: { shot: { id: "shot", events }, range: { start: { n: 1n, d: 1n } } }, stage: null,
    staged: scene(motion), contacts: new Map(),
    camera: () => ({ success: true, value: { camera: { position: { x: -0.2, y: 0, z: 3 }, rotation: { ...ORIGIN, w: 1 } } } }),
  } as unknown as Parameters<typeof stagedOccurrence>[0];
}

test("one and two contacts of the same bodies share one reader in either order", (): void => {
  for (const count of [1, 2]) {
    const motion = knock();
    const reads: string[] = [];
    const bodies = [...motion.bodies, { ...motion.bodies[1]!, id: "beside" }];
    const reader = heard({
      ...motion,
      bodies: bodies.map((body) => ({
        ...body,
        get coordinates(): Int32Array {
          reads.push(body.id);
          return body.coordinates;
        },
      })),
      orders: motion.orders.map((order) => ({ ...order, bodies: Int32Array.of(0, 1, 2) })),
    }, []);
    reads.length = 0;
    for (let i: number = 0; i < count; ++i) {
      const staged = { ...motion.events[0]!, bodies: i ? Int32Array.of(1, 0) : Int32Array.of(0, 1) };
      const heardAt = stagedOccurrence(reader, {
        id: "knock", filmSecond: staged.second, staged,
      } as unknown as IAutoMovieCompilerFilm.IEvent, "events.knock");
      assert.ok(heardAt.success && heardAt.value);
      assert.ok(Math.abs(heardAt.value.contact!.impactSpeed - 2) < 1e-9);
    }
    assert.deepEqual(reads, ["post", "wall"]);
  }
});

test("an arrival reads only its subject and follows it at each event second", (): void => {
  const motion = knock();
  const prepared: string[] = [];
  const reader = heard({
    ...motion,
    bodies: motion.bodies.map((body) => ({
      ...body,
      get coordinates(): Int32Array {
        prepared.push(body.id);
        return body.coordinates;
      },
    })),
  }, [{ id: "near", kind: "arrival", subjects: ["post"] }]);
  prepared.length = 0;
  let whole: number = 0;
  const staged = { ...reader.staged, read: (...args: Parameters<IStagedScene["read"]>) => {
    ++whole;
    return reader.staged.read(...args);
  } };
  for (const filmSecond of [1.5, 1.7]) {
    const result = stagedOccurrence({ ...reader, staged },
      { id: "near", filmSecond } as unknown as IAutoMovieCompilerFilm.IEvent, "events.near");
    assert.ok(result.success && result.value);
    assert.ok(Math.abs(result.value.emitter.x - (2 * filmSecond - 4)) < 1e-9);
  }
  assert.equal(whole, 0);
  assert.deepEqual(prepared, ["post"]);
});

test("a declared contact sounds when and where the bodies meet, as fast as they do", (): void => {
  function sound(event: object): ReturnType<typeof stagedOccurrence> {
    return stagedOccurrence(heard(knock(), [{ id: "bang", ...event }]), { id: "bang", filmSecond: 1.7 } as unknown as IAutoMovieCompilerFilm.IEvent, "events.bang");
  }
  // The shot starts at 1 s of the film, so this window holds 1.5 to 2 s.
  const hit: ReturnType<typeof stagedOccurrence> = sound({ kind: "contact", subjects: ["post", "wall"], window: { from: 0.5, to: 1 } });
  assert.ok(hit.success && hit.value);
  assert.equal(hit.value.filmSecond, 1.8);
  assert.ok(Math.abs(hit.value.contact!.impactSpeed - 2) < 1e-9);
  // The ball of 0.2 m gives the size of a body without a model, and nothing tells how the wall sounds.
  assert.deepEqual(hit.value.contact!.participants, [{ subject: "post", material: "metal", edges: [0.4, 0.4, 0.4] }]);
  assert.deepEqual(hit.warnings?.map(({ severity, value }) => [severity, value]), [["warning", "wall"]]);
  assert.ok(Math.abs(hit.value.distanceMeters - 3) < 1e-9);
  const early: ReturnType<typeof stagedOccurrence> = sound({ kind: "contact", subjects: ["post", "wall"], window: { from: 0, to: 0.5 } });
  assert.ok(!early.success && early.errors[0]!.reason.includes("1.8 s"));
  // Any other event sounds from the place of its subject at its own second.
  const arrival: ReturnType<typeof stagedOccurrence> = sound({ kind: "arrival", subjects: ["post"], window: { from: 0.5, to: 1 } });
  assert.ok(arrival.success && arrival.value);
  assert.equal(arrival.value.filmSecond, 1.7);
  assert.ok(Math.abs(arrival.value.emitter.x + 0.6) < 1e-9);
  const unknown: ReturnType<typeof stagedOccurrence> = sound({ kind: "contact", subjects: ["post", "rain"], window: { from: 0, to: 1 } });
  assert.ok(!unknown.success && unknown.errors[0]!.reason.includes("rain"));
});

test("a touch sounds although no shot declares it, once for its bodies and never beside the contact that claims it", (): void => {
  const motion: IAutoMovieStagedMotion = knock();
  const [touch] = motion.events as readonly [IAutoMovieStagedMotion["events"][number]];
  // The bodies hold from the start on, a goal begins, and the pair touches a second time at the same second.
  const touches: IAutoMovieStagedMotion["events"] = [
    { ...touch, second: 0 }, { ...touch, second: 1.5, relation: -1 }, touch, { ...touch, bodies: Int32Array.of(1, 0) }, { ...touch, kind: "end", second: 3 },
  ];
  function own(declared: readonly object[]): readonly (number | undefined)[] {
    const listed: readonly IAutoMovieCompilerFilm.IEvent[] = [
      ...declared.map(() => ({ id: "bang", filmSecond: 1.8 })), ...touches.map((staged, i) => ({ id: `${i}`, filmSecond: staged.second, staged })),
    ] as unknown as readonly IAutoMovieCompilerFilm.IEvent[];
    return undeclaredTouches(heard(motion, declared), listed).map(({ staged }) => touches.indexOf(staged!));
  }
  assert.deepEqual(own([]), [2]);
  assert.deepEqual(own([{ id: "bang", kind: "contact", subjects: ["post", "wall"] }]), []);
  assert.deepEqual(own([{ id: "bang", kind: "reveal", subjects: ["post", "wall"] }]), [2]);

  const reader: Parameters<typeof stagedOccurrence>[0] = heard(motion, []);
  function sound(fields: object, relations: IAutoMovieStagedMotion["relations"] = motion.relations): ReturnType<typeof stagedOccurrence> {
    return stagedOccurrence({ ...reader, staged: { ...reader.staged, motion: { ...motion, relations } } },
      { id: "knock@begin", filmSecond: 1.8, staged: { ...touch, ...fields } } as unknown as IAutoMovieCompilerFilm.IEvent, "events.knock");
  }
  const met: ReturnType<typeof stagedOccurrence> = sound({});
  assert.ok(met.success && met.value);
  assert.deepEqual([met.value.kind, met.value.filmSecond, met.value.sound], ["contact", 1.8, undefined]);
  assert.ok(Math.abs(met.value.contact!.impactSpeed - 2) < 1e-9);
  assert.deepEqual(met.value.contact!.participants.map(({ subject, material }) => [subject, material]), [["post", "metal"]]);
  // A model gives the sound where the matter does not, and its own size: a small boot, a large one and a hoof of the same knock differ.
  const steps = ([[0.2, 0.08, 0.1], [0.3, 0.11, 0.12], [0.14, 0.13, 0.08]] as const).map((edges) => stagedOccurrence(
    { ...reader, contacts: new Map([["wall", { material: "wood", edges }]]) },
    { id: "knock@begin", filmSecond: 1.8, staged: touch } as unknown as IAutoMovieCompilerFilm.IEvent, "events.knock").value?.contact?.participants[1]);
  assert.deepEqual(steps.map((one) => [one?.material, one?.edges?.[0]]), [["wood", 0.2], ["wood", 0.3], ["wood", 0.14]]);
  // A loose body that falls onto one other needs no relation, because its impact states place and speed.
  const fallen: ReturnType<typeof stagedOccurrence> = sound({ kind: "impact", relation: -1, point: { x: -0.2, y: 0, z: 0 }, speed: 3 });
  assert.equal(fallen.value?.contact?.impactSpeed, 3);
  assert.deepEqual(sound({ kind: "impact", relation: -1, point: ORIGIN, speed: 0 }), { success: true, value: null });
  const [relation] = motion.relations as readonly [IAutoMovieStagedMotion["relations"][number]];
  // A centre of mass is no matter that can be struck, so the touch is silent and says so.
  const mass: ReturnType<typeof stagedOccurrence> = sound({ point: ORIGIN }, [{ ...relation, a: { type: "derived",
    rule: { type: "mass", bodies: ["post"] }, of: [], bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1 } }]);
  assert.ok(mass.success && mass.value === null);
  assert.deepEqual(mass.warnings?.map(({ severity, value }) => [severity, value]), [["warning", "knock"]]);
});

test("registered subjects named orchard, toString and constructor yield identical contact products and sound (#8752)", (): void => {
  const motion: IAutoMovieStagedMotion = knock();
  const outputs = (["orchard", "toString", "constructor"] as const).map((kind) => {
    const requested: string[] = [];
    const context = {
      index: () => [],
      member: () => undefined,
    } as unknown as IAutoMovieCompilerQueryContext;
    const stagingMember = {
      field: (name: string) => ({
        value: name === "bodies"
          ? [{ id: "wall", rig: { type: "reference", target: kind, id: "grove" }, replaces: null }]
          : { distance: 0.01, angle: 0.1, time: 0.001 },
      }),
    } as unknown as Parameters<typeof projectStaging>[2];
    const projected = projectStaging(context, { target: "staging", id: "st", scope: [] }, stagingMember, null, false);
    assert.deepEqual(projected.models, [
      { id: "wall", selection: { target: kind, id: "grove", scope: [] } },
    ]);
    const model = {
      product(selection: { readonly target: string; readonly id: string }, ask: { readonly type: string }) {
        requested.push(`${selection.target}:${selection.id}:${ask.type}`);
        if (ask.type === "acoustic") return { success: true, value: "wood" };
        if (ask.type === "restExtent")
          return { success: true, value: { min: { x: 0, y: 0, z: 0 }, max: { x: 0.4, y: 0.2, z: 0.1 } } };
        return { success: true, value: null };
      },
    } as unknown as IAutoMovieCompilerModel;
    const baseReader = heard(motion, [{ id: "bang", kind: "contact", subjects: ["post", "wall"], window: { from: 0.5, to: 1 } }]);
    const binding = { ...baseReader.binding, models: projected.models } as unknown as IBinding;
    const contacts = contactParticipants(model, binding, null, new Map());
    const result = stagedOccurrence(
      { ...baseReader, binding, contacts },
      { id: "bang", filmSecond: 1.7 } as unknown as IAutoMovieCompilerFilm.IEvent,
      "events.bang",
    );
    assert.ok(result.success && result.value);
    return {
      requestedCount: requested.length,
      requestedTypes: requested.map((entry) => entry.split(":")[2]),
      participants: result.value.contact!.participants,
      warnings: result.warnings ?? [],
    };
  });
  for (const out of outputs) {
    assert.equal(out.requestedCount, 2);
    assert.deepEqual(out.requestedTypes, ["acoustic", "restExtent"]);
    assert.deepEqual(out.participants[1], { subject: "wall", material: "wood", edges: [0.4, 0.2, 0.1] });
    assert.deepEqual(out.warnings, []);
  }
  assert.deepEqual(outputs[1]!.participants, outputs[0]!.participants);
  assert.deepEqual(outputs[2]!.participants, outputs[0]!.participants);
});

test("excludes trimmed contacts before requesting model acoustic and restExtent products (#8754)", (): void => {
  for (const count of [8, 16]) {
    const play = {
      type: "play",
      id: "p0",
      shot: { type: "reference", target: "shot", id: "s0" },
      trim: { type: "seconds", start: 1, duration: 1 },
      playbackRate: 1,
      transition: null,
    } as const;
    const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
      id: "seq",
      name: null,
      type: "sequence",
      rate: { numerator: 24, denominator: 1 },
      entries: [play],
    };
    const motion = postMotion(ORIGIN, ORIGIN);
    const models = Array.from({ length: count }, (_, i) => ({
      id: `prop-${i}`,
      selection: { target: "model" as const, id: `m-${i}`, scope: [] },
    }));
    const runPrepared = (eventSecond: number): { readonly calls: readonly string[]; readonly contactsSize: number } => {
      const events = Array.from({ length: count / 2 }, (_, i) => ({
        id: `c-${i}`,
        second: exactSeconds(eventSecond),
      }));
      const edit = layoutEdit(sequence, new Map([["p0", { start: exactSeconds(0), end: exactSeconds(3), events }]]));
      assert.ok(edit.success);
      const calls: string[] = [];
      const request = {
        model: {
          product(selection: { readonly id: string }, ask: { readonly type: string }) {
            calls.push(`${selection.id}:${ask.type}`);
            if (ask.type === "acoustic") return { success: true, value: "wood" };
            if (ask.type === "restExtent")
              return { success: true, value: { min: ORIGIN, max: { x: 0.2, y: 0.2, z: 0.2 } } };
            return { success: true, value: null };
          },
        },
        environment: { compile: () => ({ success: true, value: null }) },
      } as unknown as IAutoMovieCompilerRequest;
      const binding = {
        selection: { target: "shot", id: "s0", scope: [] },
        scene: { target: "scene", id: "sc0", scope: [] },
        sceneName: null,
        environment: null,
        models,
        before: [],
        range: { start: exactSeconds(0), end: exactSeconds(3), events },
        staging: {
          selection: { target: "staging", id: "st0", scope: [] },
          tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
          replaces: new Map(),
          grounds: new Set(),
          asked: { staging: { target: "staging", id: "st0", scope: [] } },
          compiled: { motion, report: { statements: [] } },
        },
        shot: {
          type: "shot",
          id: "s0",
          name: null,
          source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 3 } },
          subjects: [],
          editorialMarkers: [],
          practicalSurfaces: [],
          surfaceGraphics: [],
          fonts: [],
          flames: [],
          events: Array.from({ length: count / 2 }, (_, i) => ({
            id: `c-${i}`,
            kind: "contact",
            subjects: [`prop-${2 * i}`, `prop-${2 * i + 1}`],
          })),
          placement: { type: "fixed", frame: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
          solve: { type: "continuous" },
          lens: { near: 0.1, far: 100, focalLength: 50, sensorWidth: 50, sensorHeight: 50, shiftX: 0, shiftY: 0 },
          focus: { type: "distance", metres: 4 },
          exposure: { aperture: 5.6, shutter: 0.02, iso: 100, circleOfConfusion: 0.03 },
          adjustments: [],
          clearance: { type: "refuse", radius: 0 },
          lightSet: null,
        },
      } as unknown as IBinding;
      const stages = prepareStages(request);
      const queries = {
        projection: (_req: unknown, lens: Parameters<typeof projection>[0]) => ({ success: true, value: projection(lens) }),
        exposure: (_req: unknown, input: Parameters<typeof exposure>[0]) => ({ success: true, value: exposure(input) }),
        placement: (_req: unknown, key: Parameters<typeof placeCamera>[0]) => ({ success: true, value: placeCamera(key) }),
      } as unknown as Parameters<typeof preparePlay>[2];
      const prepared = preparePlay(request, stages, queries, binding, edit.value, edit.value.spans[0]!);
      assert.ok(prepared.success);
      return { calls, contactsSize: prepared.value.contacts.size };
    };

    // All contacts at 0.5 s lie strictly before trim [1, 2): zero model product requests (vs 2N before).
    const trimmedOut = runPrepared(0.5);
    assert.equal(trimmedOut.calls.length, 0);
    assert.equal(trimmedOut.contactsSize, 0);

    // Moving the contacts inside [1, 2) requests acoustic + restExtent for all N subjects.
    const activeIn = runPrepared(1.5);
    assert.equal(activeIn.calls.length, 2 * count);
    assert.equal(activeIn.contactsSize, count);
  }
});
