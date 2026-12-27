import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieModelDeclaration, IAutoMovieModelPlace, IAutoMovieRigidTransform, IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";
import { createAdult } from "./internal/test/createAdult";
import { atMoment } from "./internal/test/trial/atMoment";
import { baseOf } from "./internal/test/trial/baseOf";
import { meetAt } from "./internal/test/trial/meetAt";
import { momentAt } from "./internal/test/trial/momentAt";
import { onBody } from "./internal/test/trial/onBody";
import { spanOf } from "./internal/test/trial/spanOf";
import { TRIAL_ORIGIN } from "./internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./internal/test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "./internal/test/trial/TRIAL_WORLD";

const frame = (translation: Partial<IAutoMovieVector3> = {}): IAutoMovieTransform => ({
  translation: { x: 0, y: 0, z: 0, ...translation }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
});

type Clear = IAutoMovieModelDeclaration.IAttachmentClear;

/**
 * A horse whose back is a ball of half a metre, 1 m up, on a joint that lies along the
 * world's axes turned a quarter about +X. Its tail hangs 2 m behind.
 */
const HORSE: IAutoMovieModelDeclaration = {
  ...box(), id: "horse", physics: { mass: 400, material: "leather" },
  parts: [
    { id: "back", shape: { type: "sphere", radius: 0.5 } },
    { id: "tail", shape: { type: "sphere", radius: 0.1 } },
    { id: "mane", drawn: true, shape: { type: "sphere", radius: 0.9 } },
  ],
  connections: [
    { parent: { part: null, offset: { y: 1 } }, child: { part: "back" } },
    { parent: { part: null, offset: { y: 1, z: -2 } }, child: { part: "tail" } },
  ],
  joints: [{
    id: "spine", kind: "hinge", at: { part: null, offset: { y: 1 }, turn: { x: 90 } }, carries: ["back"], travel: 10, reverse: 10,
  }],
  sites: [{ id: "withers", at: { part: "back", align: { y: "max" } }, surface: { type: "point" } }],
};

/** A saddle of a thin box, with a pommel that is only drawn. */
const saddle = (at: IAutoMovieTransform, clear?: Clear): IAutoMovieModelDeclaration => ({
  ...box(), id: "saddle",
  parts: [
    { id: "seat", shape: { type: "box", width: 0.4, height: 0.1, depth: 0.4 } },
    { id: "pommel", drawn: true, shape: { type: "sphere", radius: 0.3 } },
  ],
  sites: [{ id: "under", at: { part: "seat", align: { y: "min" }, turn: { z: 180 } }, surface: { type: "point" } }],
  attachment: {
    wearer: { type: "reference", target: "model", id: "horse" }, target: "joint", id: "spine", frame: at,
    ...(clear && { clear }),
  },
});

/** The turn by which the axes of the saddle lie along the world's while the joint is turned. */
const LEVEL: IAutoMovieTransform = { ...frame(), rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } };

/** Up in the world is -Z in the joint, which is turned by a quarter about +X. */
const UP: IAutoMovieVector3 = { x: 0, y: 0, z: -3 };

function withHorse(read: (compiler: AutoMovieCompiler) => void): void {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(HORSE).success);
    read(compiler);
  } finally {
    compiler.close();
  }
}

function seatOf(value: { model: { parts: readonly { id: string; transform: IAutoMovieTransform | null }[] } }): IAutoMovieVector3 {
  return value.model.parts.find(({ id }) => id === "seat")!.transform!.translation;
}

test("a box mounted by the middle of its bottom stands on the top of a table", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add({
      ...box(), id: "table", parts: [{ id: "top", shape: { type: "box", width: 1, height: 0.75, depth: 1 } }],
      connections: [{ parent: { part: null }, child: { part: "top", align: { y: "min" } } }],
      sites: [{ id: "plate", at: { part: "top", align: { y: "max" } }, surface: { type: "point" } }],
    }).success);
    const extent = compiler.model.product({
      ...box(), origin: { part: "shape", align: { y: "min" } }, stands: true,
      attachment: { wearer: { type: "reference", target: "model", id: "table" }, target: "site", id: "plate", frame: frame() },
    }, { type: "restExtent" });
    assert.ok(extent.success, JSON.stringify(extent));
    assert.ok(nclose(extent.value.min.y, 0.75, 1e-12));
    assert.ok(nclose(extent.value.max.y, 2.75, 1e-12));
  } finally {
    compiler.close();
  }
});

