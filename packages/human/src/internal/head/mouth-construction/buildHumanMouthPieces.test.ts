import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { buildHumanMouthPieces } from "./buildHumanMouthPieces";
import { sketchHumanGum } from "./sketchHumanGum";
import { sketchHumanTongue } from "./sketchHumanTongue";
import { sketchHumanTooth } from "./sketchHumanTooth";

type IPiece = ReturnType<typeof buildHumanMouthPieces>[number];

/** Greatest error of a drawn point, metres, and the share of a mesh in it, millimetres. */
const ACCURACY: number = 1e-4;
const SHARE: number = humanMouthAccuracy(ACCURACY);

/** Least and greatest coordinate along an axis, millimetres. */
function span({ positions }: IPiece, axis: number, keep: (v: number) => boolean = () => true): [number, number] {
  let [low, high] = [Infinity, -Infinity];
  for (let v = 0; 3 * v < positions.length; ++v)
    if (keep(3 * v)) [low, high] = [Math.min(low, 1000 * positions[3 * v + axis]!), Math.max(high, 1000 * positions[3 * v + axis]!)];
  return [low, high];
}

/** The finest cells of a tooth's mesh, millimetres. */
function detailOf(node: AutoMovieGeometryLoftAssembly.INode): number {
  return node.type === "part" ? node.sketch.detail : detailOf(node.children[0]!);
}

