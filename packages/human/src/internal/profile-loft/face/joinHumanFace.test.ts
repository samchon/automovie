import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_MOUTH_LINING_OWNERS } from "../../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { humanSurfaceOwners } from "../../skin-rig/humanSurfaceOwners";
import { readHumanMouthRimSides } from "../../skin-rig/readHumanMouthRimSides";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { settleHumanOpenings } from "../../skin-rig/settleHumanOpenings";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import { buildHumanSurface } from "../buildHumanSurface";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { keepOuterSkin } from "../keepOuterSkin";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../limb/prepareHumanBodyDrawing";
import { readHumanJoint } from "../readHumanJoint";
import { readHumanNose } from "../../test/skin-rig/readHumanNose";
import { drawHumanFace } from "./drawHumanFace";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { floorHumanChin } from "./floorHumanChin";
import { layHumanFace } from "./layHumanFace";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

type Sketches = ReturnType<typeof drawHumanFace>["sketches"];

function prepare(params: IAutoMovieHumanParameters) {
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const identity: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
  const { tube, neck }: ReturnType<typeof layHumanTrunk> = layHumanTrunk(
    joints, measures, [], undefined, floorHumanChin(readHumanJoint(joints, "leftEye"), measures, identity),
  );
  return { measures, joints, identity, tube, neck };
}

/** Each person supplies read-only inputs. Each assembly still makes its own surface. */
function subject(params: IAutoMovieHumanParameters) {
  let ready: ReturnType<typeof prepare> | undefined;
  let face: ReturnType<typeof layHumanFace> | undefined;
  let drawn: ReturnType<typeof draw> | undefined;
  let mouth: ReturnType<typeof drawMouth> | undefined;
  let openedMouth: { readonly node: IHumanSkinNode; readonly sketches: Sketches; readonly surface: IHumanSurface } | undefined;
  function body() {
    ready ??= prepare(params);
    return ready;
  }
  function layout() {
    const { joints, measures, identity, neck } = body();
    face ??= layHumanFace(joints, measures, identity, neck, []);
    return face;
  }
  return {
    layout,
    whole() {
      drawn ??= draw(body());
      return drawn;
    },
    oral() {
      mouth ??= drawMouth(body(), layout());
      return mouth;
    },
    openedMouthSurface() {
      if (!openedMouth) {
        const { sketches: base, mouth: oral } = this.whole();
        const sketches = { ...base, "mouth.sac": sketchHumanOralLining(oral, HUMAN_SKIN_ACCURACY) };
        const node = joinedParts(["head", "lips", "lipSlit", "mouth.sac"]);
        openedMouth = { node, sketches, surface: buildHumanSurface(node, sketches) };
      }
      return openedMouth;
    },
  };
}

const AVERAGES = {
  averageWoman: subject(HUMAN_TEST_PEOPLE.averageWoman.params),
  averageMan: subject(HUMAN_TEST_PEOPLE.averageMan.params),
};

const PEOPLE: readonly (readonly [name: string, person: ReturnType<typeof subject>])[] = [
  ["averageWoman", AVERAGES.averageWoman],
  ["a woman with a broad head", subject(F1_PARAMETERS)],
];

/** Crop a closed head sketch to a vertical band around the facial features. */
function cropHeadBand(sketch: IHumanSkinSketch, low: number, high: number): IHumanSkinSketch {
  const { rows, places, detail, half } = sketch;
  const middles: AutoMovieVector3Tuple[] = rows.map((row) =>
    row.reduce<AutoMovieVector3Tuple>(
      ([x, y, z], one) => [x + one[0] / row.length, y + one[1] / row.length, z + one[2] / row.length],
      [0, 0, 0],
    ),
  );
  const kept: number[] = middles.flatMap(([, y], i) => (y >= low && y <= high ? [i] : []));
  if (kept.length < 6) return sketch;
  return {
    detail,
    half,
    rows: kept.map((i) => rows[i]!),
    ...(places && { places: kept.map((i) => places[i]!) }),
    start: middles[kept[0]!]!,
    end: middles[kept.at(-1)!]!,
  };
}

