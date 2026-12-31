import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapDrift } from "./ISurfaceGapDrift";
import type { ISurfaceGapDriftKnown } from "./ISurfaceGapDriftKnown";
import type { ISurfaceGapDriftRow } from "./ISurfaceGapDriftRow";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import { createSurfaceGap } from "./createSurfaceGap";
import { createSurfaceGapWorkspace } from "./createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "./prepareSurfaceGap";
import { readSurfaceGapDrift } from "./readSurfaceGapDrift";

type Source = IAutoMovieRigSolid | ISurfaceGapPoints;

/** Motion of B against A: the velocity of its material at its own place, and its turn. */
interface IMotion {
  readonly v: IAutoMovieVector3;
  readonly w: IAutoMovieVector3;
}

/** Two surfaces with the place of A at the origin and that of B the gap above it. */
interface ITouch {
  readonly first: Source;
  readonly placeA: IAutoMovieRigidTransform;
  readonly second: Source;
  readonly placeB: IAutoMovieRigidTransform;
  readonly gap: number;
  /** Turns that keep a shared part together. */
  readonly spins: readonly IAutoMovieVector3[];
  /** Velocity of the place over A and of the normal, solved by hand for this pair. */
  readonly rates: (motion: IMotion) => { readonly over: IAutoMovieVector3; readonly turn: IAutoMovieVector3 };
  /** Lengths of the half extents of the shared part. */
  readonly extents: readonly number[];
  readonly crossed: boolean;
}

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const ZERO = at(0, 0, 0), UP = at(0, 1, 0);
const X = at(1, 0, 0), Z = at(0, 0, 1);
const place = (position: IAutoMovieVector3 = ZERO, rotation: IAutoMovieQuaternion = STILL): IAutoMovieRigidTransform => ({ position, rotation });
const about = (x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.prepareAxisAngle(at(x, y, z))(degrees);
/** Lays the length of a capsule or a cylinder along x. */
const LYING = about(0, 0, 1, 90);
const base = { id: "solid", material: "wood", transform: place() };
const ball = (radius: number): IAutoMovieRigSolid => ({ ...base, kind: "sphere", radius });
const box = (x: number, y: number, z: number): IAutoMovieRigSolid => ({ ...base, kind: "box", halfExtents: at(x, y, z) });
const capsule = (halfLength: number, radius: number): IAutoMovieRigSolid => ({ ...base, kind: "capsule", halfLength, radius });
const cylinder = (halfLength: number, radius: number): IAutoMovieRigSolid => ({ ...base, kind: "cylinder", halfLength, radius });
const balls = (middles: readonly IAutoMovieVector3[], radius: number): ISurfaceGapPoints =>
  ({ kind: "points", parts: middles.map((middle) => [middle]), radius, disc: null });

/** A box as a closed mesh of twelve triangles. */
function boxMesh(x: number, y: number, z: number): IAutoMovieRigSolidMesh {
  const positions: number[] = [], indices: number[] = [];
  for (let i = 0; i < 8; ++i) positions.push(i & 1 ? x : -x, i & 2 ? y : -y, i & 4 ? z : -z);
  for (const [a, b, c, d] of [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]] as const)
    indices.push(a, b, c, a, c, d);
  return { ...base, kind: "mesh", positions: Float64Array.from(positions), indices: Uint32Array.from(indices), closed: true };
}

/** A level square two sizes wide in `2 n^2` triangles. */
function sheet(n: number, size: number): IAutoMovieRigSolidMesh {
  const positions: number[] = [], indices: number[] = [];
  for (let i = 0; i <= n; ++i)
    for (let j = 0; j <= n; ++j) positions.push((-1 + 2 * i / n) * size, 0, (-1 + 2 * j / n) * size);
  for (let i = 0; i < n; ++i)
    for (let j = 0; j < n; ++j) {
      const a = i * (n + 1) + j, d = a + n + 1;
      indices.push(a, a + 1, d + 1, a, d + 1, d);
    }
  return { ...base, kind: "mesh", positions: Float64Array.from(positions), indices: Uint32Array.from(indices), closed: false };
}

const FREE: readonly IAutoMovieVector3[] = [X, UP, Z, at(0.4, -0.6, 0.9)];
const SINGLE = { spins: FREE, extents: [], crossed: false } as const;

