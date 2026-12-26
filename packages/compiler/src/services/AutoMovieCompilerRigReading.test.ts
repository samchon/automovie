import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieLandmarkSet,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieSuppliedModel,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../AutoMovieCompiler";
import type { IRigReader } from "../internal/rig-reading/IRigReader";
import { DRAWN_READERS } from "../internal/rig-reading/DRAWN_READERS";
import { RIG_READERS } from "../internal/rig-reading/RIG_READERS";
import { readFigureRig } from "../internal/rig-reading/readFigureRig";
import { rigFinding } from "../internal/rig-reading/rigFinding";
import { DECLARATION_KINDS } from "../internal/session/DECLARATION_KINDS";
import { createSession } from "../internal/session/createSession";
import { productionServices } from "../internal/session/productionServices";
import { createAdult } from "../internal/test/createAdult";
import { stillFilm } from "../internal/test/stillFilm";
import type { IAutoMovieCompilerGenerator } from "../session";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "./AutoMovieCompilerRigReading";

const lever: IAutoMovieRig = {
  type: "rig", id: "lever", links: [{ id: "post", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
  joints: [{
    id: "pivot", parent: "post", child: "arm",
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -40, most: 40 }, rest: 0 }] },
  }],
};

/** 2 kg in a box of 0.2 by 0.4 by 0.6 m, with its middle 1 m above the ground. */
const crate: IAutoMovieModelDeclaration = {
  type: "model", id: "crate", name: "Crate", draw: { family: "crate", units: {} },
  physics: { material: "wood" },
  parts: [{ id: "block", mass: 2, shape: { type: "box", width: 0.2, height: 0.4, depth: 0.6 } }],
  connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "block" } }],
};

/** The same box on a hinge whose axis points against X, with a grip on its far face. */
const flap: IAutoMovieModelDeclaration = {
  ...crate, id: "flap",
  joints: [{ id: "swing", kind: "hinge", at: { part: null, offset: { x: 0.5, y: 1 }, turn: { z: 90 } }, carries: ["block"], travel: 80, reverse: 10 }],
  sites: [
    { id: "grip", at: { part: "block", align: { x: "max" }, turn: { z: -90 } }, surface: { type: "rectangle", width: 0.1, depth: 0.2 } },
    { id: "foot", at: { part: null, offset: { z: 2 } }, surface: { type: "point" } },
  ],
};

const still = { x: 0, y: 0, z: 0, w: 1 };

/** 6 kg that turn about a post, 0.5 m from it, as a rig that comes from outside. */
const gate: IAutoMovieSuppliedModel = {
  type: "supplied-model", id: "gate",
  source: { type: "rig", entity: {
    sites: [],
    root: { id: "post", frame: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
    joints: [{
      parent: "post", child: "wing", frame: { position: { x: 0, y: 1, z: 0 }, rotation: still },
      motion: { type: "axes", axes: [
        { id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -15, most: 90 }, rest: 0, damping: 2 },
      ] },
    }],
    bodies: [{
      link: "wing", parts: [], body: { mass: 6, centerOfMass: { x: 0.5, y: 0, z: 0 } }, inertia: { x: 0.2, y: 0.3, z: 0.4 },
      shapes: [{
        kind: "box", id: "panel", material: "wood", halfExtents: { x: 0.5, y: 0.4, z: 0.02 },
        transform: { position: { x: 0.5, y: 0, z: 0 }, rotation: still },
      }],
    }],
  } },
};

/** A session with the reading installed in it. */
interface IReading {
  /** The names of what the reading computed, one entry for each run. */
  readonly made: readonly string[];
  submit(node: IAutoMovieDeclaration): void;
  read(target: IAutoMovieDeclaration["type"], id: string, location?: IAutoMovieCompilerLocation, options?: AutoMovieCompilerRigReading.IOptions): IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;
  close(): void;
}

