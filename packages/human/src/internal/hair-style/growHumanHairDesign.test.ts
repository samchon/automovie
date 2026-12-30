import { AutoMovieGeometryMath } from "@automovie/geometry";
import { HUMAN_HAIR_RADIUS } from "../scalp-hair/HUMAN_HAIR_RADIUS";
import assert from "node:assert/strict";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanHairstyles } from "../../hair/AutoMovieHumanHairstyles";
import type { IHumanHairLook } from "../hair-catalogue/IHumanHairLook";
import { strokeHumanHair } from "../scalp-hair/strokeHumanHair";
import { resolveHumanHairHelix } from "../scalp-hair/resolveHumanHairHelix";
import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanPickedHairRoots } from "../scalp-hair/IHumanPickedHairRoots";
import type { IHumanHairBody } from "./IHumanHairBody";
import type { IHumanHairGrowth } from "./IHumanHairGrowth";
import { countHumanHairDesignPoints } from "./countHumanHairDesignPoints";
import { curlHumanHair } from "./curlHumanHair";
import { frameHumanHair } from "./frameHumanHair";
import { holdHumanHair } from "./holdHumanHair";
import { prepareHumanHairBody } from "./prepareHumanHairBody";
import { growHumanHairDesign } from "./growHumanHairDesign";
import { trimHumanHair } from "./trimHumanHair";

/** A round head of 9 cm with nothing under it. */
const RADIUS: number = 0.09;
const CENTRE: AutoMovieVector3Tuple = [0.2, 1.5, -0.1];
const shell: IHumanHairShell = {
  base: -0.13,
  radius: (): number => RADIUS,
  clear: (points: Float64Array, at: number, margin: number): void => {
    const far: number = AutoMovieGeometryMath.hypot(points[at]!, points[at + 1]!, points[at + 2]!);
    if (far < RADIUS + margin) for (let axis: number = 0; axis < 3; ++axis) points[at + axis]! *= (RADIUS + margin) / far;
  },
};
const body: IHumanHairBody = { clear: (): boolean => false, side: (): 1 => 1, roof: -1 };

/** Follicles over a cap, on a sunflower's spiral. */
function plant(count: number, edge: number = 0.02, stand: number = 1): IHumanPickedHairRoots {
  const normals: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    // Neighbours of the count come early and late, so that a shorter list covers the cap as well.
    const share: number = i * 0.754877666 % 1;
    const y: number = 1 - 1.1 * share;
    const turn: number = 2 * Math.PI * (i * 0.569840291 % 1);
    const flat: number = Math.sqrt(1 - y * y);
    normals.set([flat * AutoMovieGeometryMath.cos(turn), y, flat * AutoMovieGeometryMath.sin(turn)], 3 * i);
  }
  return {
    count,
    normals,
    positions: normals.map((value: number, i: number): number => CENTRE[i % 3]! + RADIUS * value),
    edges: new Float64Array(count).fill(edge),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => Math.imul(i + 1, 0x9e3779b1)),
    stands: new Float64Array(count).fill(stand),
  };
}

function grow({ style, length, curl }: IHumanHairLook, count: number, edge?: number, stand?: number): IHumanHairStrands {
  const helix: IHumanHairHelix | null = resolveHumanHairHelix(curl);
  const points: number = countHumanHairDesignPoints(style, length / 1000, helix);
  return growHumanHairDesign(
    style, { centre: CENTRE, height: RADIUS }, shell, body, plant(count, edge, stand), points, length / 1000, helix,
  );
}

const styles: readonly (readonly [string, IHumanHairLook])[] = Object.entries(AutoMovieHumanHairstyles);

test("length edits keep the guide selection and rescale before blending", (): void => {
  for (const count of [32, 64]) {
    const design = AutoMovieHumanHairstyles.frenchCrop.style;
    let reads: number = 0;
    const watched: IAutoMovieHumanHairDesign = {
      ...design,
      get locks() {
        ++reads;
        return design.locks;
      },
    };
    const roots = plant(count);
    const head = { centre: CENTRE, height: RADIUS };
    let draw!: IHumanHairGrowth;
    const first = growHumanHairDesign(
      watched, head, shell, body, roots, 3, 0.01, null, HUMAN_HAIR_RADIUS, undefined,
      (reader) => { draw = reader; },
    );
    assert.ok(reads > 0);
    for (const [points, length, radius] of [
      [4, 0.0197, 0.000038], [3, 0.0001, HUMAN_HAIR_RADIUS], [3, 0.01, HUMAN_HAIR_RADIUS],
    ] as const) {
      reads = 0;
      const edited = draw(points, length, null, radius);
      assert.equal(reads, 0);
      assert.deepEqual(edited, growHumanHairDesign(
        watched, head, shell, body, roots, points, length, null, radius,
      ));
      assert.ok(reads > 0);
      if (length === 0.01) assert.deepEqual(edited, first);
    }
  }
});