describe.each(Object.entries(HUMAN_TEST_FACES))("the mouth of a %s face", (_name, face): void => {
  const MOUTH: IAutoMovieHumanOralAnatomy = face.mouth;
  const PIECES: readonly IPiece[] = buildHumanMouthPieces(MOUTH, ACCURACY);
  const piece = (name: string): IPiece => PIECES.find((p) => p.name === name)!;
  /** The mesh cells of the pieces, millimetres: a surface lies where its law puts it to a share of these. */
  const TONGUE: number = sketchHumanTongue(MOUTH.tongue, SHARE).detail;
  const gumOf = (jaw: "upper" | "lower"): number =>
    sketchHumanGum(MOUTH.teeth.filter((t) => t.jaw === jaw), MOUTH.gum, SHARE).detail;
  const CELLS: Readonly<Record<string, number>> = {
    "mouth.gum.upper": gumOf("upper"), "mouth.gum.lower": gumOf("lower"), "mouth.tongue": TONGUE,
  };

  test("every piece is closed, turned outward and lies about the midline", (): void => {
    assert.deepEqual(PIECES.map(({ name }) => name).sort(), [
      "mouth.gum.lower", "mouth.gum.upper", "mouth.teeth.lower", "mouth.teeth.upper", "mouth.tongue",
    ]);
    for (const { name, positions, indices } of PIECES) {
      const edges: Map<string, number> = new Map();
      let volume: number = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const corners: number[] = [0, 1, 2].map((k) => indices[i + k]!);
        for (const [k, a] of corners.entries()) {
          const b: number = corners[(k + 1) % 3]!;
          const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
          edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
        }
        const [a, b, c] = corners.map((v) => positions.slice(3 * v, 3 * v + 3)) as [number[], number[], number[]];
        volume += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!)
          + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
      }
      assert.ok([...edges.values()].every((count) => count === 0), name);
      assert.ok(volume > 0, name);
      const [left, right] = span(piece(name), 2);
      // The teeth of one side reflect the other's. A piece across the midline is meshed as a whole.
      assert.ok(Math.abs(left + right) <= (CELLS[name] ?? 0) / 4 + 1e-9, `${name} spans ${left} to ${right} mm`);
    }
  });

  test("every tooth is a solid of its own with its placed tip or a fossa", (): void => {
    for (const jaw of ["upper", "lower"] as const) {
      const teeth: IPiece = piece(`mouth.teeth.${jaw}`);
      const group: number[] = Array.from({ length: teeth.positions.length / 3 }, (_, v) => v);
      const root = (v: number): number => (group[v] === v ? v : (group[v] = root(group[v]!)));
      for (let i = 0; i < teeth.indices.length; i += 3)
        for (const k of [1, 2]) group[root(teeth.indices[i]!)] = root(teeth.indices[i + k]!);
      const placed = MOUTH.teeth.filter((tooth) => tooth.jaw === jaw);
      const solids: number[] = [...new Set(group.map((_, v) => root(v)))];
      assert.equal(solids.length, placed.length);
      // The lower incisors can look pointed from above. Distinguish
      // their biting edges from any root exposed through the gum.
      if (jaw === "lower") {
        const gumDistance = AutoMovieGeometryLoftAssembly.prepareDistance(sketchHumanGum(placed, MOUTH.gum, SHARE));
        for (const [i, tooth] of placed.entries()) {
          if (tooth.crown.kind !== "incisor") continue;
          const step = detailOf(sketchHumanTooth(tooth, SHARE));
          let inside = -Infinity;
          let left = Infinity;
          let right = -Infinity;
          for (let v = 0; v < group.length; ++v) {
            if (root(v) !== solids[i]) continue;
            const point: [number, number, number] = [
              1000 * teeth.positions[3 * v]!, 1000 * teeth.positions[3 * v + 1]!, 1000 * teeth.positions[3 * v + 2]!,
            ];
            const local = V.sub(point, tooth.neck);
            const level = V.dot(local, tooth.axis);
            if (level <= -step) inside = Math.max(inside, gumDistance(point));
            if (level < tooth.crown.height - step) continue;
            const across = V.dot(local, tooth.along);
            left = Math.min(left, across);
            right = Math.max(right, across);
          }
          // One mesh cell below the cutting edge, the tooth is still
          // wider than its neck. Both ends can miss by a cell.
          assert.ok(right - left > tooth.crown.neck - 2 * step, JSON.stringify({ name: tooth.name, left, right, step }));
          assert.ok(Number.isFinite(inside) && inside < 0, JSON.stringify({ name: tooth.name, inside, step }));
        }
      }
      // A front tooth reaches its tip to a mesh cell. A back one has its fossa there.
      const cell: number = Math.max(...placed.map((tooth) => detailOf(sketchHumanTooth(tooth, SHARE))));
      for (const { name, neck, axis, crown } of placed) {
        const tip: number[] = neck.map((x, a) => x + axis[a]! * crown.height);
        const gap: number = Math.min(...group.map((_, v) =>
          Math.sqrt(tip.map((x, a) => 1000 * teeth.positions[3 * v + a]! - x).reduce((sum, value) => sum + value * value, 0))));
        const front: boolean = crown.kind === "incisor" || crown.kind === "canine";
        assert.equal(gap < cell, front, `${name}: ${gap} mm from the tip`);
      }
    }
  });

  test("a crown leaves the gum and the tongue rests behind the lower teeth", (): void => {
    for (const [jaw, sign] of [["upper", -1], ["lower", 1]] as const) {
      const gum: IPiece = piece(`mouth.gum.${jaw}`);
      for (const tooth of MOUTH.teeth.filter((t) => t.jaw === jaw)) {
        const beside = (i: number): boolean => AutoMovieGeometryMath.hypot(
          1000 * gum.positions[i]! - tooth.neck[0], 1000 * gum.positions[i + 2]! - tooth.neck[2],
        ) < tooth.crown.width / 4;
        const crest: number = sign * (sign > 0 ? span(gum, 1, beside)[1] : span(gum, 1, beside)[0]);
        const rise: number = crest - sign * tooth.neck[1];
        assert.ok(rise > -CELLS[gum.name]! && rise < tooth.crown.height / 2, `${tooth.name}: gum rises ${rise} mm`);
      }
    }
    const tongue: IPiece = piece("mouth.tongue");
    const [back, tip] = span(tongue, 0);
    assert.ok(Math.abs(tip - MOUTH.tongue.tip) < TONGUE / 2 && Math.abs(back - MOUTH.tongue.back) < TONGUE / 2);
    const [floor, dorsum] = span(tongue, 1);
    assert.ok(floor > MOUTH.cavity[0]!.y - MOUTH.cavity[0]!.down);
    assert.ok(dorsum < MOUTH.palate[1]);
  });
});

test("a lost canine leaves the gum alone and a worn crown loses its height", (): void => {
  const { mouth } = HUMAN_TEST_FACES[Object.keys(HUMAN_TEST_FACES)[0]! as keyof typeof HUMAN_TEST_FACES];
  const size = (teeth: IAutoMovieHumanOralAnatomy["teeth"], name: string): number =>
    buildHumanMouthPieces({ ...mouth, teeth }, ACCURACY).find((piece) => piece.name === name)!.positions.length;
  const lost: IAutoMovieHumanOralAnatomy["teeth"] = mouth.teeth.map((tooth) => tooth.name === "upper.left.canine"
    ? { ...tooth, crown: { ...tooth.crown, missing: true } } : tooth);
  assert.ok(size(lost, "mouth.teeth.upper") < size(mouth.teeth, "mouth.teeth.upper"));
  assert.equal(size(lost, "mouth.teeth.lower"), size(mouth.teeth, "mouth.teeth.lower"));
  assert.ok(size(lost, "mouth.gum.upper") > 0);
});
