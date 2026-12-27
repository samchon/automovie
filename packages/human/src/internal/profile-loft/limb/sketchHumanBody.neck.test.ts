import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { readHumanNeckBaseGirth } from "../../test/skin-rig/readHumanNeckBaseGirth";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import { buildHumanSurface } from "../buildHumanSurface";
import { drawHumanFace } from "../face/drawHumanFace";
import { floorHumanChin } from "../face/floorHumanChin";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { sliceHumanSkin } from "./sliceHumanSkin";

/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
/** What the skin's accuracy hides is neither a turn nor a hollow. */
const HIDDEN: number = 1000 * HUMAN_SKIN_ACCURACY;
/** Height over which a step of the back is read, in millimetres. */
const RISE: number = 4;
/** ESTIMATE: under the occiput the muscles keep the skin of the nape nearer to upright than to level. */
const SHELF: number = RISE;
/** Directions before and behind the sides, in degrees from the left side towards the front. A roll there shows on no outline from the front. */
const OBLIQUE: readonly number[] = [-60, -30, 30, 60];
/** Levels of an oblique course lie this far apart at most, in millimetres. */
const ROLL: number = 2;

const PEOPLE: readonly (readonly [string, () => IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "heavyMan", "smallWoman", "largeMan", "child"] as const).map((name) => [name, () => HUMAN_TEST_PEOPLE[name].params] as const),
  ["F1", () => F1_PARAMETERS],
  ...["eli", "alex"].map((name) => [name, () => HUMAN_CAST[name]!.parameters] as const),
];

interface IExtent {
  readonly side: number;
  readonly back: number;
  readonly front: number;
}

/** The neck of one person from under the notch of the breastbone up to the skull, in millimetres: left, up and forward. */
interface INeck {
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly body: IAutoMovieHumanBodyMeasures;
  readonly trunk: IHumanSkinSketch;
  readonly head: IHumanSkinSketch;
  /** Height at which the floor under the chin meets the throat. */
  readonly cervical: number;
  /** Height of the lowest point of the chin. */
  readonly chin: number;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  /** The skin of the trunk and the head, joined as in the assembly of the whole skin. */
  readonly skin: { readonly positions: Float64Array; readonly normals: Float64Array; readonly indices: Uint32Array };
  readonly cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
}

function draw(params: IAutoMovieHumanParameters): INeck {
  const joints: INeck["joints"] = humanCanonicalJointsOf(params);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const laid = layHumanTrunk(joints, body, notes, undefined, floorHumanChin(joints.leftEye!, body, identity));
  const face = drawHumanFace(joints, body, identity, laid.neck, notes);
  const draw = prepareHumanBodyDrawing(body);
  // The only rows that depend on the floor between the thighs lie below the hip.
  const trunk = draw.torso(laid);
  const head = draw.head(laid.tube, face.sketches.head!);
  draw.back(trunk, notes);
  // The rows round the neck alone, closed far enough off to leave the neck as it is.
  const [low, high]: readonly [number, number] = [body.suprasternaleHeight, joints.atlas![1]];
  const near = ({ rows, detail, half, turns = [] }: IHumanSkinSketch): IHumanSkinSketch => {
    const middles: AutoMovieVector3Tuple[] = rows.map((row) => row.reduce<AutoMovieVector3Tuple>(
      ([x, y, z], one) => [x + one[0] / row.length, y + one[1] / row.length, z + one[2] / row.length], [0, 0, 0]));
    const kept: number[] = middles.flatMap(([, y], i) => (y > low - 40 && y < high + 20 ? [i] : []));
    return {
      detail, half, rows: kept.map((i) => rows[i]!), start: middles[kept[0]!]!, end: middles[kept.at(-1)!]!,
      turns: turns.flatMap(({ row, points }) => (kept.includes(row) ? [{ row: kept.indexOf(row), points }] : [])),
    };
  };
  const join: IHumanSkinNode.IBlend | null = joinOf(HUMAN_SKIN_ASSEMBLY);
  assert.ok(join);
  const surface: IHumanSurface = buildHumanSurface({ ...join, children: ["trunk", "head"] }, { trunk: near(trunk), head: near(head) });
  // Metres forward, up and right become millimetres left, up and forward.
  const turn = (source: ArrayLike<number>, scale: number): Float64Array =>
    Float64Array.from(source, (_, i) => scale * (i % 3 === 0 ? -source[i + 2]! : i % 3 === 1 ? source[i]! : source[i - 2]!));
  const skin: INeck["skin"] = {
    positions: turn(surface.positions, 1000), normals: turn(surface.normals, 1), indices: Uint32Array.from(surface.indices),
  };
  return { joints, body, trunk, head, notes, skin, cervical: face.landmarks.cervical[1], chin: face.landmarks.menton[1], cut: prepareHumanSkinContours(skin) };
}

