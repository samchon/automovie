import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
import { sketchHumanSkin } from "../sketchHumanSkin";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { sliceHumanSkin } from "./sliceHumanSkin";

/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
/** What the skin's accuracy hides is neither a turn nor a hollow. */
const HIDDEN: number = 1000 * HUMAN_SKIN_ACCURACY;

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "heavyMan", "smallWoman", "largeMan", "child"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
  ["F1", F1_PARAMETERS],
  ...["eli", "alex"].map((name) => [name, HUMAN_CAST[name]!.parameters] as const),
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
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  /** The skin of the trunk and the head, joined as in the assembly of the whole skin. */
  readonly skin: { readonly positions: Float64Array; readonly normals: Float64Array; readonly indices: Uint32Array };
  readonly cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
}

function draw(params: IAutoMovieHumanParameters): INeck {
  const joints: INeck["joints"] = humanCanonicalJointsOf(params);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const { sketches: { trunk, head }, face, notes } = sketchHumanSkin(joints, body, humanHeadAnatomyResolve(params, body));
  assert.ok(trunk && head);
  // The rows round the neck alone, closed far enough off to leave the neck as it is.
  const [low, high]: readonly [number, number] = [body.suprasternaleHeight, joints.atlas![1]];
  const near = ({ rows, detail, half }: IHumanSkinSketch): IHumanSkinSketch => {
    const middles: AutoMovieVector3Tuple[] = rows.map((row) => row.reduce<AutoMovieVector3Tuple>(
      ([x, y, z], one) => [x + one[0] / row.length, y + one[1] / row.length, z + one[2] / row.length], [0, 0, 0]));
    const kept: number[] = middles.flatMap(([, y], i) => (y > low - 40 && y < high + 20 ? [i] : []));
    return { detail, half, rows: kept.map((i) => rows[i]!), start: middles[kept[0]!]!, end: middles[kept.at(-1)!]! };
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
  return { joints, body, trunk, head, notes, skin, cervical: face.landmarks.cervical[1], cut: prepareHumanSkinContours(skin) };
}

/** The join of the product's assembly at which the trunk meets the head. */
function joinOf(node: IHumanSkinNode): IHumanSkinNode.IBlend | null {
  if (typeof node === "string") return null;
  if (node.type === "pair") return joinOf(node.child);
  if (node.children.includes("trunk")) return node;
  return node.children.reduce<IHumanSkinNode.IBlend | null>((found, child) => found ?? joinOf(child), null);
}

/** How far a section of one part lies to the left, and behind and before on the median line. */
function extentOf(cut: readonly (readonly [side: number, forward: number])[]): IExtent | null {
  if (!cut.length) return null;
  // Each part has a row of points on the median line.
  const depths: number[] = cut.filter(([x]) => Math.abs(x) < 1e-6).map(([, z]) => z);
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

describe.each(PEOPLE)("the neck of %s", (_, params): void => {
  // All cases read the same drawing.
  let drawn: INeck | undefined;
  const drawOnce = (): INeck => (drawn ??= draw(params));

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
    const sweep = (from: number, read: (one: IExtent) => number): string[] => {
      const levels: number[] = levelsOf(from, atlas![1], 32);
      const course: number[] = levels.map((level) => read(around(neck, level)));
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
    };
    const sides: string[] = sweep(body.sideNeckPointHeight, ({ side }) => side);
    const nape: string[] = sweep(body.cervicaleHeight, ({ back }) => -back);
    assert.ok(sides.length <= 1 && nape.length <= 1, `sides turn at ${sides.join(", ")}; nape turns at ${nape.join(", ")}\n${tell(neck)}`);
  });

  test("runs the throat straight up from the notch", (): void => {
    const neck: INeck = drawOnce();
    const { joints: { neck: root, atlas }, body: { suprasternaleHeight: low }, cervical } = neck;
    // The throat ends at the middle of the neck, or below it where the floor under the chin begins.
    const high: number = Math.min(placeHumanNeckMiddle(root!, atlas!)[1], cervical);
    const [from, to]: [number, number] = [around(neck, low).front, around(neck, high).front];
    const off: string[] = levelsOf(low, high, 24).flatMap((level) => {
      const { front } = around(neck, level);
      const straight: number = from + (to - from) * (level - low) / (high - low);
      return Math.abs(front - straight) > BUDGET || front < Math.min(from, to) - HIDDEN
        ? [`${(front - straight).toFixed(1)} at ${level.toFixed(1)}`] : [];
    });
    assert.deepEqual(off, [], tell(neck));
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
    const { cut, body } = neck;
    const { cervicaleHeight, sideNeckPointHeight, neckBaseCircumference } = body;
    const girth: number = readHumanNeckBaseGirth({
      cut,
      neckBack: { x: 0, y: cervicaleHeight, z: around(neck, cervicaleHeight).back },
      sideNeckCenter: { x: 0, y: sideNeckPointHeight, z: (around(neck, sideNeckPointHeight).back + around(neck, sideNeckPointHeight).front) / 2 },
    });
    assert.ok(Math.abs(girth - neckBaseCircumference) <= Math.max(BUDGET, 0.005 * neckBaseCircumference),
      `${girth.toFixed(1)} mm for ${neckBaseCircumference.toFixed(1)}\n${tell(neck)}`);
  });

  test("passes through the back and the front neck point", (): void => {
    const neck: INeck = drawOnce();
    const { body } = neck;
    // Robbins 1983 (UMTRI-83-53-2) has 138 mm between cervicale and suprasternale on the
    // midsize man, who has 81 mm between their heights and 408.4 mm round the neck base in ANSUR 1988.
    const ahead: number = body.cervicaleForward + Math.sqrt(138 * 138 - 81 * 81) * body.neckBaseCircumference / 408.4;
    const errors: [string, number][] = [
      ["cervicale", around(neck, body.cervicaleHeight).back - body.cervicaleForward],
      ["suprasternale", around(neck, body.suprasternaleHeight).front - ahead],
    ];
    assert.deepEqual(errors.filter(([, error]) => Math.abs(error) > BUDGET)
      .map(([point, error]) => `${point} ${error.toFixed(1)} mm`), [], tell(neck));
  });
});