test("a real length edit keeps the straight strand roots and widths, but moves the tips", (): void => {
  const style = AutoMovieHumanHairstyles.frenchCrop.style;
  const design: IAutoMovieHumanHairDesign = {
    ...style,
    hem: null,
    locks: style.locks.map((lock) => ({
      ...lock, row: false, weight: 1, length: 1, tie: null, rope: null,
    })),
  };
  const head = { centre: CENTRE, height: RADIUS };
  for (const count of [32, 64]) {
    const roots = plant(count);
    let widths: number = 0;
    const observed = {
      ...roots,
      get stands(): Float64Array {
        ++widths;
        return roots.stands;
      },
    };
    let draw!: IHumanHairGrowth;
    const first = growHumanHairDesign(
      design, head, shell, body, observed, 3, 0.01, null, HUMAN_HAIR_RADIUS,
      undefined, (reader) => { draw = reader; },
    );
    assert.equal(widths, count);
    const old = first.positions.slice();
    // Returned buffers must never back the retained strand data.
    first.positions.fill(0);
    first.radii.fill(0);
    first.tones.fill(0);
    for (const [points, length, fibre, reused] of [
      [3, 0.012, HUMAN_HAIR_RADIUS, true],
      [3, 0.01, HUMAN_HAIR_RADIUS, true],
      [3, 0.012, 0.000031, false],
      [4, 0.017, 0.000031, false],
      [4, 0.012, 0.000031, true],
      [7, 0.014, 0.000031, false],
      [7, 0.012, 0.000031, true],
      [8, 0.012, 0.000031, false],
      [8, 0.013, 0.000031, false],
      [7, 0.1, 0.000031, false],
    ] as const) {
      widths = 0;
      const edited = draw(points, length, null, fibre);
      if (reused) assert.equal(widths, 0);
      else assert.ok(widths >= count);
      widths = 0;
      const fresh = growHumanHairDesign(design, head, shell, body, observed, points, length, null, fibre);
      assert.deepEqual(edited, fresh);
      assert.ok(widths >= count);
      if (points === 3 && length === 0.012) {
        assert.notDeepEqual(edited.positions, old);
        for (let i: number = 0; i < count; ++i)
          assert.deepEqual(edited.positions.subarray(9 * i, 9 * i + 3), old.subarray(9 * i, 9 * i + 3));
      }
    }
  }
});

test.each(styles)("%s grows from its follicles and stays outside the head", (_name: string, look: IHumanHairLook): void => {
  const { count, points, positions, radii }: IHumanHairStrands = grow(look, 300);
  const roots: IHumanPickedHairRoots = plant(300);
  let grown: number = 0;
  for (let hair: number = 0; hair < count; ++hair) {
    const start: number = 3 * points * hair;
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(Math.abs(positions[start + axis]! - roots.positions[3 * hair + axis]!) < 1e-12);
    if (radii[points * hair] === 0) continue;
    ++grown;
    for (let k: number = 1; k < points; ++k) {
      const at: number = start + 3 * k;
      const far: number = Math.sqrt(CENTRE.map((middle: number, axis: number): number => positions[at + axis]! - middle).reduce((sum, value) => sum + value * value, 0));
      assert.ok(far >= RADIUS && far < 2, `hair ${hair} point ${k}: ${far}`);
    }
  }
  assert.ok(grown > 0);
});

test("open straight hair keeps its length", (): void => {
  const look: IHumanHairLook = AutoMovieHumanHairstyles.longStraight;
  const { count, points, positions }: IHumanHairStrands = grow(look, 200);
  for (let hair: number = 0; hair < count; ++hair) {
    let length: number = 0;
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      length += AutoMovieGeometryMath.hypot(positions[at]! - positions[at - 3]!, positions[at + 1]! - positions[at - 2]!, positions[at + 2]! - positions[at - 1]!);
    }
    // The least is a hair of a lock cut 0.04 shorter, that ends 0.08 before it, or 0.23 when loose.
    // Blending neighbours that part ways takes a little more.
    const share: number = 1000 * length / look.length;
    assert.ok(share > 0.7 && share < 1.08, `hair ${hair}: ${share}`);
  }
});

test("a crop without room to split never requests neighbouring follicles", (): void => {
  const design: IAutoMovieHumanHairDesign = AutoMovieHumanHairstyles.frenchCrop.style;
  for (const count of [32, 64]) {
    const roots: IHumanPickedHairRoots = plant(count);
    let queries: number = 0;
    const watched: IHumanPickedHairRoots = {
      ...roots,
      get others(): number[][] {
        ++queries;
        return Array.from({ length: count }, (): number[] => []);
      },
    };
    const growCrop = (picked: IHumanPickedHairRoots, points: number): IHumanHairStrands =>
      growHumanHairDesign(
        design, { centre: CENTRE, height: RADIUS }, shell, body, picked, points, 0.01, null,
      );
    const short: IHumanHairStrands = growCrop(watched, 3);
    assert.deepEqual(short, growCrop(roots, 3));
    assert.equal(queries, 0);
    const long: IHumanHairStrands = growCrop(watched, 16);
    assert.ok(queries > 0);
    assert.deepEqual(long, growCrop({
      ...roots, others: Array.from({ length: count }, (): number[] => []),
    }, 16));
  }
});


test("a vertical hair at the pole carries unit axes through repeated points", (): void => {
  const path: Float64Array = new Float64Array([0, 0.09, 0, 0, 0.09, 0, 0, 0.1, 0, 0, 0.1, 0]);
  const frame: Float64Array = frameHumanHair(path);
  for (let i: number = 0; i < frame.length; i += 6) {
    assert.equal(frame[i + 1], 0);
    assert.equal(Math.abs(frame[i + 4]!), 0);
    assert.equal(frame[i]! * frame[i + 5]! - frame[i + 2]! * frame[i + 3]!, -1);
  }
});

