import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieMotionHumanRest } from "@automovie/interface";
import type { AutoMovieMotionHumanHandling } from "@automovie/motions";

import { MotionInventory } from "./MotionInventory";

/**
 * The type check fails here when the package exports a public action template
 * `PUBLIC_NAMES` does not name, so binding it is part of the change that
 * exports it, as CI's test build checks this file.
 */
const complete: MotionInventory.IPublicNamesComplete =
  MotionInventory.PUBLIC_NAMES;

describe("MotionInventory.templates", () => {
  /**
   * Every public action template plays under its own gallery name.
   *
   * `PUBLIC_NAMES` is typed from the package's exports, so the type check
   * fails on a public template it does not name. This case fails when an
   * internal motion or another public template takes that name instead, so
   * the name a scene writes plays the public template with its own
   * parameters.
   */
  test("binds each public template under its own name", () => {
    const wrong: string[] = [];
    for (const [owner, members] of Object.entries(complete))
      for (const [member, name] of Object.entries(
        members as Record<string, string>,
      )) {
        const expression: string = `${owner}.${member}`;
        const source: MotionInventory.ISource | undefined =
          MotionInventory.templates.get(name)?.source;
        if (source?.expression !== expression || source.public !== true)
          wrong.push(`${name}: ${source?.expression ?? "unbound"}, not ${expression}`);
      }
    assert.deepEqual(wrong, []);
  });

  // A name bound twice would play whichever template was declared last.
  test("binds no name twice", () => {
    const names: string[] = MotionInventory.actions.map(({ name }) => name);
    assert.deepEqual(names.filter((name, index) => names.indexOf(name) !== index), []);
  });

  test("each template and set of fixed inputs has one gallery name", () => {
    const variants: Map<string, MotionInventory.IBinding[]> = new Map();
    for (const binding of MotionInventory.templates.values()) {
      const { expression, fixed } = binding.source;
      const siblings: MotionInventory.IBinding[] = variants.get(expression) ?? [];
      for (const other of siblings)
        assert.notDeepEqual(fixed, other.source.fixed, `${binding.name} duplicates ${other.name}`);
      siblings.push(binding);
      variants.set(expression, siblings);
    }
  });

  test("keeps declared input checks and presentation families on each binding", () => {
    for (const [name, paths] of [
      ["crabWalk", ["params.to"]],
      ["photograph", ["params.prop", "params.target"]],
      ["assistedTransferBody", ["params.from", "params.to", "params.clasp", "params.role", "params.partner"]],
    ] as const) {
      const binding = MotionInventory.templates.get(name);
      assert.ok(binding);
      const bound = binding.bind({});
      assert.ok(!bound.success);
      assert.deepEqual(bound.errors.map((error) => error.domain === "constraint" ? error.path : error.domain), paths);
    }
    assert.equal(MotionInventory.templates.get("handOnHeart")?.family, "emblem");
    assert.equal(MotionInventory.templates.get("highFive")?.family, "touch");
  });

  test("accepts current contact targets and rejects incomplete saved or current inputs", () => {
    const kiss = MotionInventory.templates.get("kiss")!;
    const timing = { approach: 0.5, hold: 0.8, withdraw: 0.5 };
    assert.ok(kiss.bind({ ...timing, target: { type: "site", entity: "b", site: "cheekLeft" } }).success);
    for (const input of [{ partner: "b" }, { target: { type: "site" } }, { target: null }])
      assert.ok(!kiss.bind({ ...timing, ...input }).success);
  });

  test("names every input a blow, pour or stage prop owes, and takes one that has them", () => {
    const face = { type: "site", entity: "b", site: "face" };
    for (const [name, params, fields] of [
      ["closeStrike", { technique: "horizontalElbow" }, ["target", "outcome", "arm"]],
      ["footStrike", { target: face, outcome: { type: "land" }, leg: "rear", technique: "elbow" }, ["technique"]],
      ["jab", { target: face }, ["outcome"]],
      ["pour", { source: "jug", target: "cup" }, ["timing"]],
      ["stageProp", { prop: "fixture" }, ["beat"]],
    ] as const) {
      const bound = MotionInventory.templates.get(name)!.bind(params);
      assert.ok(!bound.success, name);
      assert.deepEqual(
        bound.errors.map((error) => error.domain === "constraint" ? error.path : error.domain),
        fields.map((field) => `params.${field}`), name,
      );
    }
    const fist = { fist: { type: "site", site: "chin" } };
    const guards = { lead: fist, rear: fist };
    const thrown = { target: face, outcome: { type: "land" } };
    for (const [name, params] of [
      ["footStrike", { ...thrown, leg: "lead", technique: "side" }],
      ["stageProp", { beat: "linked", prop: "fixture" }],
      ["jab", thrown],
      ["jab", { ...thrown, body: { type: "entered", props: {} }, gloves: { left: guards, right: guards } }],
    ] as const) {
      const bound = MotionInventory.templates.get(name)!.bind(params);
      assert.ok(bound.success, `${name}: ${JSON.stringify(bound.success ? null : bound.errors)}`);
    }
  });

  test("plays an agreed action under the program its partners look for", () => {
    const hold = {
      type: "grip", effector: { type: "hand", side: "left", surface: "palm" },
      on: { type: "site", entity: "b", site: "chest" },
    };
    const escort = {
      approach: 0.4, hold: 2, withdraw: 0.4,
      holder: { performer: "a", action: "hold1" }, hostage: { performer: "b", action: "held1" },
      route: { target: { type: "root", entity: "b" } }, holds: [hold], follows: [hold],
    };
    for (const [name, role] of [["hostageHold", "holder"], ["held", "hostage"]] as const) {
      const bound = MotionInventory.templates.get(name)!.bind(escort);
      assert.ok(bound.success);
      const { timing } = bound.value.law;
      assert.ok(timing.type === "agreed");
      assert.equal(timing.role, role);
      assert.equal(bound.value.name, timing.roles[role]!.action);
    }
  });

  test("putDown binds the playing that carries the grasp demand", () => {
    const placement: AutoMovieMotionHumanHandling.IPutDown = {
      type: "world",
      prop: "cup",
      hand: "left",
      releaseSeconds: 0.2,
      setback: 0.05,
      retreat: 0.05,
      to: { x: 0, y: 0.8, z: 0.3 },
    };
    const bound = MotionInventory.templates.get("putDown")?.bind(placement);
    assert.ok(bound?.success);
    assert.equal(bound.value.name, "putDown");
    const work = bound.value.binding?.groups?.work;
    assert.equal(work?.length, 1);
    const place = work?.[0];
    assert.ok(place?.type === "custodyPlace");
    assert.equal(place.props.prop, "cup");
    assert.equal(place.props.side, "left");
  });

  /**
   * A gallery stance binds a public template with its own fixed parameters
   * over the author's, and leaves the author's record unchanged.
   */
  test("binds thinking as the rest template with an authored hold and fixed hand placements", () => {
    const thinking = MotionInventory.templates.get("thinking");
    const rest = MotionInventory.templates.get("rest");
    assert.ok(thinking);
    assert.ok(rest);

    const authored = { hold: 1.5 } satisfies Pick<
      IAutoMovieMotionHumanRest.IParams & { hold: number },
      "hold"
    >;
    const bound = thinking.bind(authored);
    const resting = rest.bind({
      hold: 1.5,
      left: "elbowSupport",
      right: "chinRest",
    } satisfies IAutoMovieMotionHumanRest.IParams & { hold: number });
    assert(bound.success && resting.success);
    const playing = bound.value;

    assert.equal(playing.name, "thinking");
    assert.deepEqual(playing.law, resting.value.law);
    assert.deepEqual(playing.binding, resting.value.binding);
    assert.deepEqual(authored, { hold: 1.5 });
  });
});
