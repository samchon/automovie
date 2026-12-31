/**
 * Print what the trunk and the armpit of a stored skin keep of their tapes in several stances, by its own weights and by
 * weights whose rings are held (`humanSkinHolds`). No strain and no contact is drawn, so what is told comes from the weights alone.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanHold.ts <digest> [person] [rings] [chest]`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`. `rings` are the numbers of
 * the rings that are held, such as `0123`, which tells the standing person alone, and `all` holds all in three stances. With `bare` behind them the ribs carry no pieces of bone
 * (`prepareHumanSkin`). `chest` puts the ring of the chest at that share of the stature instead. No picture is drawn.
 */
import { AutoMovieGeometryMath, AutoMovieGeometryMeshRayQueryOperations, AutoMovieGeometrySkinning, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures, IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieMesh, IAutoMovieResolvedBone, IAutoMovieVector3,
} from "@automovie/interface";
import { readFileSync } from "node:fs";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";
import type { IHumanSkinHold } from "../../skin-weights/IHumanSkinHold";
import { holdHumanSkinRings } from "../../skin-weights/holdHumanSkinRings";
import { humanSkinHolds } from "../../skin-weights/humanSkinHolds";
import { shareHumanRings } from "../../skin-weights/shareHumanRings";
import { skinBoneBars } from "../../skin-weights/skinBoneBars";
import { skinJointThickness } from "../../skin-weights/skinJointThickness";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { prepareHumanBandAudit } from "./prepareHumanBandAudit";

const LIMBS: readonly string[] = ["leftUpperArm", "rightUpperArm", "leftUpperLeg", "rightUpperLeg"];
const BONES: ReadonlySet<string> = new Set([
  "hips", "spine", "chest", "upperChest", "neck", "head",
  ...["Shoulder", "UpperArm", "LowerArm", "Hand", "UpperLeg", "LowerLeg", "Foot"].flatMap((name) => [`left${name}`, `right${name}`]),
]);
const LEVEL = { left: { x: 0, y: 0, z: -1 }, front: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } } as const;
/** Cosine of the 25 degrees from which an edge between two faces shows in a picture. */
const BENT: number = 0.9063;
const STANCES: readonly ("standing" | "arms-overhead" | "seated")[] = ["standing", "arms-overhead", "seated"];