test("a step aimed straight into the scalp turns without shortening", (): void => {
  const path: Float64Array = new Float64Array([0, RADIUS, 0, 0, RADIUS - 0.01, 0]);
  holdHumanHair(path, 3, 0.01, shell, body, 0, 0);
  assert.ok(AutoMovieGeometryMath.hypot(path[3]!, path[4]!, path[5]!) >= RADIUS - 0.00001);
  assert.ok(Math.abs(AutoMovieGeometryMath.hypot(path[3]!, path[4]! - RADIUS, path[5]!) - 0.01) < 1e-12);
});

test("shoulder faces crossing the map edges retain their inside samples", (): void => {
  const shoulder: IHumanHairBody = prepareHumanHairBody({
    bodyMesh: {
      positions: [-0.03, 0, 0.22, -0.03, 0, 0.23, -0.03, -0.01, 0.22,
        0.03, 0, 0.22, 0.03, 0.01, 0.22, 0.03, -0.01, 0.21],
      indices: [0, 1, 2, 3, 4, 5], normals: null, uvs: null, skin: null,
    },
  }, [0, 0, 0], -0.03);
  for (const side of [-1, 1]) {
    const point: Float64Array = new Float64Array([0, 0.008, 0.22]);
    assert.ok(shoulder.clear(point, 0, 0, side));
    assert.equal(point[0], side * (0.03 + 0.008));
    assert.equal(shoulder.clear(point, 0, 0, side), false);
  }
});

test("the side used to declare twin ties leaves their tails in place", (): void => {
  const look: IHumanHairLook = AutoMovieHumanHairstyles.pigtails;
  const ties = look.style.ties.map((tie) => ({
    ...tie, place: { ...tie.place, bearing: -tie.place.bearing },
  }));
  const initial: IHumanHairStrands = grow(look, 32, 0.05);
  assert.ok(initial.locks!.tied.some((value: number): boolean => value === 1));
  assert.deepEqual(grow({ ...look, style: { ...look.style, ties } }, 32, 0.05).positions, initial.positions);
});

test("six partings keep the side of every part", (): void => {
  const look: IHumanHairLook = AutoMovieHumanHairstyles.longStraight;
  const parts = Array.from({ length: 6 }, () => look.style.parts[0]!);
  const single = grow(look, 32).locks!.sides;
  const many = grow({ ...look, style: { ...look.style, parts } }, 32).locks!.sides;
  for (let i: number = 0; i < single.length; ++i)
    assert.equal(many[i], Array(6).fill(single[i]).join("/"));
});

test("hair falls on its own side of a part", (): void => {
  const { count, points, positions }: IHumanHairStrands = grow(AutoMovieHumanHairstyles.longStraight, 400);
  let judged: number = 0;
  for (let hair: number = 0; hair < count; ++hair) {
    const [x, , z]: number[] = [0, 1, 2].map((axis: number): number => positions[3 * points * hair + axis]! - CENTRE[axis]!);
    if (x! < 0 || Math.abs(z!) < 0.002) continue;
    ++judged;
    assert.ok(z! * (positions[3 * (points * hair + points - 1) + 2]! - CENTRE[2]) > 0, `hair ${hair}`);
  }
  assert.ok(judged > 50);
});

test("a hair stays where it is when more follicles follow", (): void => {
  // The visible locks are chosen among the first 4,096.
  const look: IHumanHairLook = AutoMovieHumanHairstyles.buzz;
  const few: IHumanHairStrands = grow(look, 4_200);
  const many: IHumanHairStrands = grow(look, 4_300);
  assert.deepEqual(many.positions.subarray(0, few.positions.length), few.positions);
});

/** Least distance of a hair from the tie of the high ponytail, metres. */
function missTie({ points, positions }: IHumanHairStrands, hair: number): number {
  const { place, off } = AutoMovieHumanHairstyles.highPonytail.style.ties[0]!;
  const elevation: number = place.elevation * Math.PI / 180;
  const far: number = RADIUS + off / 1000;
  const tie: readonly number[] = [-far * AutoMovieGeometryMath.cos(elevation), far * AutoMovieGeometryMath.sin(elevation), 0];
  let least: number = Infinity;
  for (let k: number = 0; k < points; ++k)
    least = Math.min(least, Math.sqrt(tie.map((value: number, axis: number): number =>
      positions[3 * (points * hair + k) + axis]! - CENTRE[axis]! - value).reduce((sum, value) => sum + value * value, 0)));
  return least;
}

test("hair on the line between opposite locks lies to one side of it and not on end", (): void => {
  const lock: IAutoMovieHumanHairDesign["locks"][number] = {
    ...AutoMovieHumanHairstyles.frenchCrop.style.locks[0]!, side: "one", length: 1, rise: 40, hold: 0,
  };
  const at = (bearing: number, elevation: number, off: number) => ({ bearing, elevation, off });
  const style: IAutoMovieHumanHairDesign = {
    parts: [], ties: [], hem: null, loose: 0,
    locks: [
      { ...lock, name: "front", root: { bearing: 0, elevation: 70 }, path: [at(0, 20, 6)] },
      { ...lock, name: "back", root: { bearing: 180, elevation: 70 }, path: [at(180, 20, 6)] },
    ],
  };
  const { count, points, positions }: IHumanHairStrands = grow({ style, length: 50, curl: "I", hairline: "round" }, 2_000);
  const ways: number[] = [];
  for (let hair: number = 0; hair < count; ++hair) {
    const start: number = 3 * points * hair;
    const root: number = positions[start]! - CENTRE[0];
    if (Math.abs(root) > 0.01 || positions[start + 1]! < CENTRE[1] + 0.08) continue;
    ways.push(positions[start + 3 * (points - 1)]! - positions[start]!);
  }
  assert.ok(ways.length > 20);
  // Most of the hair's 5 cm goes forward or back, and both are taken.
  assert.ok(ways.every((way: number): boolean => Math.abs(way) > 0.02), ways.join());
  assert.ok(ways.some((way: number): boolean => way > 0) && ways.some((way: number): boolean => way < 0));
});