test("a saddle comes down on the back that is turned in its joint, from inside of it or from far", (): void => {
  withHorse((compiler) => {
    for (const height of [-0.3, 0, 5]) for (const gap of [0, 0.02]) {
      // Its frame is stated in the joint, whose -Z is up.
      const at: IAutoMovieTransform = { ...LEVEL, translation: { x: 0, y: 0, z: -height } };
      const mounted = compiler.model.compile(saddle(at, { parts: ["back"], toward: UP, gap }));
      assert.ok(mounted.success, JSON.stringify(mounted));
      // The back ends 1.5 m up, and the seat is 0.1 m thick. The drawn pommel meets nothing.
      assert.ok(vclose(seatOf(mounted.value), { x: 0, y: 1.5 + gap + 0.05, z: 0 }, 1e-6), JSON.stringify(seatOf(mounted.value)));
    }
  });
});

test("a mount that states no gap stays where its frame puts it", (): void => {
  withHorse((compiler) => {
    const mounted = compiler.model.compile(saddle(LEVEL));
    assert.ok(mounted.success, JSON.stringify(mounted));
    assert.ok(vclose(seatOf(mounted.value), { x: 0, y: 1, z: 0 }, 1e-12));
  });
});

test("a saddle that meets nothing stays at its frame, and the parts that are there still carry it", (): void => {
  withHorse((compiler) => {
    const missed = compiler.model.compile(saddle(LEVEL, { parts: ["tail"], toward: UP, gap: 0 }));
    assert.ok(!missed.success && missed.value !== null);
    assert.ok(vclose(seatOf(missed.value), { x: 0, y: 1, z: 0 }, 1e-12));
    assert.deepEqual(missed.errors.map(({ segments, reason }) => [segments, /No supporting contact for seat with \["tail"\]/.test(reason)]),
      [[["attachment", "clear"], true]]);
    // The mane is only drawn, and nobody has wings.
    const partly = compiler.model.compile(saddle(LEVEL, { parts: ["mane", "back", "wings"], toward: UP, gap: 0 }));
    assert.ok(!partly.success && partly.value !== null);
    assert.ok(vclose(seatOf(partly.value), { x: 0, y: 1.55, z: 0 }, 1e-6));
    assert.deepEqual(partly.errors.map(({ segments }) => segments), [0, 2].map((i) => ["attachment", "clear", "parts", i]));
  });
});

test("a saddle goes with the back that it lies on through a clip", (): void => {
  withHorse((compiler) => {
    const laid: IAutoMovieModelDeclaration = {
      ...saddle(LEVEL, { parts: ["back"], toward: UP, gap: 0 }), physics: { mass: 6, material: "leather" },
    };
    assert.ok(compiler.add(laid).success);
    /** Each one stands where its model does, so the saddle lies where it was let down. */
    const place = (id: string, site: string): IAutoMovieStagingBody => {
      const model = compiler.model.compile(id);
      assert.ok(model.success, JSON.stringify(model));
      const { frame: { translation: position, rotation } } = model.value.model.affordances.find((one: IAutoMovieModelPlace) => one.id === site)!;
      return {
        id, rig: { type: "reference", target: "model", id }, fixed: id === "horse",
        start: { in: TRIAL_WORLD, frame: site, place: { position, rotation } },
      };
    };
    const sways = (at: string, value: number) => ({ at: atMoment(at), values: [{ of: "spine", value }] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "rides", end: atMoment("end"), bodies: [place("horse", "withers"), place("saddle", "under")],
      statements: [
        momentAt("begin", 0), momentAt("left", 1), momentAt("end", 2),
        baseOf("walks", "horse", spanOf(atMoment("begin")), [sways("begin", 0), sways("left", 9), sways("end", -9)]),
        meetAt("lies", spanOf(atMoment("begin")), onBody("horse", "withers"), onBody("saddle", "under")),
      ],
    };
    const compiled = compiler.staging.compile({ staging });
    assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
    const frameAt = preparePlaces(compiled.value.motion);
    const seated: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(frameAt("horse", "spine", 0))(frameAt("saddle", null, 0));
    for (let step: number = 0; step <= 20; ++step) {
      const second: number = step / 10;
      const expected: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(frameAt("horse", "spine", second))(seated);
      const { position }: IAutoMovieRigidTransform = frameAt("saddle", null, second);
      assert.ok(vclose(position, expected.position, 2 * TRIAL_SETTING.tolerance.distance), `${second} s: ${JSON.stringify({ position, expected })}`);
    }
    // The top of the back lies 0.5 m over the joint, so 9 degrees carry it 78 mm to the side.
    const top = (second: number): number => AutoMovieGeometryRigidTransform.prepareCompose(frameAt("horse", "spine", second))({
      position: AutoMovieGeometryRigidTransform.prepareRelative(frameAt("horse", "spine", 0))({
        position: { x: 0, y: 1.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      }).position, rotation: { x: 0, y: 0, z: 0, w: 1 },
    }).position.x;
    assert.ok(nclose(Math.abs(top(1)), 0.5 * Math.sin(Math.PI / 20), TRIAL_SETTING.tolerance.distance));
    assert.ok(nclose(top(2), -top(1), 2 * TRIAL_SETTING.tolerance.distance));
  });
});

test("a cap comes down on the head of a person, however high it is held", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(createAdult("adult")).success);
    const cap = (y: number, gap: number | null): number => {
      const mounted = compiler.model.compile({
        ...box(), id: "cap", parts: [{ id: "seat", shape: { type: "box", width: 0.4, height: 0.1, depth: 0.4 } }],
        attachment: {
          wearer: { type: "reference", target: "human", id: "adult" }, target: "joint", id: "head", frame: frame({ y }),
          ...(gap !== null && { clear: { parts: ["head"], toward: { x: 0, y: 1, z: 0 }, gap } }),
        },
      });
      assert.ok(mounted.success, JSON.stringify(mounted));
      return seatOf(mounted.value).y;
    };
    const joint: number = cap(0, null);
    const rests: number = cap(0, 0);
    for (const height of [-0.2, 0.5]) assert.ok(nclose(cap(height, 0), rests, 1e-6));
    assert.ok(nclose(cap(0, 0.02), rests + 0.02, 1e-6));
    // The joint lies between the chin and the crown, which are 239 mm apart.
    const crown: number = rests - 0.05 - joint;
    assert.ok(crown > 0.1 && crown < 0.239, `${crown}`);
  } finally {
    compiler.close();
  }
});