function main([digest, person = "averageWoman", only = "all", chest]: readonly string[]): void {
  const bytes: Buffer = readFileSync(`node_modules/.cache/automovie/archive/skin/${digest}`);
  const { __metadata__: { identity } } = JSON.parse(bytes.toString("utf8", 8, 8 + Number(bytes.readBigUInt64LE(0)))) as { __metadata__: { identity: string } };
  const skin: IAutoMovieHumanPreparedSkin = decodeHumanSkin(bytes, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params);
  const { positions, indices, skin: own } = skin.bodyMesh as Required<IAutoMovieMesh> & { skin: NonNullable<IAutoMovieMesh["skin"]> };
  const count: number = positions.length / 3;
  const influences: number = own.influences ?? 4;
  const rest: readonly IAutoMovieResolvedBone[] = skin.restBones.filter(({ bone }) => BONES.has(bone));
  const parentOf: ReadonlyMap<string, string | null> = new Map(skin.restBones.map(({ bone, parent }) => [bone, parent ?? null]));
  const at = (name: string, bones: readonly IAutoMovieResolvedBone[] = skin.restBones): IAutoMovieVector3 =>
    bones.find(({ bone }) => bone === name)!.worldPosition;
  /** The limb that a joint belongs to, or -1 for the trunk. */
  const limbOf = (joint: string): number => {
    for (let name: string | null | undefined = joint; name; name = parentOf.get(name)) if (LIMBS.includes(name)) return LIMBS.indexOf(name);
    return -1;
  };
  let low: number = Infinity;
  for (let i: number = 1; i < positions.length; i += 3) low = Math.min(low, positions[i]!);
  console.log([...BONES].filter((name) => parentOf.has(name) && !name.startsWith("right")).map((name) =>
    `${name} ${(at(name).x * 1000).toFixed(0)} ${((at(name).y - low) * 1000 / body.stature).toFixed(3)} ${(-at(name).z * 1000).toFixed(0)}`).join(", "));

  const names: readonly string[] = rest.map(({ bone }) => bone);
  const holds: readonly IHumanSkinHold[] = humanSkinHolds(body).filter((_, i) => only.startsWith("all") || only.includes(String(i)))
    .map((hold) => (chest && hold.bone === "chest" ? { ...hold, height: Number(chest) * body.stature / 1000 } : hold));
  const bands: { bone: string; read: NonNullable<ReturnType<typeof prepareHumanBandAudit>> }[] = [];
  const { held: rings, missing }: ReturnType<typeof holdHumanSkinRings> = holdHumanSkinRings({
    positions, indices: indices!, rest, holds,
    onBand: (bone, band) => {
      const read = typeof band === "string" ? undefined : prepareHumanBandAudit(positions, indices!, band, skin.bodyMesh.physicalVertices);
      if (read) bands.push({ bone, read });
      else console.log(`${bone} band: ${typeof band === "string" ? band : "invalid rims"}`);
    },
  });
  console.log(holds.map(({ bone, height }) => {
    const heights: number[] = [...rings].filter(([, one]) => one === bone).map(([v]) => 1000 * (positions[3 * v + 1]! - low));
    return `${bone} asked at ${(1000 * height).toFixed(0)}, ${missing.includes(bone) ? "no ring" : `${heights.length} held from ${Math.min(...heights).toFixed(0)} to ${Math.max(...heights).toFixed(0)}`}`;
  }).join(", "));
  const squareTo = (from: IAutoMovieVector3, to: IAutoMovieVector3): Parameters<typeof findHumanSkinTape>[2] => {
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(to, from));
    const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.cross(up, LEVEL.front), up));
    return { left: AutoMovieGeometryVector3.cross(up, front), front, up };
  };
  const middle = (name: string): IAutoMovieVector3 => at(name);
  const top: number = low + body.stature / 1000;
  const ends: Map<string, readonly IAutoMovieVector3[]> = new Map([["head", [{ ...at("head"), y: top - 0.02 }]]]);
  for (const side of ["left", "right"]) {
    ends.set(`${side}Hand`, [middle(`${side}MiddleDistal`)]);
    ends.set(`${side}Foot`, [middle(`${side}Toes`)]);
  }
  const arms: readonly IAutoMovieVector3[] = [at("leftUpperArm"), at("rightUpperArm")];
  const branches = new Map([["chest", only.endsWith("bare") ? [] : arms.map((to) => {
    const from: IAutoMovieVector3 = at("chest");
    return [from, { x: from.x + 0.5 * (to.x - from.x), y: from.y + 0.65 * (to.y - from.y), z: from.z + 0.58 * (to.z - from.z) }] as const;
  })]]);
  const mesh = { positions: Array.from(positions), indices: Array.from(indices!) };
  const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({ ...mesh, normals: null, uvs: null, skin: null });
  const tree = {
    rest, parents: new Map(rest.map(({ bone, parent }) => [bone, parent ?? null])), given: new Map<string, string>(), ends, branches,
    depth: (from: IAutoMovieVector3, way: IAutoMovieVector3): number | null => caster.nearest([from.x, from.y, from.z], [way.x, way.y, way.z], Infinity),
  };
  const bars: ReturnType<typeof skinBoneBars> = skinBoneBars(tree);
  const start: number = performance.now();
  const [pieces, thickness] = [names.map((name) => bars.get(name) ?? []), skinJointThickness(tree)];
  let looked: number = 0;
  const timed: typeof caster = {
    ...caster,
    blocked: (...ray): boolean => {
      const from: number = performance.now();
      const hidden: boolean = caster.blocked(...ray);
      looked += performance.now() - from;
      return hidden;
    },
  };
  const { weights: open } = AutoMovieGeometrySkinning.weighBones(mesh, pieces, undefined, thickness, timed);
  const middleTime: number = performance.now();
  const { weights } = AutoMovieGeometrySkinning.weighBones(mesh, pieces, shareHumanRings({ limbs: LIMBS, bones: rings }, names, tree.parents, open, 1 / 65535), thickness, caster);
  console.log(`${rings.size} of ${count} held, weighed in ${((middleTime - start) / 1000).toFixed(1)} s, ${(looked / 1000).toFixed(1)} of them looking for the bones, and again in ${((performance.now() - middleTime) / 1000).toFixed(1)} s`);
  /** How many vertices follow one part of the body alone, by the greatest share of the others. */
  const partsOf: readonly number[] = names.map(limbOf);
  const mixed: number[] = [1 / 65535, 1e-4, 1e-3, 1e-2].map((least) => {
    let times: number = 0;
    for (let v: number = 0; v < count; ++v) {
      const sums: Map<number, number> = new Map();
      partsOf.forEach((part, bone) => sums.set(part, (sums.get(part) ?? 0) + open[bone]![v]!));
      if (1 - Math.max(...sums.values()) > least) ++times;
    }
    return times;
  });
  console.log(`vertices that two parts of the body share by more than 1/65535, 1e-4, 1e-3 and 1e-2: ${mixed.join(", ")}`);
  // Shares on the midline behind and in front, and by how much they bend there, 60 under to 60 over the rings of the trunk.
  const nearest = (y: number, sign: 1 | -1, side: boolean): number => {
    let [best, least]: [number, number] = [0, Infinity];
    for (let v: number = 0; v < count; ++v) {
      const [x, up, z]: number[] = [positions[3 * v]!, positions[3 * v + 1]! - low, positions[3 * v + 2]!];
      if (Math.abs(up! - y) > 0.008 || (side ? Math.abs(x! - at("chest").x) > 0.03 || z! < -0.2 : Math.abs(z!) > 0.01)) continue;
      const way: number = side ? z! + Math.abs(up! - y) : -sign * x! + (Math.abs(z!) + Math.abs(up! - y)) / 10;
      if (way < least) [best, least] = [v, way];
    }
    return best;
  };
  for (const hold of holds.filter(({ toward }) => toward === null)) for (const [title, sign, side] of [["behind", -1, false], ["in front", 1, false], ["at the left side", 1, true]] as const) {
    const steps: readonly number[] = Array.from({ length: 13 }, (_, i) => hold.height + (i - 6) / 100);
    const rows: readonly number[] = steps.map((y) => nearest(y, sign, side));
    const parts: readonly (readonly [string, readonly string[]])[] = [
      ["hips", ["hips"]], ["spine", ["spine"]], ["chest", ["chest"]], ["upperChest", ["upperChest"]],
      ["shoulders", ["leftShoulder", "rightShoulder"]], ["arms", names.filter((name) => limbOf(name) === 0 || limbOf(name) === 1)],
    ];
    for (const [when, all] of [["without", open], ["with", weights]] as const)
      console.log(`${hold.bone} ring at ${(1000 * hold.height).toFixed(0)} ${title} ${when}: ${parts.map(([name, own]) =>
        `${name} ${rows.map((v) => own.reduce((sum, one) => sum + (names.includes(one) ? all[names.indexOf(one)]![v]! : 0), 0).toFixed(3)).join(" ")}`).filter((line) => /0\.\d*[1-9]|1\./.test(line)).join(" | ")}`);
  }

  // The share of the arm at the side of the trunk, and by how much it moves that side in when the arm comes down from 45 degrees.
  const cutBound: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours({ positions: Float64Array.from(positions), indices: indices! });
  const armBones: readonly number[] = names.flatMap((name, bone) => (limbOf(name) === 0 || name === "leftShoulder" ? [bone] : []));
  console.log(`share of the left arm and collar bone at the side of the trunk: ${[0.6, 0.64, 0.68, 0.7, 0.71, 0.72, 0.73, 0.74, 0.75].map((level) => {
    const point: IAutoMovieVector3 = { x: at("chest").x, y: low + level * body.stature / 1000, z: 0 };
    const contour = findHumanSkinTape(cutBound(point, LEVEL.up), point, LEVEL)?.contour;
    if (!contour) return `${level} none`;
    const corners: readonly number[] = contour.faces.flatMap((face) => [0, 1, 2].map((k) => indices![3 * face + k]!));
    const side: number = corners.reduce((best, v) => (positions[3 * v + 2]! < positions[3 * best + 2]! ? v : best));
    const share = (bones: readonly number[]): string => bones.reduce((sum, bone) => sum + weights[bone]![side]!, 0).toFixed(3);
    return `${level} (${(1000 * (positions[3 * side + 1]! - low)).toFixed(0)} up, ${(1000 * (at("leftUpperArm").y - positions[3 * side + 1]!)).toFixed(0)} below the joint) ${share(armBones)} of it shoulder ${share([names.indexOf("leftShoulder")])}`;
  }).join(", ")}`);

  // The joints inside a limb, such as its twists and fingers, share as they do in the stored skin. How the limbs and the bones
  // of the trunk divide a place is new.
  const next: number[] = Array.from(own.weights);
  const slots: number[] = Array.from(own.boneIndices);
  const groups: readonly string[] = [...LIMBS, ...names.filter((name) => limbOf(name) < 0)];
  const groupOf = (joint: string): number => {
    for (let name: string | null | undefined = joint; name; name = parentOf.get(name)) if (groups.includes(name)) return groups.indexOf(name);
    return -1;
  };
  const partOf: readonly number[] = own.joints.map(groupOf);
  console.log(`joints of no group: ${own.joints.filter((_, i) => partOf[i]! < 0).join(" ") || "none"}`);
  const family: readonly number[] = names.map(groupOf);
  for (let v: number = 0; v < count; ++v) {
    const [was, now]: [number[], number[]] = [groups.map(() => 0), groups.map(() => 0)];
    const row: (readonly [slot: number, weight: number])[] = [];
    for (let k: number = influences * v; k < influences * (v + 1); ++k) if (next[k]! > 0 && partOf[slots[k]!]! >= 0) was[partOf[slots[k]!]!]! += next[k]!;
    family.forEach((group, bone) => { now[group]! += weights[bone]![v]!; });
    for (let k: number = influences * v; k < influences * (v + 1); ++k) {
      const part: number = partOf[slots[k]!]!;
      if (next[k]! > 0 && part >= 0) row.push([slots[k]!, next[k]! * now[part]! / was[part]!]);
    }
    now.forEach((weight, group) => { if (weight > 0 && was[group] === 0) row.push([own.joints.indexOf(groups[group]!), weight]); });
    row.sort((a, b) => b[1] - a[1]);
    const sum: number = row.slice(0, influences).reduce((total, [, weight]) => total + weight, 0);
    for (let k: number = 0; k < influences; ++k) [slots[influences * v + k], next[influences * v + k]] = [row[k]?.[0] ?? 0, (row[k]?.[1] ?? 0) / sum];
  }

  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const drawn = [["own", skin.bodyMesh], ["held", { ...skin.bodyMesh, skin: { ...own, weights: next, boneIndices: slots } }]] as const;
  const stand = prepareHumanCaptureStance(skin.model.rig!, prepareHumanCaptureStand(body, skin.restBones));
  const tell = (
    title: string, metres: ArrayLike<number>, bones: readonly IAutoMovieResolvedBone[],
    binding = own,
  ): void => {
    for (const { bone, read } of bands) {
      const { seamGap, volume, widths, stretches, worstFace } = read(metres);
      const shares = new Map<number, number>();
      for (let k = 0; k < 3; ++k) {
        const v = indices![3 * worstFace + k]!;
        for (let j = v * influences; j < (v + 1) * influences; ++j) {
          const joint = binding.boneIndices[j]!;
          shares.set(joint, (shares.get(joint) ?? 0) + binding.weights[j]!);
        }
      }
      const [joint] = [...shares].reduce((a, b) => a[1] >= b[1] ? a : b);
      console.log(`${title} ${bone} band: seam gap ${1000 * seamGap} mm, volume ${volume}, widths ${widths.join(", ")}, principal stretches p05/p95 ${stretches.join(", ")}, worst face ${worstFace} led by ${binding.joints[joint]}`);
    }
    const places: Float64Array = Float64Array.from(metres);
    let ground: number = Infinity;
    for (let i: number = 1; i < places.length; i += 3) ground = Math.min(ground, places[i]!);
    const contours: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours({ positions: places, indices: indices! });
    const trunk: string[] = [0.58, 0.6, 0.64, 0.7, 0.73, 0.75].map((level) => {
      const point: IAutoMovieVector3 = { x: at("chest", bones).x, y: title.startsWith("seated") ? at("hips", bones).y + (level - (at("hips").y - low) * 1000 / body.stature) * body.stature / 1000 : ground + level * body.stature / 1000, z: 0 };
      const tape: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(contours(point, LEVEL.up), point, LEVEL);
      if (!tape) return `${level} none`;
      const span: number = Math.max(...tape.contour.points.map(({ z }) => z)) - Math.min(...tape.contour.points.map(({ z }) => z));
      return `${level} ${(1000 * span).toFixed(1)} ${(1000 * tape.girth).toFixed(1)}`;
    });
    const limb = (from: string, to: string, ways: readonly number[]): string => ways.map((way) => {
      const plane = squareTo(at(from, bones), at(to, bones));
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(at(from, bones), plane.up, way / 1000);
      const tape: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(contours(point, plane.up), point, plane);
      return !tape || tape.contour.points.some(({ z }) => z * at(from, bones).z < 0) ? `${way} -` : `${way} ${(1000 * tape.girth).toFixed(1)}`;
    }).join(", ");
    /** Way from the middle to the skin of the left thigh, from 40 over the crotch to 200 under it. */
    const crotch: number = at("leftFoot").y + body.inseam / 1000 - low;
    const gaps: string = Array.from({ length: 13 }, (_, i) => 40 - 20 * i).map((way) => {
      const height: number = ground + crotch + way / 1000;
      const [hip, knee]: IAutoMovieVector3[] = [at("leftUpperLeg", bones), at("leftLowerLeg", bones)];
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(hip!, AutoMovieGeometryVector3.subtract(knee!, hip!), (hip!.y - height) / (hip!.y - knee!.y));
      const left: readonly IAutoMovieVector3[] | undefined = findHumanSkinTape(contours(point, LEVEL.up), point, LEVEL)?.contour.points;
      return left ? `${way} ${(1000 * Math.min(...left.map(({ z }) => -z))).toFixed(1)}` : `${way} -`;
    }).join(", ");
    /** Lean of the skin of the back in degrees from one height to the next, 5 apart from 1230 to 1340, at ways out from the middle. */
    const leans: string[] = [0, 60, 120].map((out) => {
      const { points, chords } = contours({ x: 0, y: 0, z: -out / 1000 }, LEVEL.left).reduce((all, one) => ({
        points: [...all.points, ...one.points], chords: [...all.chords, ...one.chords.map(([a, b]) => [a + all.points.length, b + all.points.length] as const)],
      }), { points: [] as IAutoMovieVector3[], chords: [] as (readonly [number, number])[] });
      const rear: number[] = Array.from({ length: 23 }, (_, i) => {
        const height: number = ground + (1230 + 5 * i) / 1000;
        return 1000 * Math.min(...chords.map(([a, b]) => [points[a]!, points[b]!] as const).filter(([a, b]) => (a.y < height) !== (b.y < height))
          .map(([a, b]) => a.x + (b.x - a.x) * (height - a.y) / (b.y - a.y)));
      });
      return `${out} out ${rear.slice(1).map((x, i) => (AutoMovieGeometryMath.atan2(rear[i]! - x, 5) * 180 / Math.PI).toFixed(0)).join(" ")}`;
    });
    /** How deep the skin lies behind a straight edge laid over chest and arm, before and behind the left shoulder, and how far out. */
    const pits: string[] = [20, 40, 60, 80, 100].map((below) => {
      const joint: IAutoMovieVector3 = at("leftUpperArm", bones);
      const point: IAutoMovieVector3 = { x: at("chest", bones).x, y: joint.y - below / 1000, z: 0 };
      const { points, chords } = findHumanSkinTape(contours(point, LEVEL.up), point, LEVEL)?.contour ?? { points: [], chords: [] };
      const deepest = (sign: 1 | -1): string => {
        const line: Map<number, number> = new Map();
        chords.forEach(([a, b]) => {
          const [{ x, z }, next]: [IAutoMovieVector3, IAutoMovieVector3] = [points[a]!, points[b]!];
          const [from, to]: [number, number] = [-200 * z, -200 * next.z];
          for (let out: number = Math.max(1, Math.ceil(Math.min(from, to))); out <= Math.max(from, to); ++out) {
            if (from === to) continue;
            line.set(out, Math.max(line.get(out) ?? -Infinity, 1000 * sign * (x + (next.x - x) * (out - from) / (to - from))));
          }
        });
        const all: (readonly [number, number])[] = [...line].sort((a, b) => a[0] - b[0]);
        let [depth, where]: [number, number] = [0, 0];
        for (const [out, high] of all) for (const [a, left] of all) if (a < out) for (const [b, right] of all) if (b > out) {
          const way: number = left + (right - left) * (out - a) / (b - a) - high;
          if (way > depth) [depth, where] = [way, 5 * out];
        }
        return `${depth.toFixed(1)}@${where}`;
      };
      return `${below} ${deepest(1)} ${deepest(-1)}`;
    });
    console.log(`${title}: lean of the back outwards from 1230 to 1340, ${leans.join(", ")} | left thigh from the middle by the way over the crotch ${gaps} | pits before and behind the shoulder ${pits.join(", ")} | trunk ${trunk.join(", ")} | arm ${limb("leftUpperArm", "leftLowerArm", [55, 70, 100])} | thigh ${limb("leftUpperLeg", "leftLowerLeg", [120, 160])} | ${folds(places, at("leftUpperArm", bones))}`);
  };
  /** Faces beside which the skin turns by more than a right angle that it did not turn by at rest, and those pressed under a fifth of their area. */
  const folds = (places: ArrayLike<number>, joint: IAutoMovieVector3): string => {
    const bent: Map<string, number> = new Map();
    /** Edges that fold over, by where they lie at rest: forward, over the ground and to the left. */
    const sharpAt: Map<string, number> = new Map();
    const facing = (from: ArrayLike<number>): Float64Array => {
      const out: Float64Array = new Float64Array(indices!.length);
      for (let t: number = 0; t < out.length; t += 3) {
        const [a, b, c]: IAutoMovieVector3[] = [0, 1, 2].map((k) => {
          const p: number = 3 * indices![t + k]!;
          return { x: from[p]!, y: from[p + 1]!, z: from[p + 2]! };
        });
        const n: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b!, a!), AutoMovieGeometryVector3.subtract(c!, a!));
        out[t] = n.x; out[t + 1] = n.y; out[t + 2] = n.z;
      }
      return out;
    };
    const [before, after]: [Float64Array, Float64Array] = [facing(positions), facing(places)];
    /** Degrees by which the skin turns at the ring of the chest over what it turned at rest, by how far out: how many edges, their mean and their most. */
    const corner: Map<string, [times: number, sum: number, most: number]> = new Map();
    const beside: Map<number, number> = new Map();
    let sharp: number = 0;
    let pressed: number = 0;
    const cosine = (n: Float64Array, s: number, t: number): number => {
      const [p, q]: IAutoMovieVector3[] = [s, t].map((k) => ({ x: n[k]!, y: n[k + 1]!, z: n[k + 2]! }));
      return AutoMovieGeometryVector3.dot(p!, q!) / ((AutoMovieGeometryVector3.length(p!) * AutoMovieGeometryVector3.length(q!)) || 1);
    };
    for (let t: number = 0; t < after.length; t += 3) {
      const sizes: number[] = [before, after].map((n) => AutoMovieGeometryVector3.length({ x: n[t]!, y: n[t + 1]!, z: n[t + 2]! }));
      if (sizes[1]! < sizes[0]! / 5) ++pressed;
      for (const k of [0, 1, 2]) {
        const [i, j]: [number, number] = [indices![t + k]!, indices![t + (k + 1) % 3]!];
        const key: number = Math.min(i, j) * count + Math.max(i, j);
        const other: number | undefined = beside.get(key);
        if (other === undefined) beside.set(key, t);
        else {
          const bend: number = cosine(after, t, other);
          if (rings.get(i) === "chest" && rings.get(j) === "chest") {
            const [was, now]: number[] = [cosine(before, t, other), bend].map((one) => AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, one))) * 180 / Math.PI);
            const place: string = `${positions[3 * i]! > at("chest").x ? "in front" : "behind"} ${50 * Math.round(Math.abs(20 * positions[3 * i + 2]!))}`;
            const [times, sum, most] = corner.get(place) ?? [0, 0, 0];
            corner.set(place, [times + 1, sum + now! - was!, Math.max(most, now! - was!)]);
          }
          if (bend < 0 && cosine(before, t, other) > 0) {
            ++sharp;
            const cube: string = [positions[3 * i]!, positions[3 * i + 1]! - low, -positions[3 * i + 2]!].map((one) => 50 * Math.round(20 * one)).join(" ");
            sharpAt.set(cube, (sharpAt.get(cube) ?? 0) + 1);
          }
          // The left shoulder in cubes of 20 mm, by what lies forward, up and outwards of its joint in the pose.
          if (bend > BENT) continue;
          const way: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract({ x: places[3 * i]!, y: places[3 * i + 1]!, z: places[3 * i + 2]! }, joint), 1000);
          if (AutoMovieGeometryVector3.length(way) > 130) continue;
          const cube: string = [way.x, way.y, -way.z].map((one) => 20 * Math.round(one / 20)).join(" ");
          bent.set(cube, (bent.get(cube) ?? 0) + 1);
        }
      }
    }
    const [most, where]: string[][] = [bent, sharpAt].map((all) => [...all].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([cube, times]) => `${times} at ${cube}`)) as [string[], string[]];
    const turned: string = [...corner].sort(([a], [b]) => (a < b ? -1 : 1)).map(([place, [times, sum, most]]) => `${place} out ${(sum / times).toFixed(1)} ${most.toFixed(1)}`).join(", ");
    return `ring of the chest turns, mean and most: ${turned} | ${sharp} sharp edges (at rest ${where!.join(", ") || "none"}), ${pressed} faces under a fifth; bent by over 25 degrees at the left shoulder: ${most!.join(", ") || "none"}`;
  };
  tell("bound", positions, skin.restBones);
  for (const stance of STANCES.slice(0, only.startsWith("all") ? 3 : 1)) {
    const answer = instance.applyPose({ root: null, values: stand(HUMAN_CAPTURE_STANCES[stance]) });
    if (!answer.success) throw new Error(JSON.stringify(answer.errors));
    // The shapes of the swings were made for the stored weights, so the others are told without them.
    const swings: readonly boolean[] = (skin.bodyMesh.targets ?? []).map(({ name }) => name.includes("_swing_"));
    for (const [title, one] of drawn)
      tell(`${stance} ${title}`, AutoMovieGeometrySkinning.prepareSkinMesh(one, skin.restBones)(
        instance.resolvedBones(), instance.morphWeights().map((weight, i) => (title === "held" && swings[i] ? 0 : weight))), instance.resolvedBones(), one.skin!);
  }
  instance.dispose();
}

main(process.argv.slice(2));