test("a tail gathers at its tie", (): void => {
  const strands: IHumanHairStrands = grow(AutoMovieHumanHairstyles.highPonytail, 200, 0.05);
  // The radius of the tie and half of a 14 mm step.
  for (let hair: number = 0; hair < strands.count; ++hair) {
    const least: number = missTie(strands, hair);
    assert.ok(least < 0.02, `hair ${hair}: ${least}`);
  }
});

test("many hairs at the hairline of a tail end at its tie and lie on the head", (): void => {
  const strands: IHumanHairStrands = grow(AutoMovieHumanHairstyles.highPonytail, 200, 0.005);
  const { count, points, positions, radii }: IHumanHairStrands = strands;
  const far = (at: number): number =>
    Math.sqrt(CENTRE.map((middle: number, axis: number): number => positions[3 * at + axis]! - middle).reduce((sum, value) => sum + value * value, 0));
  let short: number = 0;
  for (let hair: number = 0; hair < count; ++hair) {
    // The tail hangs lower than the tie, and hair that ends there never leaves the head.
    if (Array.from({ length: points }, (_: unknown, k: number): number => far(points * hair + k)).some((way) => way > RADIUS + 0.02)) continue;
    ++short;
    assert.ok(missTie(strands, hair) < 0.02, `hair ${hair}`);
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      // The links between them are never seen.
      if (Math.sqrt([0, 1, 2].map((axis: number): number => positions[at + axis]! - positions[at - 3 + axis]!).reduce((sum, value) => sum + value * value, 0)) > 0.03)
        assert.equal(radii[points * hair + k]! * radii[points * hair + k - 1]!, 0);
    }
  }
  assert.ok(short > 100 && short < 180, `${short}`);
});

test("gathered hair at the hairline is as wide as the hairs that its follicles stand for", (): void => {
  const { count, points, radii }: IHumanHairStrands = grow(AutoMovieHumanHairstyles.highPonytail, 4_000, 0.005);
  let width: number = 0;
  for (let hair: number = 0; hair < count; ++hair) {
    // Hairs laid side by side from one follicle are parted by points without width.
    let most: number = 0;
    for (let k: number = 0; k < points / 2; ++k) {
      const half: number = radii[points * hair + k]!;
      if (half === 0) {
        width += most;
        most = 0;
      } else most = Math.max(most, half);
    }
    width += most;
  }
  // One real hair is 67 micrometres wide, and at most a third thinner at the hairline.
  const mean: number = 1e6 * width / count;
  assert.ok(mean > 33.5 * 0.6 && mean < 33.5 * 1.1, `${mean}`);
});

test("a short hair that stands for many is laid as several thin ones", (): void => {
  const look: IHumanHairLook = AutoMovieHumanHairstyles.coilyFade;
  const { count, points, positions, radii }: IHumanHairStrands = grow(look, 600, 0.05, 12);
  const roots: IHumanPickedHairRoots = plant(600);
  let judged: number = 0;
  for (let hair: number = 0; hair < count; ++hair) {
    // The faded back of the head, where the style is 0.18 of its length.
    if (roots.normals[3 * hair]! > -0.8 || Math.abs(roots.normals[3 * hair + 1]!) > 0.05) continue;
    ++judged;
    const own: Float32Array = radii.subarray(points * hair, points * (hair + 1));
    assert.ok(own.filter((half: number): boolean => half === 0).length >= 3, `hair ${hair}`);
    assert.ok(Math.max(...own) < HUMAN_HAIR_RADIUS * 12 / 2, `hair ${hair}`);
    for (let k: number = 0; k < points; ++k)
      assert.ok(Math.sqrt([0, 1, 2].map((axis: number): number =>
        positions[3 * (points * hair + k) + axis]! - positions[3 * points * hair + axis]!).reduce((sum, value) => sum + value * value, 0)) < 0.03, `hair ${hair} point ${k}`);
  }
  assert.ok(judged > 5, `${judged}`);
});

test("hair gathered on two sides never crosses its part", (): void => {
  for (const look of [AutoMovieHumanHairstyles.pigtails, AutoMovieHumanHairstyles.twinBraids]) {
    const { count, points, positions, radii }: IHumanHairStrands = grow(look, 1_500, 0.05);
    for (let hair: number = 0; hair < count; ++hair) {
      const root: number = positions[3 * points * hair + 2]! - CENTRE[2];
      // Hair lies over hair by half a centimetre, so one at the part leans over it that much.
      for (let k: number = 1; k < points; ++k) {
        const at: number = positions[3 * (points * hair + k) + 2]! - CENTRE[2];
        if (radii[points * hair + k]! > 0) assert.ok(Math.sign(root) * at > -0.005, `hair ${hair} point ${k}: ${root} ${at}`);
      }
    }
  }
});

test("Skip unused tie frames", (): void => {
  const look: IHumanHairLook = AutoMovieHumanHairstyles.longStraight;
  const tie = AutoMovieHumanHairstyles.highPonytail.style.ties[0]!;
  for (const count of [16, 32]) {
    let reads: number = 0;
    const ties = Array.from({ length: count }, (_, i) => ({
      ...tie, name: String(i),
      get place() { ++reads; return tie.place; },
    }));
    const cut = grow({ ...look, style: { ...look.style, ties } }, count);
    assert.equal(reads, 0);
    assert.deepEqual(cut, grow(look, count));
  }
});