/** The join of the product's assembly at which the trunk meets the head. */
function joinOf(node: IHumanSkinNode): IHumanSkinNode.IBlend | null {
  if (typeof node === "string") return null;
  if (node.type === "pair") return joinOf(node.child);
  if (node.children.includes("trunk")) return node;
  return node.children.reduce<IHumanSkinNode.IBlend | null>((found, child) => found ?? joinOf(child), null);
}

/** Radius over which the skins of the trunk and the head pass into each other, in millimetres. */
function widthOf(head: IHumanSkinSketch): number {
  const { radius } = joinOf(HUMAN_SKIN_ASSEMBLY)!;
  assert.ok(typeof radius !== "number" && radius.of.join() === "head");
  return radius.share * head.half!;
}

/** How far a section of one part lies to the left, and behind and before on the median line. */
function extentOf(cut: readonly (readonly [side: number, forward: number])[]): IExtent | null {
  // Each part has a row of points on the median line. The first ring of the head leans, and a level through its rim alone meets that line nowhere.
  const depths: number[] = cut.filter(([x]) => Math.abs(x) < 1e-6).map(([, z]) => z);
  if (!depths.length) return null;
  return { side: Math.max(...cut.map(([x]) => x)), back: Math.min(...depths), front: Math.max(...depths) };
}

/**
 * How far the joined skin lies to the left at a level, and behind and before on the median
 * line. The neck points lie on that line, and the collar bones and the muscles beside it stand out farther.
 */
function around({ cut }: INeck, level: number): IExtent {
  const contours: IHumanSkinContour[] = cut({ x: 0, y: level, z: 0 }, { x: 0, y: 1, z: 0 });
  const depths: number[] = contours.flatMap(({ points, chords }) => chords.flatMap(([i, k]) => {
    const [a, b]: [IAutoMovieVector3, IAutoMovieVector3] = [points[i]!, points[k]!];
    if (a.x * b.x > 0 || a.x === b.x) return [];
    return [a.z + (b.z - a.z) * a.x / (a.x - b.x)];
  }));
  assert.ok(depths.length > 1, `no skin at ${level}`);
  return {
    side: Math.max(...contours.flatMap(({ points }) => points.map(({ x }) => x))), back: Math.min(...depths), front: Math.max(...depths),
  };
}

/** How far the joined skin lies from the middle between the back and the front of a level, in a direction in degrees from the left side towards the front. */
function outOf(neck: INeck, level: number, turn: number): number {
  const { joints: { neck: root, atlas }, cut } = neck;
  const middle: number = root![2] + (atlas![2] - root![2]) * (level - root![1]) / (atlas![1] - root![1]);
  const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
  return Math.max(...cut({ x: 0, y: level, z: 0 }, { x: 0, y: 1, z: 0 }).flatMap(({ points, chords }) => chords.flatMap(([i, k]) => {
    const [a, b]: [IAutoMovieVector3, IAutoMovieVector3] = [points[i]!, points[k]!];
    const [p, q]: [number, number] = [(a.z - middle) * cos - a.x * sin, (b.z - middle) * cos - b.x * sin];
    if (p * q > 0 || p === q) return [];
    const t: number = p / (p - q);
    return [(a.x + (b.x - a.x) * t) * cos + (a.z + (b.z - a.z) * t - middle) * sin];
  })));
}

