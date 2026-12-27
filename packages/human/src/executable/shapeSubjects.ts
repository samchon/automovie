import type {
  AutoMovieVector3Tuple, IAutoMovieHumanError, IAutoMovieHumanParameters, IAutoMovieMark, IAutoMovieModel, IAutoMovieModelPart,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene, IAutoMovieRenderDrawSubject } from "@automovie/render";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../internal/canonical-body/canonical-bind/humanCanonicalJointsOf";
import { readHumanFingerGirths } from "../internal/digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../internal/head/head-anatomy/humanHeadAnatomyResolve";
import { resolveHumanDesign } from "../internal/parameter-resolution/resolveHumanDesign";
import { HUMAN_SKIN_ASSEMBLY } from "../internal/profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../internal/profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../internal/profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../internal/profile-loft/IHumanSurface";
import { buildHumanSurface } from "../internal/profile-loft/buildHumanSurface";
import { sketchHumanOralLining } from "../internal/profile-loft/face/sketchHumanOralLining";
import { sketchHumanSkin } from "../internal/profile-loft/sketchHumanSkin";
import { HUMAN_SKIN_ACCURACY } from "../internal/skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../internal/skin-rig/registerHumanSkinFace";
import type { IAutoMovieHumanPartFactories } from "../model";
import { F1_PARAMETERS } from "./F1_PARAMETERS";
import { buildExplicitModelScene } from "./buildExplicitModelScene";

type ISketches = Readonly<Record<string, IHumanSkinSketch>>;

/**
 * The skin of the woman of `F1_PARAMETERS` in clay, on her own joints, for `automovie capture --module src/executable/shapeSubjects.ts`.
 *
 * `shape` meshes every part. The others mesh the named parts alone, which shows
 * a corrected region sooner. Every part of the skin is one drawn object with the
 * part's name. The caption counts vertices, open edges and the Euler number.
 *
 * World axes are left, up and forward in metres, so a sketch coordinate is a
 * camera coordinate. The marks `sketch` draw the left sketches as
 * `<part>/<sketch>` and `sketch/point` their points as
 * `<part>/<sketch>/<point>`.
 */
export function subjects(
  parameters: IAutoMovieHumanParameters = F1_PARAMETERS,
  factories?: IAutoMovieHumanPartFactories,
): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const sketches: ISketches = sketchPerson(parameters, factories);
  return Object.fromEntries(Object.entries(REGIONS).map(([id, parts]) =>
    [id, { create: async (): Promise<IAutoMovieRenderDrawScene> => drawShape(id, parts, sketches) }]));
}

function sketchPerson(source: IAutoMovieHumanParameters, factories?: IAutoMovieHumanPartFactories): ISketches {
  let person: IAutoMovieHumanParameters = source;
  if (source.design) {
    const admission: ReturnType<typeof AutoMovieHumanParameters.admit> = AutoMovieHumanParameters.admit(source, factories);
    const findings: IAutoMovieHumanError[] = admission.success ? [] : [...admission.errors];
    if (!admission.value) throw new RangeError("The subject has no body measurements.");
    person = resolveHumanDesign(admission.value.parameters, findings, false, factories).parameters;
    for (const { path, reason } of findings) console.error(path, reason);
  }
  const body: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(person);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(person);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(person, body);
  const { sketches, face, features, notes } = sketchHumanSkin(
    joints, body, head, readHumanFingerGirths(person.extremities), undefined, person.design?.parts, factories,
  );
  if (!person.design?.parts?.features?.length) return sketches;
  const { mouth } = registerHumanSkinFace(face, joints, body.sex, HUMAN_SKIN_ACCURACY,
    head.face.mouth.dentition, [], features);
  for (const { node, detail } of notes) console.error(node, detail);
  return { ...sketches, "mouth.sac": sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY) };
}

const HEAD: readonly string[] = ["head", "ear", "earHollow", "lids", "globe", "nose", "noseWing", "columella", "nostril", "lips", "lipSlit", "mouth.sac"];
const DIGITS: readonly string[] = ["thumb", "index", "middle", "ring", "pinky"];
const TOES: readonly string[] = ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"];