/** Draw the face as the product does, whose head sits on the trunk that the neck belongs to. A head that hangs free has a root of its own, with crumbs that no person has. */
function draw({ joints, measures, identity, tube, neck }: ReturnType<typeof prepare>) {
  const { sketches, ...face }: ReturnType<typeof drawHumanFace> = drawHumanFace(joints, measures, identity, neck, []);
  const head = prepareHumanBodyDrawing(measures).head(tube, sketches.head!);
  return {
    face, sketches: { ...sketches, head } satisfies Sketches,
    mouth: registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition).mouth,
  };
}

/** Keep the production order and widths for the parts being inspected. */
function joinedParts(parts: readonly string[]): IHumanSkinNode {
  const node = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(parts));
  assert.ok(node);
  return node;
}

/** Preserve winding and give every cyclic ordering the same first corner. */
function corners(a: number, b: number, c: number): [number, number, number] {
  return a <= b && a <= c ? [a, b, c] : b <= c ? [b, c, a] : [c, a, b];
}

/** Heights in metres, level of the menton in millimetres. */
function region(a: number, b: number, c: number, lowest: number): "below" | "across" | "above" {
  return 1000 * Math.max(a, b, c) < lowest ? "below" : 1000 * Math.min(a, b, c) < lowest ? "across" : "above";
}

test("a face meeting the menton counts whichever corner comes first", (): void => {
  for (const [a, b, c] of [[1, 2, 3], [2, 3, 1], [3, 1, 2]] as const) {
    assert.deepEqual(corners(a, b, c), [1, 2, 3]);
    assert.equal(region(a, b, c, 3000), "across");
    assert.equal(region(a, b, c, 3001), "below");
    assert.equal(region(a, b, c, 1000), "above");
  }
  assert.deepEqual(corners(3, 2, 1), [1, 3, 2]);
});

/**
 * Places at which faces lie turned over: the part and the centimetre forward, up and to the right, those with the most faces first.
 *
 * The normals are those of the surface itself, not of the faces beside a face, which turn over at a sharp edge.
 *
 * @param lowest Height in millimetres under which no face is counted.
 * @returns These places, and the rooms and crumbs that the surface leaves out in `loose`.
 */