/** Shortest way from a point to the skin of a part, whose faces are read at quarters of their sides. */
function wayTo(point: AutoMovieVector3Tuple, rows: IHumanSkinSketch["rows"]): number {
  let least: number = Infinity;
  for (let i: number = 1; i < rows.length; ++i) rows[i]!.forEach((a, k, row) => {
    const next: number = (k + 1) % row.length;
    const [b, c, d]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [row[next]!, rows[i - 1]![k]!, rows[i - 1]![next]!];
    // No point of a face lies farther from its corner than both of its sides together.
    if (V.norm(V.sub(a, point)) - 2 * Math.max(V.norm(V.sub(b, a)), V.norm(V.sub(c, a)), V.norm(V.sub(d, a))) > least) return;
    for (let u: number = 0; u < 1; u += 0.25) for (let v: number = 0; v < 1; v += 0.25)
      least = Math.min(least, V.norm(V.sub(V.combine([[(1 - u) * (1 - v), a], [u * (1 - v), b], [(1 - u) * v, c], [u * v, d]]), point)));
  });
  return least;
}

/** Where a course over the levels turns by more than the skin's accuracy hides. */
function turnsOf(levels: readonly number[], read: (level: number) => number): string[] {
  const course: number[] = levels.map(read);
  const turns: string[] = [];
  let [way, extreme, at]: [number, number, number] = [0, course[0]!, 0];
  course.forEach((value, i) => {
    if (way * (value - extreme) > 0) [extreme, at] = [value, i];
    else if (Math.abs(value - extreme) > HIDDEN) {
      if (way) turns.push(`${extreme.toFixed(1)} at ${levels[at]!.toFixed(1)}`);
      [way, extreme, at] = [Math.sign(value - extreme), value, i];
    }
  });
  return turns;
}

interface IStep {
  readonly level: number;
  readonly step: number;
}

/** The greatest way that the back runs forward or back within one rise, from the back neck point up to the atlas. */
function stepOf(neck: INeck): IStep {
  const { joints: { atlas }, body: { cervicaleHeight } } = neck;
  const course: IStep[] = Array.from({ length: Math.floor(atlas![1] - cervicaleHeight) + 1 }, (_, i) =>
    ({ level: cervicaleHeight + i, step: around(neck, cervicaleHeight + i).back }));
  return course.slice(0, -RISE).map(({ level, step }, i): IStep => ({ level, step: Math.abs(course[i + RISE]!.step - step) }))
    .reduce((most, one) => (one.step > most.step ? one : most));
}

/** Levels from one to another, both ends among them. */
const levelsOf = (from: number, to: number, steps: number): number[] =>
  Array.from({ length: steps + 1 }, (_, i) => from + i * (to - from) / steps);

function tell(neck: INeck): string {
  const { joints, body, trunk, head, cervical, notes } = neck;
  const print = (extent: IExtent | null): string =>
    extent ? `${extent.side.toFixed(1)} [${extent.back.toFixed(1)}, ${extent.front.toFixed(1)}]` : "none";
  return [
    ...["neck", "atlas"].map((name) => `${name} ${joints[name]!.map((one) => one.toFixed(1)).join(" ")}`),
    `cervicale ${body.cervicaleHeight.toFixed(1)}, side neck ${body.sideNeckPointHeight.toFixed(1)}, suprasternale ${body.suprasternaleHeight.toFixed(1)}, under the chin ${cervical.toFixed(1)}`,
    `neck ${body.neckCircumference.toFixed(1)}, base ${body.neckBaseCircumference.toFixed(1)}`,
    ...levelsOf(body.suprasternaleHeight, joints.atlas![1], 12).map((level) => {
      const [low, high] = [trunk, head].map(({ rows }) => extentOf(sliceHumanSkin(level, [rows], [])));
      return `y ${level.toFixed(1)}: skin ${print(around(neck, level))}, trunk ${print(low!)}, head ${print(high!)}`;
    }),
    ...notes.filter(({ detail }) => /neck|suprasternale|cervicale/iu.test(detail)).map(({ node, detail }) => `${node}: ${detail}`),
  ].join("\n");
}

