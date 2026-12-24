import assert from "node:assert/strict";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { playMovement } from "./playMovement";
import { playgroundEntityPlan } from "./playgroundEntityPlan";
import { describe, test } from "vitest";

import { MotionInventory } from "../../motions/package/MotionInventory";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { SCENES_BLADES } from "../../scenes/data/SCENES_BLADES";
import { formatSceneChain } from "../../scenes/formatSceneChain";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { TakeCompute } from "../../takes/package/TakeCompute";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { performerModel } from "./performerModel";
import { PlaygroundObjects } from "./PlaygroundObjects";

describe("PlaygroundObjects", (): void => {
  test("a refused model leaves the other admitted prop available", (): void => {
    const { object } = SceneBuild;
    const result = PlaygroundObjects.props([
      object("unknown-seat", "createSeat", "unpublished-seat-form", 0, 0),
      object("chair", "createSeat", "dining", 2, 0, 0, 0, { mass: 5 }),
    ], []);
    assert(!result.success && result.value !== null);
    assert.deepEqual(result.value.props?.map(({ id }) => id), ["chair"]);
    assert(result.value.models.has("chair"));
    assert(!result.value.models.has("unknown-seat"));
    const [finding] = result.errors;
    assert(finding?.domain === "archetype");
    assert.equal(finding.location?.subject, "unknown-seat");
    assert.equal(finding.value, "unpublished-seat-form");
  });

  test("a missing wearer preserves the prop at its authored placement", (): void => {
    const prop = SceneBuild.object("loose-prop", "createSeat", "dining", 2, 1, 0, 0, { mass: 5 });
    const result = PlaygroundObjects.props([{
      ...prop,
      worn: {
        subject: "missing-wearer",
        bone: "hips",
        offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }], []);
    assert(!result.success);
    const [placed] = result.value.props ?? [];
    assert.equal(placed?.id, prop.subject);
    assert.equal(placed?.worn, undefined);
    assert(result.value.models.has(prop.subject));
    assert.deepEqual(
      result.errors.map(({ path, location, value }) => ({ path, location, value })),
      [{ path: "worn.subject", location: { subject: prop.subject }, value: "missing-wearer" }],
    );
  });
  /**
   * A costume piece fitted to its wearer is built to that wearer's body and
   * worn on the part it covers.
   *
   * Scenarios:
   *
   * 1. A helmet and a cuirass fitted to a 1.86 m man, and a cuirass fitted to
   *    a 1.70 m woman, each ride the bone they cover on their own wearer.
   * 2. The two cuirasses differ in size and hang differently, since their
   *    wearers differ.
   * 3. A cuirass listed after a mail shirt of the same wearer closes on the
   *    outside of the mail, and one listed before it on the body.
   */
  test("fits each costume piece to its own wearer", (): void => {
    const performers: IPlaygroundComposition.IPerformer[] = [
      SceneBuild.person("ser", "m2", 0, 0, 0, []),
      SceneBuild.person("ada", "f1", 0, 2, 180, []),
    ];
    const objects: IPlaygroundComposition.IObject[] = [
      SceneBuild.fitted("ser-helmet", "closedHelmet", "ser", undefined, { thickness: 0.002, pad: 0.015 }),
      SceneBuild.fitted("ser-cuirass", "cuirass", "ser"),
      SceneBuild.fitted("ada-cuirass", "cuirass", "ada"),
    ];
    const staged = PlaygroundObjects.props(
      objects,
      performers,
    );
    assert(staged.success && staged.value.props !== undefined);
    const props = staged.value.props;
    const expected = [
      { wearer: "ser", bone: "head" },
      { wearer: "ser", bone: "chest" },
      { wearer: "ada", bone: "chest" },
    ];
    expected.forEach(
      ({ wearer, bone }, i: number): void => {
        const seat = props[i]!.mate;
        assert.ok(seat?.type === "segment");
        assert.equal(seat.wearer, wearer, `${objects[i]!.subject} wearer`);
        assert.equal(seat.bone, bone, `${objects[i]!.subject} bone`);
      },
    );
    assert.notDeepEqual(
      staged.value.models.get("ser-cuirass")?.dimensions,
      staged.value.models.get("ada-cuirass")?.dimensions,
      "each cuirass is built to its own body",
    );
    const compiler = new AutoMovieCompiler();
    try {
      const roots = compiler.replace([...staged.value.models.values()].map((model) => model.declaration));
      assert.ok(roots.success);
      const participants = performers.map((person) => ({
        id: person.subject, location: playMovement.location, actions: [],
        source: {
          type: "spawn" as const,
          frame: playgroundEntityPlan.placement(person),
          subject: performerModel.person(person.body, person.subject),
        },
      }));
      const prepared = compiler.motion.author.prepare({
        type: "performance", id: "costumes", location: playMovement.location,
        performers: participants, props,
      });
      assert.ok(prepared.success);
      const offsets = participants.map(({ id, source }) => {
        const placed = prepared.value.prop(`${id}-cuirass`, { filmSecond: 0 });
        assert.ok(placed.success);
        return AutoMovieGeometryRigidTransform.prepareCompose(
          AutoMovieGeometryRigidTransform.inverse(source.frame),
        )(placed.value);
      });
      assert.notDeepEqual(offsets[0], offsets[1], "each cuirass hangs on its own body");
    } finally {
      compiler.close();
    }

    const mail = SceneBuild.fitted("ser-mail", "mail", "ser");
    const cuirass = SceneBuild.fitted("ser-cuirass", "cuirass", "ser");
    const sizes = (order: readonly IPlaygroundComposition.IObject[]) => {
      const layered = PlaygroundObjects.props(order, performers);
      assert(layered.success);
      const { props: worn, models } = layered.value;
      assert.deepEqual(worn?.map(({ mate }) => mate?.type === "segment" && mate.bone), ["chest", "chest"]);
      const of = (id: string) => {
        const { width, depth, thickness } = models.get(id)!.dimensions;
        assert(width !== undefined && depth !== undefined && thickness !== undefined);
        return { width, depth, thickness };
      };
      return { mail: of("ser-mail"), cuirass: of("ser-cuirass") };
    };
    const over = sizes([mail, cuirass]);
    const under = sizes([cuirass, mail]);
    // Each wall lies outside the surface it was built to, on both sides.
    for (const axis of ["width", "depth"] as const) {
      const inside: number = over.cuirass[axis] - 2 * over.cuirass.thickness;
      assert.ok(Math.abs(inside - over.mail[axis]) < 1e-9, `the cuirass closes on the mail's ${axis}`);
      const bare: number = under.cuirass[axis] - 2 * under.cuirass.thickness;
      assert.ok(Math.abs(bare - (over.mail[axis] - 2 * over.mail.thickness)) < 1e-9, `the bare cuirass closes on the body's ${axis}`);
    }
  });

  /**
   * A page builds a fitted piece from the measure its take records, and never
   * without one.
   *
   * Scenarios:
   *
   * 1. `SceneArchetype.drawn` builds one fitted helmet in two sizes for two
   *    wearers' recorded measures.
   * 2. With no measure recorded for the wearer, building it is refused.
   */
  test("draws a fitted piece to its take's recorded measure", (): void => {
    const helmet: IPlaygroundComposition.IObject = SceneBuild.fitted(
      "ser-helmet",
      "closedHelmet",
      "ser",
      undefined,
      { thickness: 0.002, pad: 0.015 },
    );
    const compiler = new AutoMovieCompiler();
    const [larger, smaller] = (() => {
      try {
        return ["m2", "f1"].map((body) => {
          const measured = compiler.model.product(
            performerModel.person(body, "ser"),
            { type: "measure" },
          );
          assert.ok(measured.success, JSON.stringify(measured));
          return SceneArchetype.drawn(helmet, [
            { subject: "ser", measure: measured.value },
          ], [helmet]).dimensions;
        });
      } finally {
        compiler.close();
      }
    })();
    assert.notDeepEqual(larger, smaller);
    assert.throws(
      (): unknown => SceneArchetype.drawn(helmet, [{ subject: "ser" }], [helmet]),
      /whose body measure was not given/,
    );
  });

  /**
   * What is wrong with one thing takes nothing else out of the take.
   *
   * Scenarios:
   *
   * 1. A cuirass whose model has errors is drawn beside its wearer. It stands where it is
   *    placed, and a finding says so after the errors of its model.
   * 2. A cuirass of a kind that nobody makes has no model. Its wearer is drawn alone.
   * 3. Every other piece is prepared beside a piece without a model.
   * 4. What is mounted on a thing with a faulty model stands still with it, and what stands
   *    beside the two is played.
   */
  test("draws the wearer and every piece that has a model, and names what is wrong", (): void => {
    const cuirass: IPlaygroundComposition.IObject = SceneBuild.fitted(
      "cuirass",
      "cuirass",
      "ser",
    );
    const composition: IPlaygroundComposition = {
      version: 3,
      seed: "armour-admission",
      performers: [
        SceneBuild.person("ser", "m1", 0, 0, 0, [SceneBuild.act("stand", { hold: 0.5 })]),
      ],
      mutuals: [],
      objects: [cuirass],
    };
    const response = structuredClone(TakeCompute.answer({
      kind: "take",
      fps: 24,
      composition: {
        ...composition,
        objects: [{ ...cuirass, params: { mass: 2, thickness: 0.1, pad: 0.02 } }],
      },
    }));
    assert.ok(response.kind === "refusal" && response.value !== null);
    assert.deepEqual(response.value.figures.map(({ subject }) => subject), ["ser"]);
    assert.deepEqual(response.value.props, ["cuirass"], "a piece with a faulty model is drawn");
    const errors = response.refusal.errors ?? [];
    assert.deepEqual(errors.slice(0, 2).map((error) => [error.domain, error.path]), [
      ["compiler", "$.draw.fixed.mass"],
      ["compiler", "$.draw.fixed.thickness"],
    ]);
    assert.match(errors[0]?.reason ?? "", /derived mass/);
    assert.equal(errors.filter(({ location, reason }) =>
      location?.subject === "cuirass" && reason.includes("stands where it is placed")).length, 1);

    const unknown = structuredClone(TakeCompute.answer({
      kind: "take",
      fps: 24,
      composition: { ...composition, objects: [{ ...cuirass, kind: "retiredCuirass" }] },
    }));
    assert.ok(unknown.kind === "refusal" && unknown.value !== null);
    assert.deepEqual(unknown.value.figures.map(({ subject }) => subject), ["ser"]);
    assert.deepEqual(unknown.value.props, []);
    assert.equal(unknown.refusal.axis, "kind");
    assert.equal(unknown.refusal.value, "retiredCuirass");
    assert.ok(unknown.refusal.alternatives.includes("cuirass"));

    const helmet = SceneBuild.fitted("helmet", "closedHelmet", "ser", undefined, {
      thickness: 0.002,
      pad: 0.015,
    });
    const partial = PlaygroundObjects.props(
      [{ ...cuirass, kind: "retiredCuirass" }, helmet],
      composition.performers,
    );
    assert(!partial.success);
    assert.deepEqual([...partial.value.models.keys()], ["helmet"]);
    assert.deepEqual(partial.value.props?.map(({ id }) => id), ["helmet"]);
    assert.equal(partial.errors[0]?.location?.subject, "cuirass");

    const table = SceneBuild.object("table", "createTable", "desk", 0, 0, 0, 0, { length: 1.4, mass: -1 });
    const carried = PlaygroundObjects.props([
      { ...SceneBuild.object("lamp", "createLight", "tableLamp", 0, 0, 0, 0, { mass: 0.81 }),
        mounted: { prop: "table", point: "top", offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      table,
      SceneBuild.object("chair", "createSeat", "dining", 2, 0, 0, 0, { mass: 5 }),
    ], []);
    assert(!carried.success);
    assert.deepEqual([...carried.value.still].sort((a, b) => a.localeCompare(b)), ["lamp", "table"]);
    assert.deepEqual([...carried.value.models.keys()], ["lamp", "table", "chair"]);
    assert.deepEqual(carried.value.props?.map(({ id }) => id), ["chair"]);
  });

  test("generated seats and chains share collision-free source bindings", (): void => {
    const { act, object, person, seat } = SceneBuild;
    const composition: IPlaygroundComposition = {
      version: 3,
      seed: "source-binding-collision",
      performers: [person("readResult", "m1", 1, 0, 0, [
        act("everydaySit", { seat: seat("warnings"), descent: 0.6, forward: 0.15, settle: 0.25, hold: 0.5 }),
      ])],
      mutuals: [],
      objects: [
        object("warnings", "createSeat", "dining", 0, 0),
        object("warnings_", "createSeat", "dining", 2, 0),
      ],
    };
    const code = formatSceneChain(composition, {
      rows: { everydaySit: MotionInventory.templates.get("everydaySit")!.source },
      mutuals: [],
    });
    assert.match(code, /const warnings: IAutoMovieError\[\] =/);
    assert.match(code, /const warnings_ = .*AutoMovieArchetypeSeat\.create\(/);
    assert.match(code, /const warnings__ = .*AutoMovieArchetypeSeat\.create\(/);
    assert.match(code, /const readResult_ = AutoMovieMotionHumanChain\.subject\("readResult", location\)/);
    assert.match(code, /const warnings_Seat0 = AutoMovieMotionHumanObject\.prepareSeat\("warnings"\);/);
    assert.match(code, /seat: warnings_Seat0/);
  });

  test("generated vehicle keys stop at the first unplaced joint cue", (): void => {
    const code: string = formatSceneChain({
      version: 3,
      seed: "source-joint-clock",
      performers: [],
      mutuals: [],
      objects: [{
        ...SceneBuild.stock("car", "sedan", 0, 0),
        trajectory: { cruise: 1, legs: [{ kind: "straight", length: 4 }] },
        joints: { driverDoor: [
          { seconds: 0, value: 0 },
          { seconds: [{ of: "door-open", event: "start" }], value: 25 },
          { seconds: 4, value: 40 },
        ] },
      }],
    }, { rows: {}, mutuals: [] });
    assert.match(code, /declare const carJoint0Key1Time: number \| undefined;/);
    assert.match(code, /\{ seconds: carJoint0Key1Time, value: 25 \}/);
    assert.match(code, /if \(seconds === undefined\) break;\n\s+keys.push\(\{ seconds, value \}\);/);
    assert.match(code, /declare const carRide: IRide;/);
    assert.match(code, /cues\["car:trajectory"\] = carInstants;/);
    assert.match(code, /cues\["car:gaits"\] = carGaits;/);
    assert.match(code, /^\s+cues,$/m);
  });

  test("keeps a free prop when the authored carrier site is absent", (): void => {
    const composition = SCENES_BLADES.find(({ id }) => id === "sword-drill")?.composition;
    const objects = composition?.objects;
    const stored = objects?.find(({ subject }) => subject === "swordA");
    assert(composition && objects && stored?.sheath);
    const blade: IPlaygroundComposition.IObject = { ...stored, sheath: { ...stored.sheath, mouth: "absent" } };
    const result = PlaygroundObjects.props(
      objects.map((object) => object === stored ? blade : object),
      composition.performers,
    );
    const staged = result.value.props?.find(({ id }) => id === blade.subject);
    assert(staged);
    assert.equal(staged.mounted, undefined);
    assert.equal(staged.mate?.type, "socket");
    const compiler = new AutoMovieCompiler();
    try {
      const roots = compiler.replace([...result.value.models.values()].map((model) => model.declaration));
      assert.ok(roots.success);
      const prepared = compiler.motion.author.prepare({
        type: "performance", id: "missing-mouth", location: playMovement.location,
        performers: composition.performers.map((person) => ({
          id: person.subject, location: playMovement.location, actions: [],
          source: {
            type: "spawn", subject: performerModel.person(person.body, person.subject),
            frame: playgroundEntityPlan.placement(person),
          },
        })),
        props: result.value.props,
      });
      assert(!prepared.success);
      const finding = prepared.errors.find(
        (error) => error.domain === "compiler" && error.producer === "motion.prop" && error.kind === "parameter",
      );
      assert(finding);
      assert.equal(finding.segments[0], "props");
      assert.equal(finding.segments[2], "mate");
      assert.equal(finding.value, blade.subject);
    } finally {
      compiler.close();
    }
  });
});