function turnedOver(
  node: IHumanSkinNode, sketches: Sketches, lowest: number = 0,
  surface: IHumanSurface = buildHumanSurface(node, sketches),
): { readonly sites: readonly (readonly [site: string, count: number])[]; readonly loose: readonly string[]; readonly first: string | undefined; readonly total: number } {
  let total: number = 0;
  let first: string | undefined;
  const { positions, normals, indices, owners, parts, notes, charts } = surface;
  const before = notes.find(({ contract }) => contract === "every face of the skin looks outwards")?.detail ?? "no turns reported";
  // Independently read the signed field on either side of the first
  // inverted triangle. Increasing distance in the winding direction
  // distinguishes a normal disagreement from an inward facing chord.
  function across(centre: AutoMovieVector3Tuple, area: AutoMovieVector3Tuple): string {
    const normal = AutoMovieGeometrySolidVector.unit(area);
    if (!normal) return "degenerate";
    const { tree, mirror, used } = composeHumanSkin(node, sketches);
    const read = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
    const step = Math.min(...[...used].map((name) => sketches[name]!.detail)) / 4;
    const values = [-step, 0, step].map((offset) => {
      const [forward, up, right] = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(centre, 1000), AutoMovieGeometrySolidVector.scale(normal, offset));
      return read([-right, up, forward]);
    });
    return `signed distances in mm at -${step}, 0, +${step} mm along winding: ${values}`;
  }
  const distances = new Map<string, (point: AutoMovieVector3Tuple) => number>();
  function inSketch(owner: string, point: AutoMovieVector3Tuple): number {
    // The right sketch is stored as a left ear or lid even when authored
    // separately. Undo the surface's axis change and then its reflection.
    const mirrored = owner.endsWith(".right");
    const key = mirrored && !sketches[owner] ? owner.slice(0, -6) : owner;
    let distance = distances.get(key);
    if (!distance) {
      distance = AutoMovieGeometryLoftAssembly.prepareDistance(sketches[key]!);
      distances.set(key, distance);
    }
    return distance(mirrored ? [-point[0], point[1], point[2]] : point);
  }
  function original(owner: string, [forward, up, right]: AutoMovieVector3Tuple): number {
    return inSketch(owner, [-1000 * right, 1000 * up, 1000 * forward]);
  }
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const turned: Map<string, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const ids = corners(indices[i]!, indices[i + 1]!, indices[i + 2]!);
    const points = ids.map((id) => read(positions, id));
    const [a, b, c] = points as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    const area = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b, a), AutoMovieGeometrySolidVector.sub(c, a));
    if (AutoMovieGeometrySolidVector.dot(area, AutoMovieGeometrySolidVector.combine(ids.map((id) => [1, read(normals, id)]))) > 0) continue;
    ++total;
    const band = region(a[1], b[1], c[1], lowest);
    if (band === "below") continue;
    const centre = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.add(b, c)), 1 / 3);
    const names = [...new Set(ids.map((id) => parts[owners[id]!]!))].sort();
    const site: string = `${names.join("+")} ${band} ${centre.map((one) => Math.round(100 * one)).join(",")}`;
    first ??= `before retaining the exterior: ${before}. ${across(centre, area)}. ` +
      `face ${i / 3}, twice area ${AutoMovieGeometrySolidVector.norm(area) * 1e6} mm²: ` + ids.map((id, k) => {
      const normal = read(normals, id);
      const owner = parts[owners[id]!]!;
      return `${id} ${owner} chart(${charts[2 * id]},${charts[2 * id + 1]}) ` +
        `original distances in mm ${names.map((name) => `${name} ${original(name, points[k]!)}`).join(", ")} ` +
        `${points[k]!.map((one) => (1000 * one).toFixed(3)).join()} faces ${normal.map((one) => one.toFixed(3)).join()} dot ${AutoMovieGeometrySolidVector.dot(area, normal) * 1e6}`;
    }).join("; ");
    turned.set(site, (turned.get(site) ?? 0) + 1);
  }
  // Trace the first subcell component back to its cutters. The diagnostic
  // locates a vertex to 0.1 mm, so compare the field on both sides of it.
  function component(detail: string): string {
    const location = componentLocation(detail);
    if (!location) return detail;
    const { point, stage } = location;
    const { tree, mirror, used } = composeHumanSkin(node, sketches);
    const joined = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
    const step = Math.min(...[...used].map((name) => sketches[name]!.detail));
    const axes: AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const trace = (read: typeof joined) => axes.map((axis) =>
      [-1, -0.5, 0, 0.5, 1].map((offset) =>
        read(AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(axis, offset * step))).toFixed(3),
      ).join(" "),
    );
    const samples = [...new Set([...used, ...parts])].flatMap((name) => {
      const read = (p: AutoMovieVector3Tuple) => inSketch(name, p);
      return Math.abs(read(point)) <= 3 * step ? [[name, trace(read)]] : [];
    });
    return `${stage}: ${detail} Signed mm across each axis in half steps of ${step} mm: ` +
      JSON.stringify({ joined: trace(joined), samples });
  }
  return {
    sites: [...turned].sort(([, a], [, b]) => b - a), first: first ?? `none above the cutoff, before retaining the exterior: ${before}`, total,
    loose: notes.filter(({ contract }) => contract === "one piece of skin").map(({ node: part, detail }) => `${part}: ${component(detail)}`),
  };
}

/** The contour reports left/up/forward in mm. Exterior selection has already changed axes and units. */
function componentLocation(detail: string): { stage: string; point: AutoMovieVector3Tuple } | undefined {
  const contour = /one of them ([-.\d]+), ([-.\d]+), ([-.\d]+) mm left/u.exec(detail);
  if (contour) return { stage: "contour", point: [Number(contour[1]), Number(contour[2]), Number(contour[3])] };
  const shell = /left out at ([-.\d]+), ([-.\d]+), ([-.\d]+) metres/u.exec(detail);
  if (shell) return {
    stage: "exterior selection", point: [-1000 * Number(shell[3]), 1000 * Number(shell[2]), 1000 * Number(shell[1])],
  };
  return undefined;
}