test("Reject unused hair candidates before bucket walks and stroke scoring", (): void => {
  const look: IHumanHairLook = AutoMovieHumanHairstyles.longStraight;
  for (const count of [16, 32]) {
    const hair: IHumanHairStrands = grow(look, count);
    const { points }: IHumanHairStrands = hair;
    let reads: number = 0;
    const cards = Array.from({ length: count }, (_, i) => ({
      group: { members: [i], leader: i }, deep: false, crossed: false, columns: 2,
      rails: new Float64Array(6 * points), along: new Float64Array(points), rows: [0, points - 1],
      halves: new Float64Array(2 * points), length: 0.1,
      get paths(): Float64Array { ++reads; return new Float64Array(3 * points); },
    }));
    const draw = (budget: number) => strokeHumanHair(hair, new Float32Array(count * points),
      new Float32Array(3 * count * points), cards, CENTRE, budget);
    for (let budget: number = 0; budget < 4; ++budget) assert.equal(draw(budget).positions.length, 0);
    assert.equal(reads, 0);
    draw(4);
    assert.equal(reads, count);
    const clipped = grow({ ...look, length: 0.1 }, count);
    assert.ok(clipped.radii.every((radius: number): boolean => radius === 0));
    for (let i: number = 0; i < clipped.positions.length; ++i)
      assert.equal(clipped.positions[i], clipped.positions[3 * clipped.points * Math.floor(i / (3 * clipped.points)) + i % 3]);
  }
});

test("no hair of a plait is as wide as its strand", (): void => {
  const { radii }: IHumanHairStrands = grow(AutoMovieHumanHairstyles.singleBraid, 300, 0.05);
  const { thickness, strands } = AutoMovieHumanHairstyles.singleBraid.style.ties[0]!.rope!;
  assert.ok(2 * Math.max(...radii) < thickness / 1000 / strands / 2);
});

test("a lock needs a path only when it leads a surviving strand", (): void => {
  let radii: number = 0;
  const measured: IHumanHairShell = {
    ...shell,
    radius: (): number => { ++radii; return RADIUS; },
  };
  const design = AutoMovieHumanHairstyles.frenchCrop.style;
  const head = { centre: CENTRE, height: RADIUS };
  for (const count of [32, 64]) {
    const roots = plant(count);
    const cut = (length: number, surface: IHumanHairShell) =>
      growHumanHairDesign(design, head, surface, body, roots, 3, length, null);
    radii = 0;
    const clipped = cut(0.00001, measured);
    assert.equal(radii, 0);
    assert.ok(clipped.radii.every((radius) => radius === 0));
    for (let i: number = 0; i < clipped.positions.length; ++i)
      assert.equal(clipped.positions[i], roots.positions[3 * Math.floor(i / 9) + i % 3]);
    const grown = cut(0.012, measured);
    assert.ok(radii > 0);
    assert.deepEqual(grown, cut(0.012, shell));
  }
});

test("a place without weight stays bald", (): void => {
  const { count, points, radii }: IHumanHairStrands = grow(AutoMovieHumanHairstyles.horseshoe, 600);
  const roots: IHumanPickedHairRoots = plant(600);
  let bare: number = 0;
  for (let hair: number = 0; hair < count; ++hair) if (roots.normals[3 * hair + 1]! > 0.95) {
    ++bare;
    assert.equal(radii[points * hair], 0);
  }
  assert.ok(bare > 10);
});

test("a level cut respaces the retained steps without copying the whole hair", (): void => {
  for (const steps of [8, 16]) {
    // The cut is halfway down a straight line with a different slope
    // beyond the cut. All coordinates are exact in binary.
    const path = new Float64Array(3 * (steps + 1));
    for (let k: number = 0; k <= steps; ++k)
      path.set([(128 + k) / 1024, Math.abs(steps - 2 * k) / 1024, 0], 3 * k);
    let copies: number = 0;
    Object.defineProperty(path, "slice", {
      get() {
        ++copies;
        return Float64Array.prototype.slice;
      },
    });
    trimHumanHair(path, 0);
    for (let k: number = 0; k <= steps; ++k) {
      assert.equal(path[3 * k], (128 + k / 2) / 1024);
      assert.equal(path[3 * k + 1], (steps - k) / 1024);
      assert.equal(path[3 * k + 2], 0);
    }
    assert.equal(copies, 0);
  }
});

test("the turn follows the visible end of a level cut on both sides of the head", (): void => {
  const look = AutoMovieHumanHairstyles.middlePartBob;
  // A long guide falls well past the cut. Compare the last chord on
  // matching roots, with only the signed turn changed.
  function measure(turn: number): number[] {
    const style = { ...look.style, locks: look.style.locks.map((lock) => ({ ...lock, turn })) };
    const { positions, count, points } = grow({ ...look, style }, 320);
    const radial = (i: number): number =>
      AutoMovieGeometryMath.hypot(positions[i]! - CENTRE[0], positions[i + 2]! - CENTRE[2]);
    const sides: number[][] = [[], []];
    for (let i: number = 0; i < count; ++i) {
      const end: number = 3 * ((i + 1) * points - 1);
      const fall: number = positions[end - 2]! - positions[end + 1]!;
      if (fall <= 0) continue;
      sides[positions[end + 2]! < CENTRE[2] ? 0 : 1]!.push(
        AutoMovieGeometryMath.atan2(radial(end - 3) - radial(end), fall) * 180 / Math.PI,
      );
    }
    return sides.map((angles: number[]): number => {
      assert.ok(angles.length > 80);
      return angles.sort((a, b) => a - b)[Math.floor(angles.length / 2)]!;
    });
  }
  const straight = measure(0);
  for (const turn of [-25, 25])
    measure(turn).forEach((angle, i) =>
      assert.ok(Math.abs(angle - straight[i]! - turn) < 5, `${turn} degrees requested, saw ${angle - straight[i]!}`));
});