function open(...nodes: readonly IAutoMovieDeclaration[]): IReading {
  const made: string[] = [];
  const session = createSession({}, productionServices);
  const records = AutoMovieCompilerRecording.create({ registry: session.database });
  const run = AutoMovieCompilerRigReading.install({
    records: {
      record: (definition) => records.record({
        ...definition,
        compute(context, input) {
          made.push(definition.name);
          return definition.compute(context, input);
        },
      }),
    },
    readers: RIG_READERS,
    resolveReader: (target) =>
      DECLARATION_KINDS.has(target) ? undefined : (readFigureRig as IRigReader),
    drawn: DRAWN_READERS,
  });
  const submit = (...all: readonly IAutoMovieDeclaration[]): void => {
    assert.ok(session.database.submit("", all).success);
  };
  submit(...nodes);
  return {
    made,
    submit,
    read(target, id, location, options) {
      const result = session.open("").run<ReturnType<typeof run>, never>({}, (context) => ({
        success: true,
        value: run(context, { type: "reference", target, id, location }, options),
      }));
      assert.ok(result.success);
      return result.value;
    },
    close: () => session.database.close(),
  };
}

function rigOf(node: IAutoMovieDeclaration): IAutoMovieRig {
  const reading = open(node);
  const result = reading.read(node.type, node.id);
  reading.close();
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

/** Frame of each link in the root while each joint rests. */
function framesOf(rig: IAutoMovieRig): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([[
    rig.links[0]!.id, { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
  ]]);
  for (const joint of rig.joints ?? [])
    frames.set(joint.child, AutoMovieGeometryRigidTransform.prepareCompose(frames.get(joint.parent)!)(joint.frame));
  return frames;
}

function near(actual: Readonly<IAutoMovieVector3>, expected: Readonly<IAutoMovieVector3>): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(nclose(actual[axis], expected[axis], 0.001), `${axis}: ${actual[axis]} is not ${expected[axis]}`);
}