test.each([2, 4])("Track disconnected face components independently of triangle orientation for %i pieces", (count) => {
  // A large cheek and separate small outward tetrahedra. No vertex is
  // shared, so the independently known number of components is count + 1.
  const points: number[] = [];
  const faces: number[] = [];
  const owners: number[] = [];
  for (let i = 0; i <= count; ++i) {
    const x = 0.0491 + (i - 1) * 0.003;
    const y = 1.5631;
    const z = -0.0781;
    const side = i ? 0.0005 : 0.002;
    points.push(x, y, z, x + side, y, z, x, y + side, z, x, y, z + side);
    faces.push(...[0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3].map((v) => 4 * i + v));
    owners.push(i, i, i, i);
  }
  const read = (reverse: boolean) => {
    let visits = 0;
    const source = Uint32Array.from(faces);
    if (reverse) source.subarray(12, 24).reverse();
    const indices = new Proxy(source, {
      get(rows, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
        return Reflect.get(rows, key, rows);
      },
    });
    const skin = keepOuterSkin({
      indices, positions: Float64Array.from(points), normals: new Float64Array(points.length),
      charts: new Float64Array(2 * owners.length),
      owners: Int32Array.from(owners), parts: Array.from({ length: count + 1 }, (_, i) => String(i)), notes: [],
    });
    assert.ok(visits >= faces.length && visits <= 6 * faces.length);
    assert.deepEqual(skin.indices, source.slice(0, 12));
    assert.deepEqual(skin.notes.map(({ node, contract }) => [node, contract]),
      Array.from({ length: count }, (_, i) => [String(i + 1), "one piece of skin"]));
    assert.equal(skin.notes.filter(({ detail }) => detail.includes("cavity")).length, Number(reverse));
    return skin.notes;
  };
  const first = read(false);
  const witness = componentLocation(first[0]!.detail)!;
  assert.equal(witness.stage, "exterior selection");
  const previous = componentLocation("2 loose pieces, one of them 78.1, 1563.1, 49.1 mm left")!;
  assert.equal(previous.stage, "contour");
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(witness.point, previous.point)) < 1e-9);
  assert.deepEqual(read(true).slice(1), first.slice(1));
  assert.deepEqual(read(false), first);
});

for (const [lids, lining] of [[false, true], [true, false]] as const) {
  const parts = ["head", "lips", ...(lids ? ["lids"] : []), "lipSlit", ...(lining ? ["mouth.sac"] : [])];
  test(`no face at the corners of the opened mouth of averageWoman lies turned over with ${parts.join(", ")}`, () => {
    const { face, sketches } = AVERAGES.averageWoman.whole();
    const { sites, first, total, loose } = lining
      ? (() => {
          const opened = AVERAGES.averageWoman.openedMouthSurface();
          return turnedOver(opened.node, opened.sketches, face.landmarks.menton[1], opened.surface);
        })()
      : turnedOver(
          joinedParts(parts),
          sketches,
          // The end of the head lies in the trunk, which is not joined here.
          face.landmarks.menton[1],
        );
    assert.ok(!sites.length && !loose.length, JSON.stringify({ sites, first, total, loose }));
  });
}

/**
 * The skins of the lids and the lips lie on that of the head or before it as far as the strip that they share. Where the head,
 * whose sketches lie farther apart, stands before them, the join takes turns between both and the strip shows as a row of teeth.
 */