test("a short length of a broad wave does not fold at its root", (): void => {
  const wave = resolveHumanHairHelix("II")!;
  // The same free hair seen at two sample counts. A 24 mm portion of
  // a 100 mm wave must not attain full amplitude in its first 6 mm.
  for (const steps of [9, 18]) {
    const path: Float64Array = new Float64Array(3 * (steps + 1));
    for (let i: number = 0; i <= steps; ++i)
      path.set([0.12, -0.024 * i / steps, 0], 3 * i);
    for (const phase of [0, Math.PI]) {
      const curled: Float64Array = path.slice();
      curlHumanHair(curled, 0, wave, phase, shell);
      assert.deepEqual(curled.subarray(0, 3), path.subarray(0, 3));
      let turn: number = 0;
      for (let i: number = 3; i < 3 * steps; i += 3) {
        const before = [0, 1, 2].map((k) => curled[i + k]! - curled[i + k - 3]!);
        const after = [0, 1, 2].map((k) => curled[i + k + 3]! - curled[i + k]!);
        const size = (v: number[]): number => Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
        const dot = before.reduce((sum, x, k) => sum + x * after[k]!, 0) / (size(before) * size(after));
        turn = Math.max(turn, AutoMovieGeometryMath.acos(Math.min(1, dot)) * 180 / Math.PI);
      }
      assert.ok(turn < 30, `${turn} degrees in one step`);
      assert.ok(Math.abs(curled[3 * steps]! - path[3 * steps]!) > 0.0005);
    }
  }
});

test("a level cut ends no hair under it", (): void => {
  const { style, length, curl }: IHumanHairLook = AutoMovieHumanHairstyles.middlePartBob;
  const cut: IAutoMovieHumanHairDesign = { ...style, hem: { front: 0.9, back: 0.9 } };
  const { positions }: IHumanHairStrands = grow({ style: cut, length, curl, hairline: "round" }, 300);
  const level: number = CENTRE[1] + RADIUS - 0.9 * length / 1000;
  for (let i: number = 1; i < positions.length; i += 3) assert.ok(positions[i]! > level - 0.001);
});

test("the hair under a level cut is clipped to a few millimetres", (): void => {
  const { style, length, curl }: IHumanHairLook = AutoMovieHumanHairstyles.bowlCut;
  const cut: IAutoMovieHumanHairDesign = { ...style, hem: { front: 0.5, back: 0.5 } };
  const { count, points, positions, radii }: IHumanHairStrands = grow({ style: cut, length, curl, hairline: "round" }, 600);
  const roots: IHumanPickedHairRoots = plant(600);
  const level: number = 1 - 0.5 * length / 1000 / RADIUS;
  let under: number = 0;
  for (let hair: number = 0; hair < count; ++hair) {
    const height: number = roots.normals[3 * hair + 1]!;
    if (height < level) {
      ++under;
      assert.ok(radii[points * hair]! > 0);
      for (let k: number = points * hair; k < points * (hair + 1); ++k)
        assert.ok(Math.sqrt(CENTRE.map((middle: number, axis: number): number => positions[3 * k + axis]! - middle).reduce((sum, value) => sum + value * value, 0)) < RADIUS + 0.004);
    } else if (height > level + 0.1) assert.ok(radii[points * hair]! > 0);
  }
  assert.ok(under > 100);
});

