import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector, AutoMovieGeometryTolerance } from "@automovie/geometry";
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
import { prepareHumanNeckPart } from "../../test/skin-rig/prepareHumanNeckPart";
import { prepareHumanNeckSkin } from "../../test/skin-rig/prepareHumanNeckSkin";
import { readHumanNeckBaseGirth } from "../../test/skin-rig/readHumanNeckBaseGirth";
import { readHumanNeckRay } from "../../test/skin-rig/readHumanNeckRay";
import { triangulateHumanSketches } from "../../test/skin-rig/triangulateHumanSketches";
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
  readonly unseated: IHumanSkinSketch;
  readonly head: IHumanSkinSketch;
  /** Height at which the floor under the chin meets the throat. */
  readonly cervical: number;
  /** Height of the lowest point of the chin. */
  readonly chin: number;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  /** The skin of the trunk and the head, joined as in the assembly of the whole skin. */
  readonly skin: ReturnType<typeof prepareHumanNeckSkin>;
  readonly describeFace: (index: number) => string;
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
  const parts: Readonly<Record<string, ReturnType<typeof prepareHumanNeckPart>>> = {
    trunk: prepareHumanNeckPart(trunk, low, high), head: prepareHumanNeckPart(head, low, high),
  };
  const join: IHumanSkinNode.IBlend | null = joinOf(HUMAN_SKIN_ASSEMBLY);
  assert.ok(join);
  const surface: IHumanSurface = buildHumanSurface({ ...join, children: ["trunk", "head"] },
    { trunk: parts.trunk!.sketch, head: parts.head!.sketch });
  const skin = prepareHumanNeckSkin(surface);
  // Only failed faces need the two diagonal choices of their original quad. A negative dot
  // means that seating has turned a triangle past perpendicular to its original normal.
  const seated = (rows: readonly (number | string)[], columns: readonly number[]): string => {
    const [low, high] = rows;
    if (typeof low !== "number" || typeof high !== "number" || low === high) return "";
    const normals = (part: IHumanSkinSketch) => {
      const [a, b, c, d] = [low, high].flatMap((r) => columns.map((j) => part.rows[r]![j]!));
      return [[a!, b!, c!], [b!, d!, c!], [a!, b!, d!], [a!, d!, c!]].map(([p, q, r]) =>
        AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(q!, p!), AutoMovieGeometrySolidVector.sub(r!, p!)));
    };
    const before = normals(face.sketches.head!);
    return ` seat normal dots (both diagonals, mm^4) ${normals(head).map((n, i) => AutoMovieGeometrySolidVector.dot(n, before[i]!)).join(",")}`;
  };
  const describeFace = (index: number): string => {
    const { ids, points, sign } = skin.face(index);
    const corners = ids.map((id, i) => {
      const name = surface.parts[surface.owners[id]!]!;
      const row = surface.charts[2 * id]!;
      const turn = surface.charts[2 * id + 1]!;
      const source = parts[name]!.locate(row, turn);
      return `${id} (${points[i]!.join(",")}) ${name} chart(${row},${turn}) rows ${source.rows} columns ${source.columns}` +
        (name === "head" ? seated(source.rows, source.columns) : "");
    });
    return `face ${index} S=${sign}: ${corners.join(" | ")}`;
  };
  return {
    joints, body, trunk, unseated: face.sketches.head!, head, notes, skin, describeFace, cervical: face.landmarks.cervical[1],
    chin: face.landmarks.menton[1], cut: prepareHumanSkinContours(skin),
  };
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

/**
 * Sagittal intervals of the closed part, in millimetres. A horizontal
 * cut of a leaning rim can meet only one upright column. Its other
 * intersection lies on the triangle fan between the rim and its pole.
 * Read each edge once for all levels and retain only median crossings.
 */
function neckIntervals(
  { rows, start, end }: Pick<IHumanSkinSketch, "rows" | "start" | "end">,
  levels: readonly number[],
): readonly (readonly [back: number, front: number] | undefined)[] {
  const spans: ([number, number] | undefined)[] = Array.from({ length: levels.length });
  const edge = (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): void => {
    if (Math.min(from[0], to[0]) >= MEDIAN || Math.max(from[0], to[0]) <= -MEDIAN) return;
    for (let i = 0; i < levels.length; ++i) {
      const y = levels[i]!;
      if ((from[1] < y) === (to[1] < y)) continue;
      const share = (y - from[1]) / (to[1] - from[1]);
      if (Math.abs(from[0] + share * (to[0] - from[0])) >= MEDIAN) continue;
      const z = from[2] + share * (to[2] - from[2]);
      const span = spans[i];
      if (!span) spans[i] = [z, z];
      else {
        span[0] = Math.min(span[0], z);
        span[1] = Math.max(span[1], z);
      }
    }
  };
  if (start) for (const point of rows[0]!) edge(start, point);
  for (let i = 1; i < rows.length; ++i)
    rows[i]!.forEach((to, j) => edge(rows[i - 1]![j]!, to));
  if (end) for (const point of rows.at(-1)!) edge(point, end);
  return spans;
}

