import { AutoMovieGeometrySkinning, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin, IAutoMovieMesh, IAutoMovieResolvedBone,
  IAutoMovieRigPose, IAutoMovieVector3,
} from "@automovie/interface";

import { identifyHumanBodyRows } from "../../internal/skin-rig/identifyHumanBodyRows";
import { holdHumanSkinRings } from "../../internal/skin-weights/holdHumanSkinRings";
import { humanSkinHolds } from "../../internal/skin-weights/humanSkinHolds";
import { readHumanAbdominalSection } from "./readHumanAbdominalSection";

type Section = ReturnType<typeof readHumanAbdominalSection>;

/**
 * Follow the same abdominal vertices through a bend. Replay the ring search on
 * the archive's rounded rest positions and retain the actual stored weights.
 * The replay can differ from the unrounded cut at a vertex on the plane.
 * Each column is forward, up and right in millimetres from the hip centre.
 */
export function prepareHumanAbdominalTrace(
  prepared: IAutoMovieHumanPreparedSkin,
  measures: Parameters<typeof humanSkinHolds>[0],
  report: (line: string) => void,
): (pose: IAutoMovieRigPose) => void {
  const mesh: IAutoMovieMesh = identifyHumanBodyRows(prepared.bodyMesh);
  const { positions, indices, skin } = mesh;
  if (!skin || !indices) throw new Error("Tracing a bend needs an indexed and bound surface.");
  const rest = prepared.restBones;
  const hip = pelvis(rest);
  const holds = humanSkinHolds(measures);
  const planes = new Map<string, number>();
  const { held, missing } = holdHumanSkinRings({
    positions, indices, rest, holds,
    onTrunkPlane: (bone, y) => planes.set(bone, y),
  });
  const plane = planes.get("hips");
  if (plane === undefined) throw new Error(`No pelvic cut in the archived replay. Missing ${missing.join(",")}.`);
  const { ground, low, high, neighbours, heights } = prepareHumanAbdominalTrace.rows(positions, indices, hip, held, plane);
  const target = ground + holds.find(({ bone }) => bone === "hips")!.height;
  const stride = skin.influences ?? 4;
  report(`rest floor ${ground} m, crest requested ${target} m, rounded replay plane ${plane} m, ` +
    `final hips vertices ${low}..${high} m, missing ${missing.join(",") || "none"}`);
  report(`rest hip origin mm ${xyz(hip.worldPosition)} rotation ${JSON.stringify(hip.worldRotation)}`);
  const before = readHumanAbdominalSection(positions, indices, hip, hip, heights);
  const rows = before.rows.map(({ height, front }) => {
    if (!front || front.x <= 0) return null;
    const at = { x: front.x, y: height, z: 0 };
    let row = indices[3 * front.face]!;
    for (const k of [1, 2]) {
      const candidate = indices[3 * front.face + k]!;
      if (AutoMovieGeometryVector3.distance(before.point(candidate), at) < AutoMovieGeometryVector3.distance(before.point(row), at)) row = candidate;
    }
    return row;
  });
  const samples = [...rows, ...neighbours];
  const levels = [...heights.map((h) => `height=${mm(h)}`), "lower free", "lower held", "upper held", "upper free"];
  samples.forEach((v, i) => {
    const slot = `slot=${i} ${levels[i]}`;
    if (v === null) return report(`rest empty ${slot}`);
    const shares: string[] = [];
    for (let k = stride * v; k < stride * (v + 1); ++k)
      if (skin.weights[k]) shares.push(`${skin.joints[skin.boneIndices[k]!]}=${skin.weights[k]}`);
    const first = samples.indexOf(v);
    const owner = prepared.owners[prepared.coordinates[3 * v]!] ?? "unaddressed";
    report(`rest[${v}] ${xyz(before.point(v))} ${slot}${first === i ? "" : ` repeat=${first}`} ` +
      `owner=${owner} replay=${held.get(v) ?? "free"} ${shares.join(",")}`);
  });
  report(envelope("rest", before));

  const { correctives: _folds, ...weights } = skin;
  const blend = AutoMovieGeometrySkinning.prepareSkinMeshInto({ ...mesh, skin: weights }, rest);
  const fold = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest);
  const out = new Float64Array(positions.length);
  return (pose): void => {
    const instance = prepared.instantiate();
    try {
      const result = instance.applyPose(pose);
      if (!result.success) throw new Error(JSON.stringify(result.errors));
      const bones = instance.resolvedBones();
      const moved = pelvis(bones);
      const morphs = instance.morphWeights();
      const details: string[] = [];
      const baseline = rows.map((v) => v === null ? null : before.point(v));
      let previous = baseline;
      function trace(stage: string, places: ArrayLike<number>): void {
        const section = readHumanAbdominalSection(places, indices!, hip, moved, heights);
        const current = rows.map((v) => v === null ? null : section.point(v));
        report(`${stage} ${samples.map((v) => v === null ? "empty" : `[${v}]${xyz(section.point(v))}`).join(" ")}`);
        details.push(envelope(stage, section), `${stage} ${bend(baseline, previous, current)}`);
        previous = current;
      }
      trace("weights", blend(bones, out));
      trace("weights+folds", fold(bones, out));
      trace("weights+folds+targets", fold(bones, out, morphs));
      trace("instance", instance.positions());
      report(`posed hip origin mm ${xyz(moved.worldPosition)} rotation ${JSON.stringify(moved.worldRotation)}`);
      for (const line of details) report(line);
      for (const warning of result.warnings ?? []) report(JSON.stringify(warning));
      for (const error of instance.missed()) report(JSON.stringify(error));
    } finally {
      instance.dispose();
    }
  };
}