test("the same generator grows a mane on a non-human neck shell", (): void => {
  // An elongated quadruped neck (0.36 m long along +X/+Y, 0.07 m half-width in Z)
  // rather than a spherical human cranium.
  const rx: number = 0.22;
  const ry: number = 0.14;
  const rz: number = 0.07;
  const neckRadius = (x: number, y: number, z: number): number => {
    const n: number = AutoMovieGeometryMath.hypot(x, y, z) || 1;
    const ux: number = x / n;
    const uy: number = y / n;
    const uz: number = z / n;
    return 1 / AutoMovieGeometryMath.hypot(ux / rx, uy / ry, uz / rz);
  };
  const neckShell: IHumanHairShell = {
    base: -0.25,
    radius: neckRadius,
    clear: (points: Float64Array, at: number, margin: number): void => {
      const x: number = points[at]!;
      const y: number = points[at + 1]!;
      const z: number = points[at + 2]!;
      const far: number = AutoMovieGeometryMath.hypot(x, y, z);
      const min: number = neckRadius(x, y, z) + margin;
      if (far < min && far > 1e-9)
        for (let axis: number = 0; axis < 3; ++axis) points[at + axis]! *= min / far;
    },
  };
  const neckCentre: AutoMovieVector3Tuple = [0, 1.2, 0];
  // Dorsal crest follicles running along the top ridge of the neck.
  const maneCount: number = 180;
  const positions: Float64Array = new Float64Array(3 * maneCount);
  const normals: Float64Array = new Float64Array(3 * maneCount);
  for (let i: number = 0; i < maneCount; ++i) {
    const t: number = (i + 0.5) / maneCount;
    const bearing: number = Math.PI * (0.15 + 0.7 * t);
    const ux: number = AutoMovieGeometryMath.cos(bearing) * 0.65;
    const uy: number = 0.75;
    const uz: number = ((i % 5) - 2) * 0.04;
    const norm: number = AutoMovieGeometryMath.hypot(ux, uy, uz);
    const dir: AutoMovieVector3Tuple = [ux / norm, uy / norm, uz / norm];
    const r: number = neckRadius(dir[0], dir[1], dir[2]);
    normals.set(dir, 3 * i);
    positions.set([neckCentre[0] + r * dir[0], neckCentre[1] + r * dir[1], neckCentre[2] + r * dir[2]], 3 * i);
  }
  const maneRoots: IHumanPickedHairRoots = {
    count: maneCount,
    positions,
    normals,
    edges: new Float64Array(maneCount).fill(0.02),
    keys: Uint32Array.from({ length: maneCount }, (_: unknown, i: number): number => Math.imul(i + 1, 0x9e3779b1)),
    stands: new Float64Array(maneCount).fill(1),
  };
  const maneDesign: IAutoMovieHumanHairDesign = {
    parts: [],
    ties: [],
    hem: null,
    loose: 0.05,
    locks: [
      {
        name: "crest",
        side: "one",
        row: false,
        root: { bearing: 0, elevation: 65 },
        path: [{ bearing: 70, elevation: 30, off: 8 }, { bearing: 90, elevation: -10, off: 8 }],
        length: 1,
        rise: 40,
        hold: 0.1,
        turn: 0,
        width: 18,
        gather: 0.4,
        stagger: 0.1,
        weight: 1,
        tie: null,
        rope: null,
      },
    ],
  };
  const maneLength: number = 0.22;
  const pts: number = countHumanHairDesignPoints(maneDesign, maneLength, null);
  const strands: IHumanHairStrands = growHumanHairDesign(
    maneDesign, { centre: neckCentre, height: ry }, neckShell, body, maneRoots, pts, maneLength, null,
  );
  assert.equal(strands.count, maneCount);
  let fallingToSide: number = 0;
  for (let hair: number = 0; hair < maneCount; ++hair) {
    const start: number = 3 * pts * hair;
    for (let k: number = 1; k < pts; ++k) {
      const at: number = start + 3 * k;
      const dx: number = strands.positions[at]! - neckCentre[0];
      const dy: number = strands.positions[at + 1]! - neckCentre[1];
      const dz: number = strands.positions[at + 2]! - neckCentre[2];
      assert.ok(AutoMovieGeometryMath.hypot(dx, dy, dz) >= neckRadius(dx, dy, dz) - 1e-6, `mane ${hair} point ${k} enters neck`);
    }
    const tipZ: number = strands.positions[start + 3 * (pts - 1) + 2]! - neckCentre[2];
    if (tipZ > 0.05) ++fallingToSide;
  }
  assert.ok(fallingToSide > maneCount * 0.8, `expected mane to fall to one side, got ${fallingToSide}/${maneCount}`);
});