describe.each(PEOPLE)("the neck of %s", (_, stated): void => {
  // All cases read the same drawing.
  let drawn: INeck | undefined;
  afterAll((): void => {
    drawn = undefined;
  });
  const drawOnce = (): INeck => (drawn ??= draw(stated()));

  test("stands in the trunk over the whole throat and nape", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { neck: root, atlas }, trunk, head } = neck;
    // Between half a neck below its root and the root's upper end the skins of both parts meet.
    const gaps: string[] = levelsOf(-0.5, 0.15, 26).flatMap((share) => {
      const level: number = root![1] + share * (atlas![1] - root![1]);
      const [below, above] = [trunk, head].map(({ rows }) => extentOf(sliceHumanSkin(level, [rows], [])));
      if (!below || !above) return [];
      const gap: number = Math.max(above.back - below.front, below.back - above.front);
      return gap > 0 ? [`${gap.toFixed(2)} mm of air at ${level.toFixed(1)}`] : [];
    });
    assert.deepEqual(gaps, [], tell(neck));
  });

  test("narrows from the shoulders and widens to the head in one sweep", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { atlas }, body } = neck;
    // From the back neck point to the atlas the nape is one hollow, and the sides from the side neck points on are another.
    const sweep = (from: number, read: (one: IExtent) => number): string[] =>
      turnsOf(levelsOf(from, atlas![1], 32), (level) => read(around(neck, level)));
    const sides: string[] = sweep(body.sideNeckPointHeight, ({ side }) => side);
    const nape: string[] = sweep(body.cervicaleHeight, ({ back }) => -back);
    assert.ok(sides.length <= 1 && nape.length <= 1, `sides turn at ${sides.join(", ")}; nape turns at ${nape.join(", ")}\n${tell(neck)}`);
  });

  test("carries no roll before or behind its sides", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { atlas }, body, cervical } = neck;
    const rolls: string[] = OBLIQUE.flatMap((turn) => {
      // Before the sides the floor under the chin ends the neck.
      const high: number = turn > 0 ? Math.min(atlas![1], cervical) : atlas![1];
      const low: number = body.sideNeckPointHeight;
      const turns: string[] = turnsOf(levelsOf(low, high, Math.max(1, Math.ceil((high - low) / ROLL))), (level) => outOf(neck, level, turn));
      return turns.length > 1 ? [`${turn} degrees: ${turns.join(", ")}`] : [];
    });
    assert.deepEqual(rolls, [], tell(neck));
  });

  test("has no shelf in the nape", (): void => {
    const neck: INeck = drawOnce();
    const { level, step }: IStep = stepOf(neck);
    assert.ok(step <= SHELF, `the back runs ${step.toFixed(1)} mm in ${RISE} mm of height at ${level.toFixed(1)}\n${tell(neck)}`);
  });

  test("runs the throat straight up from the notch", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { neck: root, atlas }, body: { suprasternaleHeight: low }, cervical, head } = neck;
    // The throat ends at the middle of the neck, or below it where the join begins to round the corner to the floor under the chin.
    const high: number = Math.min(placeHumanNeckMiddle(root!, atlas!)[1], cervical - widthOf(head));
    const [from, to]: [number, number] = [around(neck, low).front, around(neck, high).front];
    const off: string[] = levelsOf(low, high, 24).flatMap((level) => {
      const { front } = around(neck, level);
      const straight: number = from + (to - from) * (level - low) / (high - low);
      return Math.abs(front - straight) > BUDGET || front < Math.min(from, to) - HIDDEN
        ? [`${(front - straight).toFixed(1)} at ${level.toFixed(1)}`] : [];
    });
    assert.deepEqual(off, [], tell(neck));
  });

  test("buries each end of the join more than two of its radii deep", (): void => {
    const { trunk, head } = drawOnce();
    // The two skins pass into each other over one radius on either side. A shallower end would show in the seam.
    const asked: number = 2 * widthOf(head);
    const shallow: string[] = ([["trunk", trunk.rows.at(-1)!, head.rows], ["head", head.rows[0]!, trunk.rows]] as const).flatMap(([part, ring, rows]) => {
      const least: number = Math.min(...ring.map((point) => wayTo(point, rows)));
      return least > asked ? [] : [`${part} ${least.toFixed(1)}`];
    });
    assert.deepEqual(shallow, [], `for ${asked.toFixed(1)}`);
  });

  test("turns no face over where the head joins the trunk", (): void => {
    const { joints: { neck: root, atlas }, body, skin: { positions, normals, indices } } = drawOnce();
    const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
    const turned: AutoMovieVector3Tuple[] = [];
    for (let i: number = 0; i < indices.length; i += 3) {
      const ids: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
      const [a, b, c]: AutoMovieVector3Tuple[] = ids.map((id) => read(positions, id));
      if ([a!, b!, c!].some(([, y]) => y < body.suprasternaleHeight || y > atlas![1])) continue;
      const outward: AutoMovieVector3Tuple = V.combine(ids.map((id) => [1, read(normals, id)]));
      if (V.dot(V.cross(V.sub(b!, a!), V.sub(c!, a!)), outward) <= 0) turned.push(a!);
    }
    // The shoulders end at the root of the neck, over which the trunk runs into the head.
    const parts: string[] = [turned.filter(([, y]) => y >= root![1]), turned.filter(([, y]) => y < root![1])].map((part, i) =>
      `${part.length} ${i ? "under" : "over"} the root: ${part.slice(0, 8).map((at) => at.map((one) => one.toFixed(1)).join(", ")).join(" | ")}`);
    assert.equal(turned.length, 0, `faces turned over, ${parts.join("; ")}`);
  });

  test("has the stated girth of its base", (): void => {
    const neck: INeck = drawOnce();
    const { cut, body, trunk, chin } = neck;
    const { cervicaleHeight, sideNeckPointHeight, neckBaseCircumference } = body;
    const { back, front } = around(neck, sideNeckPointHeight);
    // Where the chin hangs lower than the side neck points, as a child's does, it stands before the ring. The tape runs under it, on the throat.
    const throat: number = chin < sideNeckPointHeight ? extentOf(sliceHumanSkin(sideNeckPointHeight, [trunk.rows], []))!.front : Infinity;
    const girth: number = readHumanNeckBaseGirth({
      cut: (point, normal) => cut(point, normal).map((contour) =>
        ({ ...contour, points: contour.points.map((one) => ({ ...one, z: Math.min(one.z, throat) })) })),
      neckBack: { x: 0, y: cervicaleHeight, z: around(neck, cervicaleHeight).back },
      sideNeckCenter: { x: 0, y: sideNeckPointHeight, z: (back + Math.min(front, throat)) / 2 },
    }).girth;
    assert.ok(Math.abs(girth - neckBaseCircumference) <= Math.max(BUDGET, 0.005 * neckBaseCircumference),
      `${girth.toFixed(1)} mm for ${neckBaseCircumference.toFixed(1)}\n${tell(neck)}`);
  });

  test("passes through the back and the front neck point", (): void => {
    const neck: INeck = drawOnce();
    const { body } = neck;
    // Both points end on bones of the upper chest: Young 1983 (FAA-AM-83-16) has them 0.344 of the breadth over
    // the acromia apart on a standing woman, and Robbins 1983 (UMTRI-83-53-2) 0.353 on men.
    const [way, down]: [number, number] = [(body.sex === "female" ? 0.344 : 0.353) * body.biacromialBreadth, body.cervicaleHeight - body.suprasternaleHeight];
    const ahead: number = body.cervicaleForward + Math.sqrt(way * way - down * down);
    const errors: [string, number][] = [
      ["cervicale", around(neck, body.cervicaleHeight).back - body.cervicaleForward],
      ["suprasternale", around(neck, body.suprasternaleHeight).front - ahead],
    ];
    assert.deepEqual(errors.filter(([, error]) => Math.abs(error) > BUDGET)
      .map(([point, error]) => `${point} ${error.toFixed(1)} mm`), [], tell(neck));
  });
});
