import type { IAutoMovieMark, IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene, IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_LOFT_PRESET } from "../internal/profile-loft/HUMAN_LOFT_PRESET";
import type { IHumanLoftPreset } from "../internal/profile-loft/IHumanLoftPreset";
import type { IHumanSurface } from "../internal/profile-loft/IHumanSurface";
import { buildHumanSurface } from "../internal/profile-loft/buildHumanSurface";
import { placeHumanLoftPart } from "../internal/profile-loft/placeHumanLoftPart";
import { simplifyHumanLoftPreset } from "../internal/profile-loft/simplifyHumanLoftPreset";
import { buildExplicitModelScene } from "./buildExplicitModelScene";

/**
 * The drawn body of the loft preset in clay, on its own joints, for
 * `automovie capture --module src/executable/shapeSubjects.ts`.
 *
 * `shape` meshes every part. The others mesh the named parts alone, which shows
 * a corrected region sooner. With `simple.` in front the preset is first redrawn
 * with the fewest points that hold its curves, and with `eighth.`, `quarter.` or
 * `half.` those within that share of a cell. Every part of the skin is one
 * drawn object with the part's name. The caption counts vertices, open edges and
 * the Euler number.
 *
 * World axes are left, up and forward in metres, so a sketch coordinate is a
 * camera coordinate. The marks `sketch` draw the left sketches as
 * `<part>/<sketch>` and `sketch/point` their points as
 * `<part>/<sketch>/<point>`.
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const draw = (
    prefix: string, preset: (parts: readonly string[]) => IHumanLoftPreset,
  ): [string, IAutoMovieRenderDrawSubject][] => Object.entries(REGIONS).map(([name, parts]) => {
    const id: string = `${prefix}${name}`;
    return [id, { create: async (): Promise<IAutoMovieRenderDrawScene> => drawShape(id, parts, preset(parts)) }];
  });
  return Object.fromEntries([
    ...draw("", () => HUMAN_LOFT_PRESET),
    ...SIMPLER.flatMap(([prefix, deviation]) => draw(prefix, (names) => ({
      ...HUMAN_LOFT_PRESET,
      parts: simplifyHumanLoftPreset({
        ...HUMAN_LOFT_PRESET,
        parts: Object.fromEntries(Object.entries(HUMAN_LOFT_PRESET.parts).filter(([name]) => names.includes(name))),
      }, deviation),
    }))),
  ]);
}

/** Prefixes of the simplified subjects and their deviations in cells. */
const SIMPLER: readonly (readonly [string, number | undefined])[] = [
  ["simple.", undefined], ["eighth.", 1 / 8], ["quarter.", 1 / 4], ["half.", 1 / 2],
];

const HEAD: readonly string[] = ["head", "ear", "lids", "globe", "nostril", "lips", "lipSlit"];
const DIGITS: readonly string[] = ["thumb", "index", "middle", "ring", "pinky"];
const TOES: readonly string[] = ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"];

const REGIONS: Readonly<Record<string, readonly string[]>> = {
  shape: Object.keys(HUMAN_LOFT_PRESET.parts),
  "shape.head": HEAD,
  "shape.torso": ["trunk", "head", "arm", "armpit", "leg"],
  "shape.hand": ["arm", ...DIGITS.flatMap((name) => [name, `${name}Nail`, `${name}Web`])],
  "shape.foot": ["leg", ...TOES.flatMap((name) => [name, `${name}Nail`])],
};

function drawShape(id: string, names: readonly string[], preset: IHumanLoftPreset): IAutoMovieRenderDrawScene {
  const kept: ReadonlySet<string> = new Set(names.filter((name) => preset.parts[name]));
  const surface: IHumanSurface = buildHumanSurface({ ...preset, assembly: keep(preset.assembly, kept)! });
  const marks: IAutoMovieMark[] = [...kept].flatMap((name) => markSketches(name, preset));
  const drawn: number = [...kept].reduce((sum, name) =>
    sum + preset.parts[name]!.profiles.reduce((all, { points }) => all + points.length, 0), 0);
  return {
    ...buildExplicitModelScene(modelOf(id, surface)),
    marks: (): readonly IAutoMovieMark[] => marks,
    instants: [{ seconds: 0, label: `${drawn} sketch points, ${describe(surface)}` }],
  };
}

/** What is left of an assembly with the named parts alone. */
function keep(node: IHumanLoftPreset.INode, names: ReadonlySet<string>): IHumanLoftPreset.INode | null {
  if (typeof node === "string") return names.has(node) ? node : null;
  if (node.type === "pair") {
    const child: IHumanLoftPreset.INode | null = keep(node.child, names);
    return child && { ...node, child };
  }
  const children: (IHumanLoftPreset.INode | null)[] = node.children.map((child) => keep(child, names));
  // Nothing is left to cut without the first child.
  if (node.type === "difference" && !children[0]) return null;
  const left: IHumanLoftPreset.INode[] = children.filter((child) => child !== null);
  return left.length ? { ...node, children: left } : null;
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
    id, name: null, origin: "generated", asset: null, body: null, skeleton: null, parts: drawn,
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

function markSketches(name: string, { parts, joints }: IHumanLoftPreset): IAutoMovieMark[] {
  return placeHumanLoftPart(parts[name]!, joints).rows.flatMap((row, i) => {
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