test.each(["averageWoman", "averageMan"] as const)("the head of %s rises nowhere through its lids and lips", (name) => {
  const { head, lids: [lid, right], mouth } = AVERAGES[name].layout();
  const { menton, glabella } = head.landmarks;
  const read = AutoMovieGeometryLoftAssembly.prepareDistance(cropHeadBand(drawHumanHead(head, [lid, right], mouth), menton[1] - 20, glabella[1] + 25));
  // The points of each sketch that lie on the face, from the margin outwards.
  const skins = {
    lids: { rows: drawHumanLids(head, lid).rows.map((row) => row.slice(3, 14)), lap: lid.lap,
      beside: ([x, y]: AutoMovieVector3Tuple) => lid.beside(x - lid.eye[0], y - lid.eye[1]) },
    lips: { rows: drawHumanLips(head, mouth).rows.map((row) => [...row.slice(0, 5), ...row.slice(20, 25)]), lap: mouth.lap,
      beside: ([x, y]: AutoMovieVector3Tuple) => mouth.beside(Math.abs(x), y) },
  };
  const through = Object.entries(skins).map(([part, { rows, lap, beside }]) => {
    const found = rows.flat().filter((point) => beside(point) <= lap)
      .map((point) => ({ deep: -read(point), way: beside(point) / lap, point: point.map((one) => one.toFixed(1)).join() }))
      .sort((a, b) => b.deep - a.deep);
    assert.ok(found.length > 40, `${part}: ${found.length}`);
    return { part, over: found.filter(({ deep }) => deep > HIDDEN).length, of: found.length, worst: found.slice(0, 6) };
  });
  assert.ok(through.every(({ over }) => over === 0), JSON.stringify(through));
});

/**
 * The points of a sketch lie on the common skin by themselves. What shows between them is the loft, which cuts corners where two sections
 * lie far apart. Read it there as well, on the strip in which the lids and the head are one skin.
 */
test.each(["averageWoman", "averageMan"] as const)("the lids of %s keep the skin of the head between their sections", (name) => {
  const { head, lids: [lid] } = AVERAGES[name].layout();
  const ring = drawHumanLids(head, lid);
  const charts = Array.from({ length: 4 * ring.rows.length }, (_, i) => Array.from({ length: 48 }, (_, j) => [i / 4, (j + 6) / 96])).flat(2);
  const drawn = AutoMovieGeometryLoftAssembly.sample(ring, Float64Array.from(charts));
  const found = Array.from({ length: charts.length / 2 }, (_, i) => {
    const point: AutoMovieVector3Tuple = [drawn[3 * i]!, drawn[3 * i + 1]!, drawn[3 * i + 2]!];
    return { at: charts[2 * i]!, way: lid.beside(point[0] - lid.eye[0], point[1] - lid.eye[1]), off: point[2] - head.front(point[0], point[1]), point };
  }).filter(({ way }) => way >= lid.under && way <= lid.lap);
  assert.ok(found.length > 200, `${found.length}`);
  const over = found.filter(({ off }) => Math.abs(off) > HIDDEN).sort((a, b) => Math.abs(b.off) - Math.abs(a.off));
  // What an eye sees of the upper lid over the pupil: up and ahead from the front edge of the margin, and the head without the lid.
  const edge = lid.margin(-lid.margin(0, "upper")[0] / (lid.margin(1, "upper")[0] - lid.margin(0, "upper")[0]), "upper");
  const section = ring.rows.filter((row) => row[2]![1] > lid.eye[1]).sort((a, b) => Math.abs(a[2]![0] - lid.eye[0]) - Math.abs(b[2]![0] - lid.eye[0]))[0]!;
  assert.ok(over.length === 0, JSON.stringify({ over: over.length, of: found.length, crease: lid.crease,
    worst: over.slice(0, 24).map(({ at, way, off, point }) => `${at} ${way.toFixed(2)} ${off.toFixed(3)} ${point.map((one) => one.toFixed(1)).join()}`),
    lid: section.slice(0, 15).map(([, y, z]) => `${(y - lid.eye[1] - edge[1]).toFixed(2)},${(z - lid.eye[2] - edge[2]).toFixed(2)}`).join(" "),
    head: Array.from({ length: 24 }, (_, i) => (head.front(lid.eye[0], lid.eye[1] + edge[1] + i) - lid.eye[2] - edge[2]).toFixed(2)).join(" ") }));
});

/**
 * Under the inner corner of the eye the wall of the nose, the lids and the cheek join in one wide round. Where one of them lets go of the
 * common skin along a line, the round fills unevenly and the skin shows a comb.
 */