/** Rate at which a normal fixed to B turns, `w x n`. */
const lean = ({ w }: IMotion): IAutoMovieVector3 => AutoMovieGeometryVector3.cross(w, UP);
/** Velocity in the plane of touch of a middle of B that lies `radius` above its place. */
function middleOf(motion: IMotion, radius: number): IAutoMovieVector3 {
  const { x, z } = AutoMovieGeometryVector3.add(motion.v, AutoMovieGeometryVector3.scale(lean(motion), radius));
  return at(x, 0, z);
}

/**
 * All pairs with their rates.
 *
 * @param d The gap over the size.
 * @param s The size, metres.
 */
function touches(d: number, s: number): Record<string, ITouch> {
  const gap = d * s;
  const tilt = 30 * Math.PI / 180, sine = Math.sin(tilt), cosine = Math.cos(tilt);
  /** A cylinder of radius 0.4 and half length 0.5, leaning by 30 degrees, with the highest place of its rim at the origin. */
  const leaning = {
    first: cylinder(0.5 * s, 0.4 * s),
    placeA: place(at(-(-sine * 0.5 + cosine * 0.4) * s, -(cosine * 0.5 + sine * 0.4) * s, 0), about(0, 0, 1, 30)),
  };
  // Seen along the axis, a middle that lies `h` above the rim is `R + sine h` from the axis, and the nearest place of the rim
  // follows it at the angle around the axis.
  const rim = (motion: IMotion): number =>
    middleOf(motion, 0.2 * s).z * 0.4 / (0.4 + sine * (0.2 + d));
  const skew = 50 * Math.PI / 180;
  const floors: Record<string, Pick<ITouch, "first" | "placeA">> = {
    "a box": { first: box(s, 0.5 * s, s), placeA: place(at(-0.13 * s, -0.5 * s, -0.07 * s)) },
    "2 triangles": { first: sheet(1, s), placeA: place(at(-0.13 * s, 0, -0.07 * s)) },
    "200 triangles": { first: sheet(10, s), placeA: place(at(-0.13 * s, 0, -0.07 * s)) },
  };
  const out: Record<string, ITouch> = {
    // The middles are r + R + d apart, and the normal lies along them.
    "a ball on a ball": {
      first: ball(0.5 * s), placeA: place(at(0, -0.5 * s, 0)), second: ball(0.3 * s), placeB: place(at(0, (0.3 + d) * s, 0)), gap, ...SINGLE,
      rates: (motion) => {
        const turn = AutoMovieGeometryVector3.scale(middleOf(motion, 0.3 * s), 1 / ((0.8 + d) * s));
        return { over: AutoMovieGeometryVector3.scale(turn, 0.5 * s), turn };
      },
    },
    // Along the cylinder the place follows the middle, and around it as between two balls.
    "a ball on a lying cylinder": {
      first: cylinder(s, 0.5 * s), placeA: place(at(0.2 * s, -0.5 * s, 0), LYING), second: ball(0.3 * s), placeB: place(at(0, (0.3 + d) * s, 0)), gap, ...SINGLE,
      rates: (motion) => {
        const { x, z } = middleOf(motion, 0.3 * s);
        return { over: at(x, 0, 0.5 * z / (0.8 + d)), turn: at(0, 0, z / ((0.8 + d) * s)) };
      },
    },
    "a ball on the rim of a leaning cylinder": {
      ...leaning, second: ball(0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0)), gap, ...SINGLE,
      // The rim is sharp, so the normal follows the way from the place to the middle.
      rates: (motion) => {
        const over = at(0, 0, rim(motion));
        return { over, turn: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(middleOf(motion, 0.2 * s), over), 1 / ((0.2 + d) * s)) };
      },
    },
    // The normal stays square to the capsule, which runs across the rim there.
    "a capsule on the rim of a leaning cylinder": {
      ...leaning, second: capsule(0.4 * s, 0.2 * s), placeB: place(at(0.1 * s, (0.2 + d) * s, 0), LYING), gap, ...SINGLE,
      rates: (motion) => {
        const over = at(0, 0, rim(motion));
        return { over, turn: at(-motion.w.z, 0, (middleOf(motion, 0.2 * s).z - over.z) / ((0.2 + d) * s)) };
      },
    },
    // One axis rests along x. The other one runs along (cos, 0, sin) at the height H. The normal stays square to both, and the
    // place is where they cross seen along it.
    "a capsule across a capsule": {
      first: capsule(0.7 * s, 0.3 * s), placeA: place(at(0.1 * s, -0.3 * s, 0), LYING),
      second: capsule(0.6 * s, 0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0), AutoMovieGeometryQuaternion.multiply(about(0, 1, 0, -50), LYING)), gap, ...SINGLE,
      rates: (motion) => {
        const { x, z } = middleOf(motion, 0.2 * s);
        const cotangent = Math.cos(skew) / Math.sin(skew);
        const turn = motion.w.x - motion.w.z * cotangent;
        return { over: at(x + cotangent * ((0.5 + d) * s * turn - z), 0, 0.3 * s * turn), turn: at(0, 0, turn) };
      },
    },
    // Both ends of the length belong to B.
    "a cylinder along a longer one": {
      first: cylinder(s, 0.3 * s), placeA: place(at(-0.1 * s, -0.3 * s, 0), LYING),
      second: cylinder(0.4 * s, 0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0), LYING), gap,
      spins: [X], extents: [0.4 * s], crossed: true,
      rates: (motion) => {
        const turn = middleOf(motion, 0.2 * s).z / ((0.5 + d) * s);
        return { over: at(motion.v.x, 0, 0.3 * s * turn), turn: at(0, 0, turn) };
      },
    },
    // One end belongs to each, so the middle goes half as fast along them.
    "a cylinder along a part of another one": {
      first: cylinder(s, 0.3 * s), placeA: place(at(-0.75 * s, -0.3 * s, 0), LYING),
      second: cylinder(0.4 * s, 0.2 * s), placeB: place(at(0.15 * s, (0.2 + d) * s, 0), LYING), gap,
      spins: [X], extents: [0.25 * s], crossed: true,
      rates: (motion) => {
        const turn = middleOf(motion, 0.2 * s).z / ((0.5 + d) * s);
        return { over: at(motion.v.x / 2, 0, 0.3 * s * turn), turn: at(0, 0, turn) };
      },
    },
    // They share 0.4 by 0.4. Along x only the border of B moves. Turning about the middle tilts that border, and the middle of
    // what is left goes aside by a twelfth of the width squared over the length.
    "a box over the edge of a box": {
      first: box(s, 0.5 * s, s), placeA: place(at(-0.8 * s, -0.5 * s, 0)),
      second: box(0.3 * s, 0.1 * s, 0.2 * s), placeB: place(at(0.1 * s, (0.1 + d) * s, 0)), gap,
      spins: [UP], extents: [0.2 * Math.SQRT2 * s, 0.2 * Math.SQRT2 * s], crossed: false,
      rates: ({ v, w }) => ({ over: at(v.x / 2, 0, v.z - w.y * 0.4 * s / 12), turn: ZERO }),
    },
  };
  for (const [name, floor] of Object.entries(floors)) {
    out[`a ball on ${name}`] = {
      ...floor, second: ball(0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0)), gap, ...SINGLE,
      rates: (motion) => ({ over: middleOf(motion, 0.2 * s), turn: ZERO }),
    };
    // It rolls, slides and turns about its middle.
    out[`a lying cylinder on ${name}`] = {
      ...floor, second: cylinder(0.4 * s, 0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0), LYING), gap,
      spins: [X, UP], extents: [0.4 * s], crossed: false,
      rates: (motion) => ({ over: middleOf(motion, 0.2 * s), turn: ZERO }),
    };
    // What lies wholly on the face moves with its own surface.
    out[`a coin on ${name}`] = {
      ...floor, second: cylinder(0.1 * s, 0.3 * s), placeB: place(at(0, (0.1 + d) * s, 0)), gap,
      spins: [UP], extents: [0.3 * s, 0.3 * s], crossed: false,
      rates: ({ v }) => ({ over: at(v.x, 0, v.z), turn: ZERO }),
    };
    // The furthest of (0.3, 0), (-0.2, 0.25) and (-0.1, -0.25) is the second, and square to it the others reach 0.075 over its length.
    out[`three corners on ${name}`] = {
      ...floor, second: balls([at(0.3 * s, 0, 0), at(-0.2 * s, 0, 0.25 * s), at(-0.1 * s, 0, -0.25 * s)], 0.1 * s),
      placeB: place(at(0, (0.1 + d) * s, 0)), gap,
      spins: [UP], extents: [Math.hypot(0.2, 0.25) * s, 0.075 / Math.hypot(0.2, 0.25) * s], crossed: false,
      rates: ({ v }) => ({ over: at(v.x, 0, v.z), turn: ZERO }),
    };
  }
  // A sharp edge along x: the place follows the middle along it alone.
  for (const [name, first] of [["box", box(0.5 * s, 0.2 * s, 0.2 * s)], ["mesh", boxMesh(0.5 * s, 0.2 * s, 0.2 * s)]] as const)
    out[`a ball on the sharp edge of a ${name}`] = {
      first, placeA: place(at(0.1 * s, -0.2 * Math.SQRT2 * s, 0), about(1, 0, 0, 45)),
      second: ball(0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0)), gap, ...SINGLE,
      rates: (motion) => {
        const { x, z } = middleOf(motion, 0.2 * s);
        return { over: at(x, 0, 0), turn: at(0, 0, z / ((0.2 + d) * s)) };
      },
    };
  // Six triangles meet under it, and together they are flat.
  out["a ball on an inner corner of a level mesh"] = {
    first: sheet(10, s), placeA: place(), second: ball(0.2 * s), placeB: place(at(0, (0.2 + d) * s, 0)), gap, ...SINGLE,
    rates: (motion) => ({ over: middleOf(motion, 0.2 * s), turn: ZERO }),
  };
  return out;
}