test("spherical lock grid matches full-scan lock placement and tie ordering on cell boundaries", (): void => {
  // Place follicles on exact 1/8 grid boundaries and symmetric equidistant rings around (0, 1, 0)
  // so multiple locks tie at equal distance and sit on exact `hypot` separation thresholds.
  const step: number = 0.125;
  const diag: number = Math.SQRT2 * step;
  const dirs: readonly AutoMovieVector3Tuple[] = [
    // Four equidistant cardinal locks at distance sqrt(2 - 2*sqrt(1 - step^2)) from pole (0, 1, 0)
    [step, Math.sqrt(1 - step * step), 0],
    [-step, Math.sqrt(1 - step * step), 0],
    [0, Math.sqrt(1 - step * step), step],
    [0, Math.sqrt(1 - step * step), -step],
    // Four equidistant diagonal locks sitting on exact cell corners (+/-1/8, y, +/-1/8)
    [step, Math.sqrt(1 - 2 * step * step), step],
    [-step, Math.sqrt(1 - 2 * step * step), step],
    [step, Math.sqrt(1 - 2 * step * step), -step],
    [-step, Math.sqrt(1 - 2 * step * step), -step],
    // Distinct straddling-cell probes on z = 0.25 crossing two cell boundaries (-eps in cell 7
    // vs +0.125 + eps in cell 9), separated by ~0.125 < diag so cell-edge padding must detect lock 8.
    [-1e-12, Math.sqrt(1 - 0.25 * 0.25), 0.25],
    [step + 1e-12, Math.sqrt(1 - step * step - 0.25 * 0.25), 0.25],
    // Boundary probe at exact chord `diag` from lock 0 along x/z
    [step, Math.sqrt(1 - 2 * step * step), 0],
    // Pole follicle equidistant from all 4 cardinal locks (must pick lowest index 0 on ties)
    [0, 1, 0],
  ];
  const count: number = dirs.length;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  dirs.forEach((d: AutoMovieVector3Tuple, i: number): void => {
    const len: number = AutoMovieGeometryMath.hypot(d[0], d[1], d[2]);
    const ux: number = d[0] / len;
    const uy: number = d[1] / len;
    const uz: number = d[2] / len;
    normals.set([ux, uy, uz], 3 * i);
    positions.set([CENTRE[0] + RADIUS * ux, CENTRE[1] + RADIUS * uy, CENTRE[2] + RADIUS * uz], 3 * i);
  });
  const roots: IHumanPickedHairRoots = {
    count,
    positions,
    normals,
    edges: new Float64Array(count).fill(0.02),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => Math.imul(i + 1, 0x9e3779b1)),
    stands: new Float64Array(count).fill(1),
  };
  // Set width so `apart = width / RADIUS` equals exact `diag` (testing exact hypot boundary).
  const widthMm: number = diag * RADIUS * 1000;
  const design: IAutoMovieHumanHairDesign = {
    parts: [],
    ties: [],
    hem: null,
    loose: 0,
    locks: [
      {
        name: "crown",
        side: "one",
        row: false,
        root: { bearing: 0, elevation: 90 },
        path: [{ bearing: 0, elevation: 20, off: 5 }],
        length: 1,
        rise: 20,
        hold: 0.1,
        turn: 0,
        width: widthMm,
        gather: 0.5,
        stagger: 0,
        weight: 1,
        tie: null,
        rope: null,
      },
    ],
  };
  const length: number = 0.12;
  const pts: number = countHumanHairDesignPoints(design, length, null);
  const strands: IHumanHairStrands = growHumanHairDesign(
    design, { centre: CENTRE, height: RADIUS }, shell, body, roots, pts, length, null,
  );
  // Reference full-scan oracle derived directly from stored root positions (matching production's
  // recentering and per-root radius so tie comparisons cannot drift by 1 ULP).
  const placed: AutoMovieVector3Tuple[] = [];
  const aims: AutoMovieVector3Tuple[] = [];
  for (let i: number = 0; i < count; ++i) {
    const sx: number = roots.positions[3 * i]! - CENTRE[0];
    const sy: number = roots.positions[3 * i + 1]! - CENTRE[1];
    const sz: number = roots.positions[3 * i + 2]! - CENTRE[2];
    const size: number = AutoMovieGeometryMath.hypot(sx, sy, sz);
    const at: AutoMovieVector3Tuple = [sx / size, sy / size, sz / size];
    aims.push(at);
    const apart: number = (widthMm / 1000) / size;
    if (placed.some((p: AutoMovieVector3Tuple): boolean =>
      AutoMovieGeometryMath.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]) < apart)) continue;
    placed.push(at);
  }
  // Every follicle's nearest lock index `of[i]` must match exact lexicographic (hypot, index) full scan.
  for (let i: number = 0; i < count; ++i) {
    const at: AutoMovieVector3Tuple = aims[i]!;
    let bestIndex: number = 0;
    let bestDist: number = Infinity;
    for (let l: number = 0; l < placed.length; ++l) {
      const p: AutoMovieVector3Tuple = placed[l]!;
      const d: number = AutoMovieGeometryMath.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]);
      if (d < bestDist || (d === bestDist && l < bestIndex)) {
        bestDist = d;
        bestIndex = l;
      }
    }
    assert.equal(strands.locks!.of[i], bestIndex, `follicle ${i} lock mismatch`);
  }
  // Incremental `prior` continuation with `prior.count >= POOL` (4096) executes the prefix-reuse
  // fast path and must match full growth bit-for-bit.
  const fullRoots: IHumanPickedHairRoots = plant(4100);
  const priorRoots: IHumanPickedHairRoots = {
    count: 4096,
    positions: fullRoots.positions.subarray(0, 3 * 4096),
    normals: fullRoots.normals.subarray(0, 3 * 4096),
    edges: fullRoots.edges.subarray(0, 4096),
    keys: fullRoots.keys.subarray(0, 4096),
    stands: fullRoots.stands.subarray(0, 4096),
  };
  const shortLen: number = 0.015;
  const shortPts: number = countHumanHairDesignPoints(design, shortLen, null);
  const whole: IHumanHairStrands = growHumanHairDesign(
    design, { centre: CENTRE, height: RADIUS }, shell, body, fullRoots, shortPts, shortLen, null,
  );
  const partial: IHumanHairStrands = growHumanHairDesign(
    design, { centre: CENTRE, height: RADIUS }, shell, body, priorRoots, shortPts, shortLen, null,
  );
  const resumed: IHumanHairStrands = growHumanHairDesign(
    design, { centre: CENTRE, height: RADIUS }, shell, body, fullRoots, shortPts, shortLen, null, undefined, partial,
  );
  assert.deepEqual(resumed.positions, whole.positions);
  assert.deepEqual(resumed.locks!.of, whole.locks!.of);
});

test("radial lofting and lateral swing never stretch a free 60 mm hair beyond its cut length", (): void => {
  for (const look of [
    { ...AutoMovieHumanHairstyles.frenchCrop, length: 60 },
    { ...AutoMovieHumanHairstyles.sidePart, length: 60 },
  ]) {
    const { count, points, positions, radii }: IHumanHairStrands = grow(look, 2_000);
    const longest: number = look.length / 1000;
    for (let hair: number = 0; hair < count; ++hair) {
      let reach: number = 0;
      for (let k: number = 1; k < points; ++k) {
        const at: number = hair * points + k;
        const step: number = AutoMovieGeometryMath.hypot(
          positions[3 * at]! - positions[3 * at - 3]!,
          positions[3 * at + 1]! - positions[3 * at - 2]!,
          positions[3 * at + 2]! - positions[3 * at - 1]!,
        );
        reach = radii[at - 1] === 0 && radii[at] === 0 ? 0 : reach + step;
        assert.ok(reach <= longest + 1e-6, `hair ${hair} reached ${1000 * reach} mm > ${look.length} mm`);
      }
    }
  }
});