test("the skin of averageWoman beside the nose has no dents under the inner corner of the eye", () => {
  const face = AVERAGES.averageWoman.layout();
  const { head: { front, landmarks: { subnasale, glabella } }, lids: [lid] } = face;
  const { body, cheek, ridge, original, describe, sketches } = readHumanNose(
    face,
    cropHeadBand(drawHumanHead(face.head, face.lids, face.mouth), subnasale[1] - 20, glabella[1] + 20),
  );
  const drawnLid = sketches.lids!;
  const [inner, high] = lid.margin(0, "upper").map((one, axis) => one + lid.eye[axis]!) as AutoMovieVector3Tuple;
  // Each prefix in describe prepares its own joins. Read slopes on the
  // joined field itself at a tenth and half of a lid cell to localize
  // changes that occur within one sample interval.
  function diagnose(point: AutoMovieVector3Tuple): string {
    const axes: AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const slopes = (read: typeof body) => [0.1, 0.5].map((share) => {
      const step = share * drawnLid.detail;
      return axes.map((axis) => {
        const delta = AutoMovieGeometrySolidVector.scale(axis, step);
        return (read(AutoMovieGeometrySolidVector.add(point, delta)) - read(AutoMovieGeometrySolidVector.sub(point, delta))) / (2 * step);
      });
    });
    const gradients = {
      head: slopes(original("head")), lids: slopes(original("lids")),
      cheek: slopes(cheek), nose: slopes(ridge), joined: slopes(body),
    };
    return `${describe(point)}, gradients at 0.1 and 0.5 lid cells ${JSON.stringify(gradients)}`;
  }
  // Lines down the skin by a millimetre, from beside the wall of the nose to under the corner.
  function scan(aside: number, read: typeof body): string[] {
    const line: AutoMovieVector3Tuple[] = [];
    const missing: string[] = [];
    for (let i = 0; i < 16; ++i) {
      const [x, y] = [inner + aside, high - 3 - i];
      const at = (z: number): number => read([x, y, z]);
      const behind = front(x, y) - 3;
      const from = at(behind);
      const to = at(behind + 20);
      if (!(from < 0 && to > 0)) {
        missing.push(`no skin between distances ${from} and ${to} mm, ${describe([x, y, from < 0 ? behind + 20 : behind])}`);
        continue;
      }
      line.push([x, y, AutoMovieGeometryMath.bracketedRoot(at, behind, behind + 20, 0.003)]);
    }
    if (missing.length) return missing;
    // How far a place stands behind the line between its neighbours, against what the places on both of its sides do.
    const sags = line.slice(1, -1).map((point, i) => (line[i]![2] + line[i + 2]![2]) / 2 - point[2]);
    const waves = sags.slice(1, -1).map((sag, i) => sag - (sags[i]! + sags[i + 2]!) / 2);
    const worst = waves.reduce((best, wave, i) => Math.abs(wave) > Math.abs(waves[best]!) ? i : best, 0);
    const trace = `${aside} aside: waves ${waves.map((wave) => wave.toFixed(3)).join(" ")}`;
    if (read === cheek) return [trace];
    return Math.abs(waves[worst]!) < DENT ? [] : [`${trace}; ahead of the corner ${
      line.map(([, , z]) => (z - lid.eye[2]).toFixed(2)).join(" ")}; ${[1, 2, 3].map((step) => diagnose(line[worst + step]!)).join(" | ")}`];
  }
  const offsets = [-4, -2, 0, 2];
  const found = offsets.flatMap((aside) => scan(aside, body));
  // Only a failure pays for a second set of rays. The prefix
  // recomputes its own join weights, so this is an independent
  // control, not a decomposition of the final field.
  if (found.length) found.push(...offsets.flatMap((aside) => scan(aside, cheek))
    .map((line) => "Before adding the nose: " + line));
  assert.deepEqual(found, []);
});

/** Millimetres by which a place of smooth skin may leave the even bend of its neighbours a millimetre away. ESTIMATE: 0.06 turn the light by 7 degrees, which shows as a line. */
const DENT: number = 0.06;

/** Millimetres by which two skins that share a strip may differ. ESTIMATE: a tenth of the finest cell of the lids, 0.28 mm. */
const HIDDEN: number = 0.028;