/** Common frames, with positions in sizes. */
const POSES: readonly IAutoMovieRigidTransform[] = [
  place(),
  place(at(0.3, -2, 1), about(1, 2, 3, 40)),
  place(at(1e4, -1e4, 1e4), about(-2, 1, 0.5, 160)),
];

function prepare(source: Source): ISurfaceGapBody {
  const read = prepareSurfaceGap(source);
  assert.ok(read.success, JSON.stringify(read));
  return read.value;
}

function within(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number, said: string): void {
  const off = AutoMovieGeometryVector3.distance(actual, expected);
  assert.ok(off <= tolerance, `${said}: ${JSON.stringify(actual)} is ${off} from ${JSON.stringify(expected)}, over ${tolerance}`);
}

function velocityOf(rows: readonly ISurfaceGapDriftRow[], { v, w }: IMotion): IAutoMovieVector3 {
  return rows.reduce((sum, { axis, linear, angular }) => AutoMovieGeometryVector3.addScaled(sum, axis, AutoMovieGeometryVector3.dot(linear, v) + AutoMovieGeometryVector3.dot(angular, w)), ZERO);
}

/** Compare the rates with those solved by hand, in every pose and with either surface first. */
function check(name: string, touch: ITouch, s: number): void {
  /** Most that the stated error may allow for a metre a second. */
  const loose = 1e-3;
  /** Sizes within which the place is known. */
  const aside = 1e-6;
  const { gap, spins, rates } = touch;
  const bodies = [prepare(touch.first), prepare(touch.second)] as const;
  const work = createSurfaceGapWorkspace(bodies);
  for (const [k, pose] of POSES.entries()) {
    const turned = (vector: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(pose.rotation, vector);
    const origin = AutoMovieGeometryVector3.scale(pose.position, s);
    const [placeA, placeB] = [touch.placeA, touch.placeB].map(({ position, rotation }) =>
      place(AutoMovieGeometryVector3.add(origin, turned(position)), AutoMovieGeometryQuaternion.multiply(pose.rotation, rotation))) as [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
    const normal = turned(UP);
    for (const swapped of [false, true]) {
      const said = `${name}, gap ${gap}, pose ${k}${swapped ? ", swapped" : ""}`;
      const out = createSurfaceGap();
      const answer: ISurfaceGapDrift = swapped
        ? readSurfaceGapDrift(bodies[1], placeB, bodies[0], placeA, work, out)
        : readSurfaceGapDrift(bodies[0], placeA, bodies[1], placeB, work, out);
      assert.ok(answer.type === "known", `${said}: ${JSON.stringify(answer)}`);
      assert.ok(Math.abs(out.distance - gap) <= 1e-7 * s, `${said}: gap ${out.distance}`);
      within(out.normal, AutoMovieGeometryVector3.scale(normal, swapped ? -1 : 1), 1e-6, `${said}, normal`);
      within(swapped ? out.pointB : out.pointA, origin, aside * s, `${said}, place of A`);
      within(swapped ? out.pointA : out.pointB, AutoMovieGeometryVector3.addScaled(origin, normal, gap), aside * s, `${said}, place of B`);

      const { error, extents, crossed } = answer;
      assert.equal(crossed, touch.crossed, said);
      assert.equal(extents.length, touch.extents.length, said);
      for (const [i, extent] of extents.entries()) {
        assert.ok(Math.abs(AutoMovieGeometryVector3.length(extent) - touch.extents[i]!) <= 1e-6 * s, `${said}: extent ${AutoMovieGeometryVector3.length(extent)}`);
        assert.ok(Math.abs(AutoMovieGeometryVector3.dot(extent, normal)) <= 1e-6 * s, said);
      }
      if (extents.length === 2)
        assert.ok(Math.abs(AutoMovieGeometryVector3.dot(extents[0]!, extents[1]!)) <= 1e-9 * AutoMovieGeometryVector3.length(extents[0]!) * AutoMovieGeometryVector3.length(extents[1]!), said);
      assert.ok(error.linear <= loose, `${said}: linear error ${error.linear}`);
      assert.ok(error.angular <= 8 * loose * s, `${said}: angular error ${error.angular}`);

      for (const v of [ZERO, X, Z, at(0.3, -0.7, 0.2)])
        for (const spin of [ZERO, ...spins]) {
          const motion: IMotion = { v, w: AutoMovieGeometryVector3.scale(spin, 1 / s) };
          const { over, turn } = rates(motion);
          // B's place lies the gap further along the normal, and its material passes below it.
          const overB = AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.addScaled(over, turn, gap), at(v.x, 0, v.z));
          // Seen from B, the material of A moves the other way, at a place that lies the gap lower.
          const asked: IMotion = swapped
            ? { v: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(v, -1), lean(motion), gap), w: AutoMovieGeometryVector3.scale(motion.w, -1) }
            : motion;
          const world: IMotion = { v: turned(asked.v), w: turned(asked.w) };
          const speed = AutoMovieGeometryVector3.length(asked.v), rate = AutoMovieGeometryVector3.length(asked.w);
          const tolerance = error.linear * speed + error.angular * rate + 1e-9 * (speed + rate * s);
          const told = `${said}, moving ${JSON.stringify(motion)}`;
          within(velocityOf(swapped ? answer.overB : answer.overA, world), turned(over), tolerance, `${told}, over A`);
          within(velocityOf(swapped ? answer.overA : answer.overB, world), turned(overB), tolerance, `${told}, over B`);
        }
    }
  }
}