test("a cap keeps the warnings of its wearer through edits, failed mounts and undo", () => {
  const compiler = new AutoMovieCompiler();
  const adult = createAdult("adult");
  const branches: IAutoMovieHumanBranch[] = ["missing", "gone"].map((anchor, i) => ({
    id: `crest${i}`, anchor, frame: TRIAL_ORIGIN,
    sections: [0, 0.1].map((at) => ({ at, outline: [
      { x: 0, y: 0.01 }, { x: -0.01, y: 0 }, { x: 0.01, y: 0 },
    ] })),
  }));
  const cap = (id: string) => compiler.model.compile({
    ...box(), id: "cap",
    attachment: {
      wearer: { type: "reference", target: "human", id: adult.id }, target: "joint", id, frame: frame(),
    },
  });
  try {
    assert.ok(compiler.replace([adult]).success);
    const clean = cap("head");
    assert.ok(clean.success);
    assert.ok(compiler.replace([{ ...adult, branches }]).success);
    const direct = compiler.model.product({ target: "human", id: adult.id }, { type: "humanoid" });
    assert.ok(direct.success);
    const told = direct.warnings?.filter(({ segments }) => segments.includes("branches"));
    assert.deepEqual(told?.map(({ producer, segments, severity }) => [producer, segments.slice(-3), severity]),
      [0, 1].map((index) => ["human.polygon", ["branches", index, "anchor"], "warning"]));
    for (const id of ["head", "missingJoint", "head"]) {
      const mounted = cap(id);
      assert.equal(mounted.success, id === "head");
      if (mounted.success) assert.deepEqual(mounted.value, clean.value);
      else assert.ok(mounted.errors.some(({ producer }) => producer === "model.attachment"));
      assert.deepEqual(mounted.warnings?.filter(({ segments }) => segments.includes("branches")), told);
    }
    assert.ok(compiler.replace([adult]).success);
    assert.deepEqual(cap("head"), clean);
  } finally {
    compiler.close();
  }
});

/** Where a link of a body stands at a second, or its root. */
function preparePlaces(motion: IAutoMovieStagedMotion): (body: string, link: string | null, second: number) => IAutoMovieRigidTransform {
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(prepared.success, JSON.stringify(prepared));
  const player = prepared.value;
  return (id, link, second) => {
    const body: number = motion.bodies.findIndex((one) => one.id === id);
    const place: number = link === null ? 0 : motion.bodies[body]!.rig.links.findIndex((one) => one.id === link);
    const sample = player.read({ second }).bodies[body];
    assert.ok(place >= 0 && sample?.type === "present");
    const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = sample.frames.subarray(7 * place, 7 * place + 7);
    return { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
  };
}