/**
 * Cells of the head between the lining of the mouth and the skin. Derived: a wall takes a cell on each side, and where it is thinner the
 * mesh joins both sides and the cut of the mouth runs through the skin beside the lips. That is 2.8 mm on an adult. It is no thickness
 * of a lip, which is 9 to 12 mm at the fold over the chin with the gum and the mucosa behind it.
 */
const FLESH: number = 2;

/** The skin round a mouth, and the cuts that open it. */
function drawMouth({ joints, measures, identity }: ReturnType<typeof prepare>, face: ReturnType<typeof layHumanFace>) {
  const { dentition } = identity.face.mouth;
  const { mouth: oral } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, dentition);
  return {
    face, oral, sketches: {
      head: drawHumanHead(face.head, face.lids, face.mouth), lips: drawHumanLips(face.head, face.mouth),
      // The socket join uses the measured lid breadth.
      lids: { ...drawHumanLids(face.head, face.lids[0]), half: face.lids[0].half[0] },
      lipSlit: drawHumanLipSlit(face.mouth, dentition?.upperLipThickness), "mouth.sac": sketchHumanOralLining(oral, HUMAN_SKIN_ACCURACY),
    },
  };
}

/** Below the cheek the lining follows the teeth and the skin the fold over the chin, and neither knows the other. */
test.each(PEOPLE)("the lining of the mouth of %s keeps its flesh before it", (_name: string, person: ReturnType<typeof subject>): void => {
  const { face, oral, sketches: { head, lips, "mouth.sac": sac } } = person.oral();
  const skins = [head, lips].map((sketch) => AutoMovieGeometryLoftAssembly.prepareDistance(sketch));
  const found = [...sac.rows.flat(), sac.end!].map((point) => ({
    flesh: -Math.min(...skins.map((read) => read(point))), point: point.map((one) => one.toFixed(1)).join(),
  })).sort((a, b) => a.flesh - b.flesh);
  // Every place of the chain from the skin to the teeth, forward and up, so that a thin wall names the piece that stands wrong.
  const { subnasale, labraleSuperius, stomion, labraleInferius, sublabiale, pogonion } = face.head.landmarks;
  const profile = Object.entries({ subnasale, labraleSuperius, stomion, labraleInferius, sublabiale, pogonion })
    .map(([site, [, y, z]]) => `${site} ${z.toFixed(1)},${y.toFixed(1)}`);
  const teeth = oral.teeth.filter(({ side, name }) => side === "right" && /incisor|canine/iu.test(name)).map(({ jaw, name, neck, axis, crown }) =>
    `${jaw} ${name} neck ${neck.map((one) => one.toFixed(1)).join()} edge ${neck.map((one, i) => (one + axis[i]! * crown.height).toFixed(1)).join()} deep ${crown.depth}`);
  assert.ok(found[0]!.flesh > FLESH * head.detail,JSON.stringify({ thin: found.slice(0, 16), profile, teeth, front: sac.rows.at(-3)!.map((point) => point.map((one) => one.toFixed(1)).join()) }));
});

test("the skin of averageWoman opens into the mouth by one rim between two lips", (): void => {
  const { face } = AVERAGES.averageWoman.whole();
  const { positions, indices, owners: drawn, charts, parts } = AVERAGES.averageWoman.openedMouthSurface().surface;
  // As the product does, each opening keeps one patch before its rim is read.
  const owners = humanSurfaceOwners(parts);
  const coordinates = settleHumanOpenings({
    positions, indices, owners, coordinates: Float64Array.from({ length: 3 * drawn.length }, (_, i) => i % 3 === 0 ? drawn[i / 3]! : charts[2 * Math.floor(i / 3) + i % 3 - 1]!),
  }, [[...HUMAN_MOUTH_LINING_OWNERS]]);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const sides = readHumanMouthRimSides(indices, coordinates, owners, positions, notes);
  // The rim beside the line between the lips is right. Any other place names where the lining broke through.
  const broken = new Set<string>();
  const [low, high] = [face.landmarks.labraleInferius[1], face.landmarks.labraleSuperius[1]];
  for (let i = 0; i < indices.length; i += 3) {
    const ids = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (new Set(ids.map((id) => HUMAN_MOUTH_LINING_OWNERS.has(owners[coordinates[3 * id]!]!))).size < 2) continue;
    const [forward, up, right] = [0, 1, 2].map((axis) => 1000 * positions[3 * ids[0]! + axis]!) as AutoMovieVector3Tuple;
    if (up < low || up > high) broken.add([-right, up, forward].map((one) => one.toFixed(0)).join());
  }
  assert.deepEqual({ notes, broken: [...broken], upper: sides.includes(1), lower: sides.includes(-1) }, { notes: [], broken: [], upper: true, lower: true });
});