/** Read one pair in both orders. */
function answers(first: Source, placeA: IAutoMovieRigidTransform, second: Source, placeB: IAutoMovieRigidTransform): ISurfaceGapDrift[] {
  const one = prepare(first), two = prepare(second);
  const work = createSurfaceGapWorkspace([one, two]);
  return [
    readSurfaceGapDrift(one, placeA, two, placeB, work, createSurfaceGap()),
    readSurfaceGapDrift(two, placeB, one, placeA, work, createSurfaceGap()),
  ];
}
function known(touch: ITouch): ISurfaceGapDriftKnown {
  const [answer] = answers(touch.first, touch.placeA, touch.second, touch.placeB);
  assert.ok(answer?.type === "known", JSON.stringify(answer));
  return answer;
}

describe("readSurfaceGapDrift", () => {
  for (const name of Object.keys(touches(0.1, 1)))
    it(`moves the place of ${name} as solved by hand, apart, touching and cut`, () => {
      for (const d of [0.1, 0, -0.05]) check(name, touches(d, 1)[name]!, 1);
    });

  it("tells the radii of a ball, a side, a rim, an edge and a face", () => {
    const holds = (name: string, along: number, across: number, axis: IAutoMovieVector3 | null): void => {
      const [bend] = known(touches(0.1, 1)[name]!).bends;
      for (const [actual, expected] of [[bend.along, along], [bend.across, across]] as const)
        if (expected === Infinity) assert.equal(actual, Infinity, name);
        else assert.ok(Math.abs(actual - expected) <= bend.error + 1e-12, `${name}: ${actual} is not ${expected}`);
      if (axis) assert.ok(Math.abs(Math.abs(AutoMovieGeometryVector3.dot(bend.axis, axis)) - 1) <= 1e-9, name);
    };
    holds("a ball on a ball", 0.5, 0.5, null);
    holds("a ball on a lying cylinder", Infinity, 0.5, X);
    // The rim leads a normal that lies 30 degrees off its axis by the radius over the sine.
    holds("a ball on the rim of a leaning cylinder", 0.8, 0, Z);
    holds("a ball on the sharp edge of a mesh", Infinity, 0, X);
    holds("a ball on 200 triangles", Infinity, Infinity, null);
  });

  it("states the share by which the drawn rim of a cut disc may be off", () => {
    const radius = 0.3;
    // The middle of half a disc lies 4 r / 3 pi from the border, which rests on A. Going away from it by a metre takes the
    // width 2 r off the area, so the middle goes on by 1 - 16 / 3 pi^2.
    const middle = 4 * radius / (3 * Math.PI);
    for (const d of [0.1, 0, -0.05]) {
      const touch: ITouch = {
        first: box(1, 0.5, 1), placeA: place(at(-1 + middle, -0.5, 0)),
        second: cylinder(0.1, radius), placeB: place(at(middle, 0.1 + d, 0)), gap: d,
        spins: [], extents: [], crossed: false,
        rates: ({ v }) => ({ over: at(v.x * (1 - 16 / (3 * Math.PI * Math.PI)), 0, v.z), turn: ZERO }),
      };
      const answer = known(touch);
      assert.ok(answer.error.linear >= 0.05 && answer.error.linear <= 0.06, `${answer.error.linear}`);
      assert.equal(answer.extents.length, 2);
      for (const v of [X, Z]) {
        const motion: IMotion = { v, w: ZERO };
        const { over } = touch.rates(motion);
        within(velocityOf(answer.overA, motion), over, answer.error.linear, "over the box");
        within(velocityOf(answer.overB, motion), AutoMovieGeometryVector3.subtract(over, v), answer.error.linear, "over the coin");
      }
    }
  });

  it("keeps the rates at both ends of the size range", () => {
    for (const exponent of [-200, 200]) {
      const s = powerOfTwo(exponent);
      for (const name of [
        "a ball on a ball", "a ball on the rim of a leaning cylinder", "a capsule across a capsule",
        "a cylinder along a part of another one", "a box over the edge of a box",
      ])
        for (const d of [0.1, 0, -0.05]) check(name, touches(d, s)[name]!, s);
    }
    // Here the product of two radii leaves the range of binary64.
    for (const exponent of [-600, 600]) {
      const s = powerOfTwo(exponent);
      for (const d of [0.1, 0, -0.05]) check("a ball on a ball", touches(d, s)["a ball on a ball"]!, s);
    }
  });

  it("gives no single rate where a side, a face or a mesh ends at the place", () => {
    for (const d of [0.1, 0, -0.05]) {
      const upon = place(at(0, 0.2 + d, 0));
      const cases: Record<string, ISurfaceGapDrift[]> = {
        "a ball where the side of a capsule becomes its cap": answers(capsule(0.4, 0.3), place(at(-0.4, -0.3, 0), LYING), ball(0.2), upon),
        "a box on a box of the same width": answers(box(0.5, 0.5, 0.5), place(at(0, -0.5, 0)), box(0.5, 0.1, 0.3), place(at(0, 0.1 + d, 0))),
        "a ball on the border of a box": answers(box(0.5, 0.5, 0.5), place(at(-0.5, -0.5, -0.1)), ball(0.2), upon),
        "a ball on the crease of a mesh": answers(boxMesh(0.5, 0.5, 0.5), place(at(-0.5, -0.5, -0.1)), ball(0.2), upon),
      };
      for (const [name, read] of Object.entries(cases))
        for (const answer of read) assert.deepEqual(answer, { type: "undecided", reason: "ridge" }, `${name}, gap ${d}`);
    }
  });

  it("gives no rate where a gap in another direction is as short", () => {
    const pair = balls([at(-1, 0, 0), at(1, 0, 0)], 0.3);
    for (const read of [answers(pair, place(), ball(0.2), place()), answers(ball(0.5), place(), ball(0.2), place())])
      for (const answer of read) assert.deepEqual(answer, { type: "undecided", reason: "several" });
  });

  it("gives no rate where the bend of a rim leaves the place open", () => {
    // A millionth of a radian off its axis the rim leads the normal by 0.4 km a radian, so rounding of the normal alone moves the
    // place by more than its bound admits.
    const angle = 1e-6;
    const upright = place(at(-0.4 + 0.5 * angle, -0.5 - 0.4 * angle, 0), about(0, 0, 1, angle * 180 / Math.PI));
    for (const answer of answers(cylinder(0.5, 0.4), upright, ball(0.2), place(at(0, 0.3, 0))))
      assert.equal(answer.type, "undecided", JSON.stringify(answer));
  });
});