/** Lateral coordinate identifying a median column, in millimetres. */
const MEDIAN: number = 1e-6;

test("a tilted neck ring closes across its pole as well as along the upright columns", () => {
  const rim: AutoMovieVector3Tuple[] = [[0, 2, -4], [4, 1, 0], [0, 0, 4], [-4, 1, 0]];
  const level: AutoMovieVector3Tuple[] = rim.map(([x, , z]) => [x, 4, z]);
  const start: AutoMovieVector3Tuple = [0, 1, 0];
  const levels = [-1, 0.5, 1.5, 2.5];
  const expected = [undefined, [2, 4], [-2, 4], [-4, 4]];
  assert.deepEqual(neckIntervals({ rows: [rim, level], start }, levels), expected);
  assert.deepEqual(neckIntervals({ rows: [level, rim], end: start }, levels), expected);
});

/** How far a section of one part lies to the left, and behind and before on the median line. */
function extentOf(cut: readonly (readonly [side: number, forward: number])[]): IExtent | null {
  // Each part has a row of points on the median line. The first ring of the head leans, and a level through its rim alone meets that line nowhere.
  const depths: number[] = cut.filter(([x]) => Math.abs(x) < MEDIAN).map(([, z]) => z);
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

/** Read the identical horizontal ray on the assembled surface and on each separate part. */
function ray(neck: INeck, level: number, turn: number, cut: INeck["cut"]) {
  const { neck: root, atlas } = neck.joints;
  const middle = root![2] + (atlas![2] - root![2]) * (level - root![1]) / (atlas![1] - root![1]);
  return readHumanNeckRay(cut({ x: 0, y: level, z: 0 }, { x: 0, y: 1, z: 0 }), middle, turn);
}

/** Both straight diagonals are comparisons only. The gate reads the joined loft. */
function separate(neck: INeck): (level: number, turn: number) => string {
  const cuts = (["trunk", "head"] as const).flatMap((owner) => [false, true].map((flip) => {
    const { positions, indices } = triangulateHumanSketches([{ owner, sketch: neck[owner] }], flip);
    const drawing = Float64Array.from(positions, (_, i) =>
      1000 * (i % 3 === 0 ? -positions[i + 2]! : i % 3 === 1 ? positions[i]! : positions[i - 2]!));
    const cut = prepareHumanSkinContours({ positions: drawing, indices });
    return (level: number, turn: number) => {
      const hit = ray(neck, level, turn, cut);
      return `${owner} flip=${flip} ${hit ? `${hit.radius} face ${hit.face}` : "none"}`;
    };
  }));
  return (level, turn) => cuts.map((cut) => cut(level, turn)).join(", ");
}

/** Shortest way from a point to the skin of a part, whose faces are read at quarters of their sides. */
function wayTo(point: AutoMovieVector3Tuple, rows: IHumanSkinSketch["rows"]): number {
  let least: number = Infinity;
  for (let i: number = 1; i < rows.length; ++i) rows[i]!.forEach((a, k, row) => {
    const next: number = (k + 1) % row.length;
    const [b, c, d]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [row[next]!, rows[i - 1]![k]!, rows[i - 1]![next]!];
    // No point of a face lies farther from its corner than both of its sides together.
    if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(a, point)) - 2 * Math.max(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(b, a)), AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(c, a)), AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(d, a))) > least) return;
    for (let u: number = 0; u < 1; u += 0.25) for (let v: number = 0; v < 1; v += 0.25)
      least = Math.min(least, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.combine([[(1 - u) * (1 - v), a], [u * (1 - v), b], [(1 - u) * v, c], [u * v, d]]), point)));
  });
  return least;
}

/** Where a course over the levels turns by more than the skin's accuracy hides. */
function turnsOf(levels: readonly number[], read: (level: number, index: number) => number, extrema?: number[]): string[] {
  const course: number[] = levels.map(read);
  const turns: string[] = [];
  let [way, extreme, at]: [number, number, number] = [0, course[0]!, 0];
  course.forEach((value, i) => {
    if (way * (value - extreme) > 0) [extreme, at] = [value, i];
    else if (Math.abs(value - extreme) > HIDDEN) {
      if (way) {
        turns.push(`${extreme.toFixed(1)} at ${levels[at]!.toFixed(1)}`);
        extrema?.push(at);
      }
      [way, extreme, at] = [Math.sign(value - extreme), value, i];
    }
  });
  return turns;
}