const REGIONS: Readonly<Record<string, readonly string[]>> = {
  shape: ["trunk", "arm", "leg", "foot", ...HEAD, ...[...DIGITS, ...TOES].flatMap((name) => [name, `${name}Nail`])],
  "shape.head": HEAD,
  "shape.torso": ["trunk", "head", "arm", "leg"],
  "shape.hand": ["arm", ...DIGITS.flatMap((name) => [name, `${name}Nail`])],
  "shape.foot": ["leg", "foot", ...TOES.flatMap((name) => [name, `${name}Nail`])],
};

function drawShape(id: string, names: readonly string[], sketches: ISketches): IAutoMovieRenderDrawScene {
  const kept: ReadonlySet<string> = new Set(names.filter((name) => sketches[name]));
  const surface: IHumanSurface = buildHumanSurface(keep(HUMAN_SKIN_ASSEMBLY, kept)!, sketches);
  const marks: IAutoMovieMark[] = [...kept].flatMap((name) => markSketches(name, sketches[name]!.rows));
  const drawn: number = [...kept].reduce((sum, name) => sum + sketches[name]!.rows.flat().length, 0);
  return {
    ...buildExplicitModelScene(modelOf(id, surface)),
    marks: (): readonly IAutoMovieMark[] => marks,
    instants: [{ seconds: 0, label: `${drawn} sketch points, ${describe(surface)}` }],
  };
}

/** What is left of an assembly with the named parts alone. */
function keep(node: IHumanSkinNode, names: ReadonlySet<string>): IHumanSkinNode | null {
  if (typeof node === "string") return names.has(node) ? node : null;
  if (node.type === "pair") {
    const child: IHumanSkinNode | null = keep(node.child, names);
    return child && { ...node, child };
  }
  const children: (IHumanSkinNode | null)[] = node.children.map((child) => keep(child, names));
  // Nothing is left to cut without the first child.
  if (node.type === "difference" && !children[0]) return null;
  const left: IHumanSkinNode[] = children.filter((child) => child !== null);
  // One part joins nothing, and what its join is measured by may be gone.
  return left.length > 1 ? { ...node, children: left } : left[0] ?? null;
}

/** One object per part, which holds the faces whose first corner the part shapes. */
function modelOf(id: string, { positions, normals, indices, owners, parts }: IHumanSurface): IAutoMovieModel {
  const drawn: IAutoMovieModelPart[] = parts.flatMap((name, owner) => {
    const places: Map<number, number> = new Map();
    const own: number[] = [];
    for (let t = 0; t < indices.length; t += 3)
      if (owners[indices[t]!] === owner)
        for (const v of indices.subarray(t, t + 3)) {
          if (!places.has(v)) places.set(v, places.size);
          own.push(places.get(v)!);
        }
    const pick = (source: Float64Array): number[] => [...places.keys()].flatMap((v) => [...source.subarray(3 * v, 3 * v + 3)]);
    return own.length ? [{
      id: name, name: null, material: "clay", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: { positions: pick(positions), normals: pick(normals), uvs: null, indices: own, skin: null } },
    }] : [];
  });
  return {
    id, name: null, origin: "generated", asset: null, body: null, parts: drawn,
    materials: [{
      id: "clay", name: null, baseColor: { r: 0.62, g: 0.58, b: 0.55, a: 1, hex: null },
      opacity: 1, metallic: 0, roughness: 0.8, emissive: null, baseColorTexture: null,
    }],
  };
}

function describe({ owners, indices }: IHumanSurface): string {
  const edges: Map<number, number> = new Map();
  for (let i = 0; i < indices.length; ++i) {
    const [a, b]: [number, number] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
    const key: number = Math.min(a, b) * owners.length + Math.max(a, b);
    edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
  }
  const open: number = [...edges.values()].filter((balance) => balance).length;
  return `${owners.length} vertices, ${open} open edges, Euler ${owners.length - edges.size + indices.length / 3}`;
}

function markSketches(name: string, rows: readonly (readonly AutoMovieVector3Tuple[])[]): IAutoMovieMark[] {
  return rows.flatMap((row, i) => {
    const points: number[][] = row.map((point) => point.map((v) => v / 1000));
    return [
      {
        path: `${name}/${i}`, kind: "sketch", label: "sketch", color: 0x1f6feb, flagged: false, anchor: null,
        shape: { type: "polyline", points: points.flat(), closed: true },
      },
      ...points.map((point, k): IAutoMovieMark => ({
        path: `${name}/${i}/${k}`, kind: "sketch/point", label: "sketch point", color: 0xd1242f, flagged: false, anchor: null,
        shape: { type: "points", points: point },
      })),
    ];
  });
}