function pelvis(bones: readonly IAutoMovieResolvedBone[]): IAutoMovieResolvedBone {
  const hip = bones.find(({ bone }) => bone === "hips");
  if (!hip) throw new Error("The abdominal trace requires a pelvis.");
  return hip;
}

function mm(metres: number): string {
  return (1000 * metres).toFixed(3);
}

function xyz({ x, y, z }: IAutoMovieVector3): string {
  return [x, y, z].map(mm).join(",");
}

function envelope(stage: string, section: Section): string {
  const at = (hit: Section["rows"][number]["front"]) => hit ? `${mm(hit.x)}@${hit.face}` : "empty";
  return `${stage} hip mm height:front@face/back@face ${section.rows.map(({ height, front, back }) =>
    `${mm(height)}:${at(front)}/${at(back)}`).join(" ")}`;
}

type Points = readonly (IAutoMovieVector3 | null)[];

// The two one-sided secants use the same rest lengths at every stage. Report
// changes of their difference, including sideways motion, without dividing by
// posed height, which can turn back on itself. Do not bridge repeated samples.
function bend(rest: Points, previous: Points, current: Points): string {
  const values: string[] = [];
  for (let i = 1; i + 1 < rest.length; ++i) {
    const a = rest[i - 1], b = rest[i], c = rest[i + 1];
    if (!a || !b || !c) continue;
    const lower = AutoMovieGeometryVector3.distance(a, b);
    const upper = AutoMovieGeometryVector3.distance(b, c);
    if (!lower || !upper) continue;
    const jump = (p: Points) => AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(p[i + 1]!, p[i]!), 1 / upper),
      AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(p[i]!, p[i - 1]!), 1 / lower),
    );
    const left = AutoMovieGeometryVector3.subtract(current[i]!, current[i - 1]!);
    const right = AutoMovieGeometryVector3.subtract(current[i + 1]!, current[i]!);
    const angle = AutoMovieGeometryVector3.length(left) && AutoMovieGeometryVector3.length(right) ? (AutoMovieGeometryVector3.angleBetween(left, right) * 180 / Math.PI).toFixed(2) : "collapsed";
    values.push(`${i}:${AutoMovieGeometryVector3.distance(jump(current), jump(previous)).toFixed(5)}/${angle}`);
  }
  return `slot:change-in-tangent-jump/turn-deg ${values.join(" ") || "unresolved"}`;
}

export namespace prepareHumanAbdominalTrace {
  /** Keep all requested levels, including any which land on one triangle. */
  export function rows(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    hip: Pick<IAutoMovieResolvedBone, "worldPosition">,
    held: ReadonlyMap<number, string>,
    plane: number,
  ) {
    const centre = hip.worldPosition;
    let ground = Infinity;
    let low = Infinity;
    let high = -Infinity;
    for (let v = 0; v < positions.length / 3; ++v) {
      const y = positions[3 * v + 1]!;
      ground = Math.min(ground, y);
      if (held.get(v) !== "hips") continue;
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    if (low > high) throw new Error("No pelvis ring was found on the archived skin.");
    // Find actual edges crossing each margin on the front of the ring.
    // The ring is a band of triangles, not a row at the requested height.
    const neighbours: (number | null)[] = [null, null, null, null];
    const score = [Infinity, Infinity];
    for (let i = 0; i < indices.length; ++i) {
      const a = indices[i]!;
      if (held.get(a) !== "hips" || positions[3 * a]! <= centre.x) continue;
      for (const k of [1, 2]) {
        const b = indices[i - i % 3 + (i + k) % 3]!;
        if (held.has(b) || positions[3 * b]! <= centre.x) continue;
        const dy = positions[3 * b + 1]! - positions[3 * a + 1]!;
        if (!dy) continue;
        const side = dy < 0 ? 0 : 1;
        const lateral = Math.abs(positions[3 * a + 2]! - centre.z) + Math.abs(positions[3 * b + 2]! - centre.z);
        if (lateral >= score[side]!) continue;
        score[side] = lateral;
        neighbours[side ? 2 : 1] = a;
        neighbours[side ? 3 : 0] = b;
      }
    }
    const rise = plane - centre.y;
    const heights = Array.from({ length: 17 }, (_, i) => i * rise / 8);
    return { ground, low, high, neighbours, heights };
  }
}