describe("The rig of a declaration", (): void => {
  test("a declared rig keeps its links and joints", (): void => {
    const rig = rigOf(lever);
    assert.deepEqual(rig.links.map((link) => link.id), ["post", "arm"]);
    assert.deepEqual(rig.joints, lever.joints);
  });

  test("a keypoint picture comes through from a declared rig and from what a model states", (): void => {
    const picture = (joint: string): IAutoMovieLandmarkSet => ({
      id: "one-point", label: "One point", points: [{ id: "tip", source: [{ type: "joint", joint, offset: { x: 0, y: 0.4, z: 0 }, weight: 1 }] }],
      layers: [[{ type: "disc", at: "tip", radius: 4, color: [1, 0, 0] }]],
    });
    assert.deepEqual(rigOf({ ...lever, landmarks: [picture("arm")] }).landmarks, [picture("arm")]);
    assert.deepEqual(rigOf({ ...flap, rig: { landmarks: [picture("swing")] } }).landmarks, [picture("swing")]);
  });

  test("a model without a joint is one link with its mass about its own centre", (): void => {
    const rig = rigOf(crate);
    assert.deepEqual(rig.links.map((link) => link.id), ["root"]);
    assert.equal(rig.joints?.length ?? 0, 0);
    const { mass, solids } = rig.links[0]!;
    assert.ok(mass !== null && nclose(mass.mass, 2, 0.001));
    near(mass.centre, { x: 0, y: 1, z: 0 });
    // 2 / 12 kg times the squares of the two sides across each axis.
    near(mass.moments, { x: 0.52 / 6, y: 0.4 / 6, z: 0.2 / 6 });
    near(mass.products, { x: 0, y: 0, z: 0 });
    assert.deepEqual(solids.map((solid) => [solid.id, solid.material]), [["block", "wood"]]);
    // A box is drawn as the box that it is.
    assert.ok(nclose(rig.links[0]!.drawn!, 0, 0.001));
  });

  test("a model that weighs nothing by its statement has an unknown mass", (): void => {
    assert.equal(rigOf({ ...crate, physics: null, parts: [{ id: "block", shape: crate.parts[0]!.shape }] }).links[0]!.mass, null);
  });

  test("a hinge carries mass, solids and sites in its own turned frame", (): void => {
    const rig = rigOf(flap);
    assert.deepEqual(rig.links.map((link) => link.id), ["root", "swing"]);
    const { motion } = rig.joints![0]!;
    assert.ok(motion.type === "axes");
    assert.deepEqual(motion.axes.map(({ motion: way, range, rest }) => [way, range, rest]), [["turn", { least: -10, most: 80 }, 0]]);
    const { mass, solids } = rig.links[1]!;
    assert.ok(mass !== null);
    // The link's X is the model's Y and its Y is the model's -X, so the middle lies 0.5 m along Y.
    near(mass.centre, { x: 0, y: 0.5, z: 0 });
    near(mass.moments, { x: 0.4 / 6, y: 0.52 / 6, z: 0.2 / 6 });
    assert.ok(solids[0]!.kind === "box");
    near(solids[0]!.transform.position, { x: 0, y: 0.5, z: 0 });
    assert.equal(rig.links[0]!.mass?.mass, 0);

    const frames = framesOf(rig);
    const places = new Map((rig.sites ?? []).map((site) => {
      assert.ok(site.on.type === "link");
      return [site.id, { link: site.on.id, frame: AutoMovieGeometryRigidTransform.prepareCompose(frames.get(site.on.id)!)(site.on.frame) }];
    }));
    assert.deepEqual([...places.keys()], ["grip", "foot"]);
    assert.equal(places.get("grip")!.link, "swing");
    near(places.get("grip")!.frame.position, { x: 0.1, y: 1, z: 0 });
    // The outward normal of the far face is the model's X.
    near(AutoMovieGeometryQuaternion.rotateVector(places.get("grip")!.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 });
    assert.equal(places.get("foot")!.link, "root");
    near(places.get("foot")!.frame.position, { x: 0, y: 0, z: 2 });
  });

  test("other names of the parts change only the names", (): void => {
    const renamed = JSON.parse(JSON.stringify(flap).replaceAll('"swing"', '"q7"').replaceAll('"grip"', '"m2"').replaceAll('"block"', '"b"')) as IAutoMovieModelDeclaration;
    assert.equal(
      JSON.stringify(rigOf(renamed)),
      JSON.stringify(rigOf(flap)).replaceAll('"swing"', '"q7"').replaceAll('"grip"', '"m2"').replaceAll('"block"', '"b"'),
    );
  });

  test("a wheel of 20 teeth turns one of 40 half as far the other way", (): void => {
    const mesh = {
      type: "sum", id: "mesh", range: { least: 0, most: 0 },
      terms: [{ coordinate: { of: "large" }, factor: 40 }, { coordinate: { of: "small" }, factor: 20 }],
    } as const;
    const rig = rigOf({ ...crate, id: "gears", joints: [
      { id: "small", kind: "hinge", at: { part: null }, carries: ["block"], travel: 360 },
      { id: "large", kind: "hinge", at: { part: null, offset: { x: 3 } }, carries: [] },
    ], rig: { couplings: [mesh] } });
    assert.deepEqual(rig.couplings, [mesh]);
    const { motion } = rig.joints!.find(({ id }) => id === "large")!;
    assert.ok(motion.type === "axes");
    assert.deepEqual(motion.axes[0]!.range, { least: -180, most: 0 });
  });

  test("what the declaration states for its rig is laid over what is made", (): void => {
    const stated = (least: number): IAutoMovieModelDeclaration => ({
      ...flap,
      rig: {
        coordinates: [{ coordinate: { of: "swing" }, range: { least, most: 20 } }],
        sites: [{ id: "edge", at: { part: "block", align: { x: "min" } }, surface: { type: "point" } }],
        ends: [{ id: "reach", from: "root", site: "edge" }],
      },
    });
    const rig = rigOf(stated(-5));
    const { motion } = rig.joints![0]!;
    assert.ok(motion.type === "axes");
    assert.deepEqual(motion.axes[0]!.range, { least: -5, most: 20 });
    // The end rests where the hinge at rest puts the near face.
    near(rig.ends![0]!.rest.position, { x: -0.1, y: 1, z: 0 });
    const reading = open(stated(-11));
    const wider = reading.read("model", "flap");
    reading.close();
    assert.ok(!wider.success);
    assert.deepEqual(wider.errors.map((error) => [error.kind, error.segments]), [["range", ["rig", "coordinates", 0, "range"]]]);
    // The rig comes all the same, with the measured end of the range.
    const kept = wider.value!.joints![0]!.motion;
    assert.ok(kept.type === "axes");
    assert.deepEqual(kept.axes[0]!.range, { least: -10, most: 20 });
    assert.deepEqual(wider.value!.links, rig.links);
  });

  test("a declared rig with a fault comes with its findings", (): void => {
    const faulty: IAutoMovieRig = { ...lever, ends: [{
      id: "reach", from: "post", site: "hook", rest: { position: { x: 0, y: 1, z: 0 }, rotation: still },
    }] };
    const reading = open(faulty);
    const result = reading.read("rig", "lever");
    reading.close();
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["reference", ["ends", 0, "site"]]]);
    assert.deepEqual(result.value!.joints, lever.joints);
  });

  test("the friction that a part measured stands before that of its material", (): void => {
    const rig = rigOf({ ...crate, parts: [{ ...crate.parts[0]!, friction: [{ against: "steel", static: 0.31, kinetic: 0.31, source: "test" }] }] });
    const own = rig.materials?.find((material) => material.id === rig.links[0]!.solids[0]!.material);
    assert.equal(own?.id, "block#surface");
    assert.deepEqual(own.pairs?.filter((pair) => pair.with === "steel"), [{ with: "steel", friction: 0.31 }]);
  });

  test("a rope between two parts moves by itself, and the link that draws it is measured without it", (): void => {
    const rig = rigOf({
      // The common wood states no density, so the whole is weighed and the rope takes the rest.
      ...crate, physics: { material: "wood", mass: 2.1 },
      lines: [{
        id: "rope", radius: 0.004, length: 1.5,
        from: { part: "block", align: { x: "max" } }, to: { part: null, offset: { x: 1.1, y: 1 } },
        matter: { stretch: null, bend: 0, twist: 0, damping: 0.1, source: "test" },
      }],
    });
    const [cord] = rig.loose!;
    assert.ok(cord?.type === "cord" && cord.id === "rope");
    const last: number = cord.rest.length - 3;
    near({ x: cord.rest[0]!, y: cord.rest[1]!, z: cord.rest[2]! }, { x: 0.1, y: 1, z: 0 });
    // Without a load it is straight and 1.5 m long, so its end lies beyond the hold 1 m away.
    near({ x: cord.rest[last]!, y: cord.rest[last + 1]!, z: cord.rest[last + 2]! }, { x: 1.6, y: 1, z: 0 });
    assert.deepEqual(cord.fixed.map(({ link, points }) => [link, [...points]]), [["root", [0, last / 3]]]);
    const [x, y, z, ...far] = cord.fixed[0]!.at!;
    near({ x: x!, y: y!, z: z! }, { x: 0.1, y: 1, z: 0 });
    near({ x: far[0]!, y: far[1]!, z: far[2]! }, { x: 1.1, y: 1, z: 0 });
    assert.ok(nclose(rig.links[0]!.drawn!, 0, 0.001));
  });

  test("a supplied model gives the links, limits, masses and solids of its own rig", (): void => {
    const rig = rigOf(gate);
    assert.deepEqual(rig.links.map((link) => link.id), ["post", "wing"]);
    const { parent, child, frame, motion } = rig.joints![0]!;
    assert.deepEqual([parent, child], ["post", "wing"]);
    near(frame.position, { x: 0, y: 1, z: 0 });
    assert.ok(motion.type === "axes");
    // The joint comes with all that is stated for it.
    assert.deepEqual(motion.axes, [{
      id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -15, most: 90 }, rest: 0, damping: 2,
    }]);
    const { mass, solids } = rig.links[1]!;
    assert.ok(mass !== null && nclose(mass.mass, 6, 0.001));
    near(mass.centre, { x: 0.5, y: 0, z: 0 });
    near(mass.moments, { x: 0.2, y: 0.3, z: 0.4 });
    assert.ok(solids[0]!.kind === "box");
    near(solids[0]!.transform.position, { x: 0.5, y: 0, z: 0 });
    // Its panel inherits the sound and both dry friction coefficients of the material.
    assert.deepEqual(rig.materials, [{ id: "wood", friction: 0.5, sliding: 0.3, acoustic: "wood" }]);
  });

  test("a figure and its skin have the one rig that the figure makes", (): void => {
    const adult = createAdult("adult");
    const rig = rigOf(adult);
    assert.equal(rig.id, "adult");
    assert.ok(nclose(rig.links.reduce((sum, { mass }) => sum + mass!.mass, 0), 75, 0.001));
    const skin = rigOf({ type: "skin", id: "suit", human: adult, detail: "draw" });
    assert.deepEqual(skin, { ...rig, id: "suit" });
  });

  test("a figure whose weight cannot be is moved without one, and that is told", (): void => {
    const reading = open({ ...createAdult("sketch"), massKg: -1 });
    const result = reading.read("human", "sketch");
    reading.close();
    assert.ok(result.success);
    assert.ok(result.value.links.length > 0 && result.value.links.every(({ mass }) => mass === null));
    assert.ok(result.warnings?.some(({ producer }) => producer === "human.segments"));
  });

  test("an environment is one link that never moves", (): void => {
    const rig = rigOf({ type: "environment", id: "yard", seed: 1, entries: [] });
    assert.deepEqual(rig.links, [{ id: "ground", mass: null, solids: [] }]);
    assert.equal(rig.joints, undefined);
  });

  test("a name that is not declared and a declaration that is no body have no rig", (): void => {
    const reading = open(lever, stillFilm(100, 0));
    const absent = reading.read("rig", "winch");
    const film = reading.read("sequence", "film");
    reading.close();
    assert.ok(!absent.success && !film.success);
    assert.deepEqual([absent.value, film.value], [null, null]);
    assert.equal(absent.errors[0]?.kind, "reference");
    assert.deepEqual(absent.errors[0]?.feasible, { kind: "alternatives", values: ["lever"] });
    assert.equal(film.errors[0]?.kind, "unsupported");
  });

  test("a rig is made once for all who name it and again only when it changes", (): void => {
    const reading = open(crate);
    const [here, there] = [3, 8].map((line): IAutoMovieCompilerLocation => ({ file: "crate.ts", line, column: 1 }));
    const first = reading.read("model", "crate", here);
    const second = reading.read("model", "crate", there);
    assert.ok(first.success && second.success);
    const once: number = reading.made.length;
    assert.equal(new Set(reading.made).size, once);
    assert.deepEqual(first.value.location, here);
    assert.deepEqual(second.value.location, there);
    assert.deepEqual({ ...second.value, location: here }, first.value);
    const physical = reading.read("model", "crate", here, { drawn: false });
    assert.ok(physical.success);
    assert.equal(reading.made.length, once);
    const block = crate.parts[0]!;
    reading.submit({ ...crate, parts: [{ ...block, color: "#ff0000" }] });
    assert.deepEqual(reading.read("model", "crate", here, { drawn: false }), physical);
    assert.equal(reading.made.length, once);
    // The scene changed, but equal measured offsets keep the merged rig.
    assert.deepEqual(reading.read("model", "crate", here), first);
    assert.deepEqual(reading.made.slice(once), ["rigReading.drawn"]);
    const afterColour: number = reading.made.length;
    reading.submit({ ...crate, parts: [{ ...block, mass: 3 }] });
    const heavier = reading.read("model", "crate");
    reading.close();
    assert.ok(heavier.success && nclose(heavier.value.links[0]!.mass!.mass, 3, 0.001));
    assert.ok(reading.made.slice(afterColour).includes("rigReading.rig"));
  });

  test("public model-reference staging skips rigReading.drawn without clearance and computes it once per distinct model when clearance is requested", (): void => {
    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const ref = { type: "reference", target: "model", id: "crate" } as const;
    const baseStaging = (
      id: string,
      clearance: { readonly margin: number } | null,
    ) => ({
      type: "staging" as const,
      id,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance,
      end: { type: "instant" as const, id: "stop" },
      bodies: [
        { id: "a", rig: ref, fixed: true, start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
        { id: "b", rig: ref, fixed: true, start: { in: { type: "world" as const }, place: { position: { x: 2, y: 0, z: 0 }, rotation: still } } },
      ],
      statements: [{ type: "instant" as const, id: "stop", at: { type: "second" as const, second: 1 } }],
    });
    try {
      assert.ok(
        compiler.replace([
          crate,
          baseStaging("no-clear", null),
          baseStaging("with-clear", { margin: 0.01 }),
        ]).success,
      );
      // Without clearance across two bodies sharing `crate`: 0 drawn computations.
      assert.ok(compiler.staging.motion({ staging: "no-clear" }).success);
      assert.equal(executed.filter((n) => n === "rigReading.drawn" || n === "rigReading.withDrawn").length, 0);

      // With clearance across two bodies sharing `crate`: exactly 1 drawn computation for `crate`, 0 extra on repeat.
      executed.length = 0;
      assert.ok(compiler.staging.motion({ staging: "with-clear" }).success);
      assert.equal(executed.filter((n) => n === "rigReading.drawn").length, 1);
      executed.length = 0;
      assert.ok(compiler.staging.motion({ staging: "with-clear" }).success);
      assert.equal(executed.filter((n) => n === "rigReading.drawn").length, 0);
    } finally {
      compiler.close();
    }
  });

  test("edited model, figure, garment and dressing rigs match fresh sessions, and broken joints report findings on drawn reads", (): void => {
    const fabric: IAutoMovieGarmentFabric = {
      id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0.03,
    };
    const tube: IAutoMovieGarmentDeclaration = {
      type: "garment", id: "tube", name: "tube", density: fabric.density, spacing: 0.06,
      pieces: (["front", "back"] as const).map((id) => ({
        id,
        grain: { x: 0, y: 3 },
        placement: { translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 }, turn: { y: id === "front" ? 0 : 180 } },
        runs: [
          { id: "waist", from: { x: 0.15, y: 0 }, allowance: 0, opening: "waist" },
          { id: "left", from: { x: -0.15, y: 0 }, allowance: 0 },
          { id: "hem", from: { x: -0.15, y: -0.2 }, allowance: 0, opening: "hem" },
          { id: "right", from: { x: 0.15, y: -0.2 }, allowance: 0 },
        ],
      })),
      seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
        id: a!,
        a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
        b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
      })),
      holds: [{ opening: "waist", level: -0.25 }],
    };
    const post = (): Pick<IAutoMovieModelProducts.IPolygonModule, "indices" | "positions"> => {
      const positions: number[] = [];
      const indices: number[] = [];
      for (const y of [0.7, 1.2])
        for (let side: number = 0; side < 12; ++side)
          positions.push(
            0.06 * AutoMovieGeometryMath.cos((Math.PI * side) / 6),
            y,
            -0.06 * AutoMovieGeometryMath.sin((Math.PI * side) / 6),
          );
      positions.push(0, 0.7, 0, 0, 1.2, 0);
      for (let side: number = 0; side < 12; ++side) {
        const next: number = (side + 1) % 12;
        indices.push(side, next, next + 12, side, next + 12, side + 12, 24, next, side, 25, side + 12, next + 12);
      }
      return { positions, indices };
    };
    const dressingOf = (stretch: number): IAutoMovieDressing => ({
      type: "dressing",
      id: "stand",
      wearer: { type: "surface", ...post(), joints: {} },
      layers: [{ id: "tube", garment: tube, at: { x: 0, y: 1.25, z: 0 }, fabric, clearance: 0.002, stretch }],
    });

    const cases: readonly {
      readonly target: IAutoMovieDeclaration["type"];
      readonly id: string;
      readonly before: IAutoMovieDeclaration;
      readonly after: IAutoMovieDeclaration;
    }[] = [
      {
        target: "model",
        id: "crate",
        before: crate,
        after: { ...crate, parts: [{ ...crate.parts[0]!, mass: 4 }] },
      },
      {
        target: "human",
        id: "adult",
        before: createAdult("adult"),
        after: { ...createAdult("adult"), massKg: 82 },
      },
      {
        target: "garment",
        id: "tube",
        before: tube,
        after: { ...tube, density: 0.35 },
      },
      {
        target: "dressing",
        id: "stand",
        before: dressingOf(0.05),
        after: dressingOf(0.08),
      },
    ];

    for (const item of cases) {
      const edited = open(item.before);
      const fresh = open(item.after);
      try {
        assert.ok(edited.read(item.target, item.id).success);
        edited.submit(item.after);
        assert.deepEqual(
          edited.read(item.target, item.id),
          fresh.read(item.target, item.id),
          item.target,
        );
      } finally {
        edited.close();
        fresh.close();
      }
    }

    // A broken model whose joints product cannot compile reports findings on drawn reads rather than silent empty success.
    const broken: IAutoMovieModelDeclaration = {
      ...crate,
      id: "broken-crate",
      parts: [{ id: "block", mass: -1, shape: { type: "box", width: -1, height: 0.4, depth: 0.6 } }],
    };
    const reading = open(broken);
    try {
      const res = reading.read("model", "broken-crate");
      assert.ok(!res.success);
      assert.ok(res.errors.length > 0);
    } finally {
      reading.close();
    }
  });

  describe.each(["orchard", "toString", "constructor"])("custom rig dispatch for %s", (name: string): void => {
    // A production can extend the declaration union without changing the compiler.
    const node = { type: name, id: "lever" } as IAutoMovieDeclaration;
    const generator: IAutoMovieCompilerGenerator = {
      products: { [name]: ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
      install: () => () => ({ product: () => assert.fail("The reader needs no model product.") }),
    };
    test.each(["resolved", "registered", "missing"])("uses only %s readers", (mode: string): void => {
      const session = createSession({ generators: [generator] }, productionServices);
      const calls: string[] = [];
      const reader: IRigReader = (_request, key) => {
        calls.push(key.target);
        return { success: true, value: lever };
      };
      try {
        const read = AutoMovieCompilerRigReading.install({
          records: AutoMovieCompilerRecording.create({ registry: session.database }),
          readers: mode === "registered" ? { [name]: reader } : {},
          resolveReader(target) {
            calls.push(`resolve:${target}`);
            return mode === "resolved" ? reader : undefined;
          },
        });
        assert.ok(session.database.submit("", [node]).success);
        const result = session.open("").run({}, (context) => {
          const ref = { type: "reference", target: node.type, id: node.id } as const;
          const plain = read(context, ref, { drawn: false });
          const drawn = read(context, ref);
          return { success: true, value: { plain, drawn } };
        });
        assert.ok(result.success);
        const { plain, drawn } = result.value;
        assert.deepEqual({ ...drawn, warnings: drawn.warnings ?? [] }, { ...plain, warnings: plain.warnings ?? [] });
        if (mode === "missing") {
          assert.ok(!plain.success);
          assert.equal(plain.value, null);
          assert.deepEqual(plain.errors.map(({ kind }) => kind), ["unsupported"]);
          assert.deepEqual(calls, [`resolve:${name}`]);
        } else {
          assert.ok(plain.success);
          assert.deepEqual(plain.value, lever);
          assert.deepEqual(calls, mode === "resolved" ? [`resolve:${name}`, name] : [name]);
        }
      } finally {
        session.database.close();
      }
    });
  });

  test("a registered offset reader keeps missing measurements beside rig warnings on demand", (): void => {
    const session = createSession({}, productionServices);
    const uncertain = rigFinding({
      kind: "missing", severity: "warning", segments: ["mass"], value: null,
      expected: "A measured mass", reason: "No mass was measured.", fix: "Weigh the part.",
    });
    const missing = rigFinding({
      kind: "missing", severity: "warning", segments: ["joints"], value: null,
      expected: "Joint offsets", reason: "No offsets were measured.", fix: "Supply joint offsets.",
    });
    let reads: number = 0;
    try {
      const read = AutoMovieCompilerRigReading.install({
        records: AutoMovieCompilerRecording.create({ registry: session.database }),
        readers: { model: () => ({ success: true, value: lever, warnings: [uncertain] }) },
        drawn: {
          model() {
            ++reads;
            return { success: true, value: { post: 0.25 }, warnings: [uncertain, missing] };
          },
        },
      });
      assert.ok(session.database.submit("", [crate]).success);
      const result = session.open("").run({}, (context) => {
        const ref = { type: "reference", target: "model", id: "crate" } as const;
        const plain = read(context, ref, { drawn: false });
        assert.equal(reads, 0);
        const drawn = read(context, ref);
        assert.deepEqual(read(context, ref), drawn);
        return { success: true, value: { plain, drawn } };
      });
      assert.ok(result.success);
      const { plain, drawn } = result.value;
      assert.ok(plain.success && drawn.success);
      assert.equal(reads, 1);
      assert.equal(plain.value.links[0]!.drawn, undefined);
      assert.equal(drawn.value.links[0]!.drawn, 0.25);
      assert.deepEqual(plain.warnings, [uncertain]);
      assert.deepEqual(drawn.warnings, [uncertain, missing]);
    } finally {
      session.database.close();
    }
  });

  test("dispatches purely through caller-registered readers and drawn-offset readers when no table is provided", (): void => {
    const bareSession = createSession({}, productionServices);
    const customSession = createSession({}, productionServices);
    const bare = AutoMovieCompilerRigReading.install({
      records: AutoMovieCompilerRecording.create({ registry: bareSession.database }),
    });
    const custom = AutoMovieCompilerRigReading.install({
      records: AutoMovieCompilerRecording.create({ registry: customSession.database }),
      readers: {
        model: (_request, key) => ({
          success: true,
          value: {
            type: "rig",
            id: key.id,
            links: [
              {
                id: "root",
                mass: {
                  mass: 1,
                  centre: { x: 0, y: 0, z: 0 },
                  moments: { x: 1, y: 1, z: 1 },
                  products: { x: 0, y: 0, z: 0 },
                },
                solids: [],
              },
            ],
            sites: [],
            materials: [],
          },
        }),
      },
      drawn: {
        model: () => ({ success: true, value: { root: 0.25 } }),
      },
    });
    try {
      assert.ok(bareSession.database.submit("", [crate]).success);
      assert.ok(customSession.database.submit("", [crate]).success);
      const refused = bareSession.open("").run({}, (context) => ({
        success: true,
        value: bare(context, { type: "reference", target: "model", id: "crate" }),
      }));
      assert.ok(refused.success);
      assert.equal(refused.value.success, false);
      assert.equal(refused.value.errors[0]?.kind, "unsupported");

      const registered = customSession.open("").run({}, (context) => ({
        success: true,
        value: custom(context, { type: "reference", target: "model", id: "crate" }),
      }));
      assert.ok(registered.success && registered.value.success);
      assert.equal(registered.value.value.links[0]?.drawn, 0.25);
    } finally {
      bareSession.database.close();
      customSession.database.close();
    }
  });
});