/** First crossing from the gum towards its cheek, on the retained triangles in metres. */
function cheek(
  { positions, indices, parts, owners }: IHumanSurface,
  [x, y, z]: AutoMovieVector3Tuple,
): { lining: boolean; inward: boolean } | undefined {
  const sign = Math.sign(z);
  let nearest = Infinity;
  let hit: { lining: boolean; inward: boolean } | undefined;
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i]!;
    const b = 3 * indices[i + 1]!;
    const c = 3 * indices[i + 2]!;
    const ax = positions[a]! - x;
    const bx = positions[b]! - x;
    const cx = positions[c]! - x;
    if (Math.min(ax, bx, cx) > 0 || Math.max(ax, bx, cx) < 0) continue;
    const ay = positions[a + 1]! - y;
    const by = positions[b + 1]! - y;
    const cy = positions[c + 1]! - y;
    const u = bx * cy - by * cx;
    const v = cx * ay - cy * ax;
    const w = ax * by - ay * bx;
    const area = u + v + w;
    if (!area || (Math.min(u, v, w) < 0 && Math.max(u, v, w) > 0)) continue;
    const side = (u * positions[a + 2]! + v * positions[b + 2]! + w * positions[c + 2]!) / area;
    const distance = sign * (side - z);
    if (distance <= 0 || distance >= nearest) continue;
    nearest = distance;
    hit = {
      lining: [a, b, c].some((at) => parts[owners[at / 3]!] === "mouth.sac"),
      inward: sign * area < 0,
    };
  }
  return hit;
}

test("the cut cheek of averageWoman holds the canine gums in one unturned lining", () => {
  const { face, mouth } = AVERAGES.averageWoman.whole();
  const { node, sketches, surface } = AVERAGES.averageWoman.openedMouthSurface();
  const { sites, loose, first } = turnedOver(node, sketches, face.landmarks.menton[1], surface);
  const canines = mouth.teeth.filter(({ crown }) => crown.kind === "canine");
  assert.equal(canines.length, 4);
  const missed = canines.flatMap(({ neck, out, crown, name }) => {
    // A small sagittal offset keeps the ray off the exact transverse row.
    const gum = AutoMovieGeometrySolidVector.add(neck, AutoMovieGeometrySolidVector.scale(out, crown.depth / 2 + 1));
    const hit = cheek(surface, [(gum[0] + 0.0001234) / 1000, gum[1] / 1000, gum[2] / 1000]);
    return hit?.lining && hit.inward ? [] : [{ name, gum, hit }];
  });
  assert.deepEqual({ sites, loose, missed }, { sites: [], loose: [], missed: [] }, first);
});

// The skin is read before the lips are sealed. A sealed slit has two walls on one line, and no normal of the surface there.
test.each(PEOPLE)("the joined head of %s is one skin, and no face of it lies turned over", (_name: string, person: ReturnType<typeof subject>): void => {
  // The head without the trunk, in which its end lies, and the lining of the mouth.
  const { sketches, face: { landmarks: { menton } } } = person.whole();
  const { sites, loose, first, total } = turnedOver(joinedParts(Object.keys(sketches)), sketches, menton[1]);
  assert.ok(!loose.length && !sites.length, `Loose: ${loose.join("; ")}. Turned: ${total} including neck, ${sites.reduce((sum, [, count]) => sum + count, 0)}: ${sites.slice(0, 30).map(([site, count]) => `${site} x${count}`).join("; ")}\none of them: ${first}`);
});