interface IStep {
  readonly level: number;
  readonly step: number;
  readonly ends: readonly [IExtent, IExtent];
}

/** The greatest way that the back runs forward or back within one rise, from the back neck point up to the atlas. */
function stepOf(neck: INeck): IStep {
  const { joints: { atlas }, body: { cervicaleHeight } } = neck;
  const course = Array.from({ length: Math.floor(atlas![1] - cervicaleHeight) + 1 }, (_, i) =>
    around(neck, cervicaleHeight + i));
  return course.slice(0, -RISE).map((start, i): IStep => ({
    level: cervicaleHeight + i, step: Math.abs(course[i + RISE]!.back - start.back), ends: [start, course[i + RISE]!],
  }))
    .reduce((most, one) => (one.step > most.step ? one : most));
}

/** Levels from one to another, both ends among them. */
const levelsOf = (from: number, to: number, steps: number): number[] =>
  Array.from({ length: steps + 1 }, (_, i) => from + i * (to - from) / steps);

function tell(neck: INeck, samples: readonly (readonly [number, IExtent])[] = []): string {
  const { joints, body, trunk, head, cervical, notes } = neck;
  const print = (extent: IExtent | null): string =>
    extent ? `${extent.side.toFixed(1)} [${extent.back.toFixed(1)}, ${extent.front.toFixed(1)}]` : "none";
  return [
    ...["neck", "atlas"].map((name) => `${name} ${joints[name]!.map((one) => one.toFixed(1)).join(" ")}`),
    `cervicale ${body.cervicaleHeight.toFixed(1)}, side neck ${body.sideNeckPointHeight.toFixed(1)}, suprasternale ${body.suprasternaleHeight.toFixed(1)}, under the chin ${cervical.toFixed(1)}`,
    `neck ${body.neckCircumference.toFixed(1)}, base ${body.neckBaseCircumference.toFixed(1)}`,
    ...samples.map(([level, skin]) => {
      const parts = [trunk, neck.unseated, head].map(({ rows }) => extentOf(sliceHumanSkin(level, [rows], [])));
      return `y ${level}: trunk, original head, seated head, joined (side [back, front] mm) ${JSON.stringify([...parts, skin])}`;
    }),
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
    const levels = levelsOf(-0.5, 0.15, 26).map((share) => root![1] + share * (atlas![1] - root![1]));
    const lower = neckIntervals(trunk, levels);
    const upper = neckIntervals(head, levels);
    const gaps: string[] = levels.flatMap((level, i) => {
      const below = lower[i];
      const above = upper[i];
      if (!below || !above) return [];
      const gap = Math.max(above[0] - below[1], below[0] - above[1]);
      return gap > 0 ? [`${gap} mm of air at ${level} between [${below}] and [${above}]`] : [];
    });
    assert.deepEqual(gaps, [], gaps.length ? tell(neck) : undefined);
  });

  test("narrows from the shoulders and widens to the head in one sweep", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { atlas }, body } = neck;
    // From the back neck point to the atlas the nape is one hollow, and the sides from the side neck points on are another.
    const samples: [number, IExtent][] = [];
    const sweep = (from: number, read: (one: IExtent) => number): string[] => {
      const levels = levelsOf(from, atlas![1], 32);
      const course = levels.map((level) => around(neck, level));
      const extrema: number[] = [];
      const turns = turnsOf(levels, (_level, i) => read(course[i]!), extrema);
      if (turns.length > 1) for (const i of extrema) samples.push([levels[i]!, course[i]!]);
      return turns;
    };
    const sides: string[] = sweep(body.sideNeckPointHeight, ({ side }) => side);
    const nape: string[] = sweep(body.cervicaleHeight, ({ back }) => -back);
    assert.ok(sides.length <= 1 && nape.length <= 1, sides.length <= 1 && nape.length <= 1 ? undefined : `sides turn at ${sides.join(", ")}; nape turns at ${nape.join(", ")}\n${tell(neck, samples)}`);
  });

  test("carries no roll before or behind its sides", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { atlas }, body, cervical } = neck;
    let before: ReturnType<typeof separate> | undefined;
    const rolls: string[] = OBLIQUE.flatMap((turn) => {
      // Before the sides the floor under the chin ends the neck.
      const high: number = turn > 0 ? Math.min(atlas![1], cervical) : atlas![1];
      const low: number = body.sideNeckPointHeight;
      const levels = levelsOf(low, high, Math.max(1, Math.ceil((high - low) / ROLL)));
      const hits = levels.map((level) => ray(neck, level, turn, neck.cut));
      const extrema: number[] = [];
      const turns = turnsOf(levels, (level, index) => {
        const hit = hits[index];
        assert.ok(hit && hit.radius > 0, `No neck at ${level} mm in direction ${turn}`);
        return hit.radius;
      }, extrema);
      if (turns.length <= 1) return [];
      const comparison = before ??= separate(neck);
      const details = extrema.map((i) => {
        const hit = hits[i]!;
        return `${hit.radius} at ${levels[i]}: ${neck.describeFace(hit.face)}\n${comparison(levels[i]!, turn)}`;
      });
      return [`${turn} degrees: ${turns.join(", ")}\n${details.join("\n")}`];
    });
    assert.deepEqual(rolls, [], rolls.length ? tell(neck) : undefined);
  });

  test("has no shelf in the nape", (): void => {
    const neck: INeck = drawOnce();
    const { level, step, ends }: IStep = stepOf(neck);
    assert.ok(step <= SHELF, step <= SHELF ? undefined : `the back runs ${step.toFixed(1)} mm in ${RISE} mm of height at ${level.toFixed(1)}\n${tell(neck, [[level, ends[0]], [level + RISE, ends[1]]])}`);
  });

  test("runs the throat straight up from the notch", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { neck: root, atlas }, body: { suprasternaleHeight: low }, cervical, head } = neck;
    // The throat ends at the middle of the neck, or below it where the join begins to round the corner to the floor under the chin.
    const high: number = Math.min(placeHumanNeckMiddle(root!, atlas!)[1], cervical - widthOf(head));
    const [from, to]: [number, number] = [around(neck, low).front, around(neck, high).front];
    const samples: [number, IExtent][] = [];
    const off: string[] = levelsOf(low, high, 24).flatMap((level) => {
      const skin = around(neck, level);
      const { front } = skin;
      const straight: number = from + (to - from) * (level - low) / (high - low);
      if (Math.abs(front - straight) > BUDGET || front < Math.min(from, to) - HIDDEN) {
        samples.push([level, skin]);
        return [`${(front - straight).toFixed(1)} at ${level.toFixed(1)}`];
      }
      return [];
    });
    assert.deepEqual(off, [], off.length ? tell(neck, samples) : undefined);
  });

  test("buries each end of the join more than two of its radii deep", (): void => {
    const { trunk, head } = drawOnce();
    // The two skins pass into each other over one radius on either side. A shallower end would show in the seam.
    const asked: number = 2 * widthOf(head);
    const shallow: string[] = [];
    for (const [part, ring, tip, neighbour] of [
      ["trunk", trunk.rows.at(-1)!, trunk.end, head], ["head", head.rows[0]!, head.start, trunk],
    ] as const) {
      assert.ok(tip && ring.length);
      const signed = AutoMovieGeometryLoftAssembly.prepareDistance(neighbour);
      const least: number = Math.min(...ring.map((point) => wayTo(point, neighbour.rows)));
      const outside: number = Math.max(...ring.map((point) => signed(point)));
      const end: number = signed(tip);
      if (least > asked && outside < -asked && end < -asked) continue;
      shallow.push(`${part} grid ${least}, signed ring ${outside}, signed cap ${end} mm`);
    }
    assert.deepEqual(shallow, [], `for ${asked.toFixed(1)}`);
  });

  test("turns no face over where the head joins the trunk", (): void => {
    const { joints: { neck: root, atlas }, body, skin, describeFace } = drawOnce();
    const turned: string[] = [];
    const crossing: string[] = [];
    for (let i = 0; i < skin.indices.length / 3; ++i) {
      const { points, sign } = skin.face(i);
      if (sign > 0) continue;
      if (points.some(([, y]) => y < body.suprasternaleHeight || y > atlas![1])) {
        if (points.some(([, y]) => y >= body.suprasternaleHeight) && points.some(([, y]) => y <= atlas![1]))
          crossing.push(describeFace(i));
        continue;
      }
      turned.push(`${points[0]![1] >= root![1] ? "over" : "under"} the root: ${describeFace(i)}`);
    }
    assert.deepEqual({ turned, crossing }, { turned: [], crossing: [] }, turned.length || crossing.length
      ? [`${turned.length} turned, ${crossing.length} crossing of ${skin.indices.length / 3} faces`, ...turned, ...crossing].join("\n")
      : undefined);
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
    const fits = AutoMovieGeometryTolerance.withinSize(girth, neckBaseCircumference);
    assert.ok(fits, fits ? undefined : `${girth.toFixed(1)} mm for ${neckBaseCircumference.toFixed(1)}\n${tell(neck)}`);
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
    const misses = errors.filter(([, error]) => Math.abs(error) > BUDGET)
      .map(([point, error]) => `${point} ${error.toFixed(1)} mm`);
    assert.deepEqual(misses, [], misses.length ? tell(neck) : undefined);
  });
});
