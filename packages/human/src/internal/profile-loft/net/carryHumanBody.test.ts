import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { keepHumanSkinParts } from "../../test/skin-rig/keepHumanSkinParts";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { HUMAN_FINGER_FORMS } from "../limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "../limb/HUMAN_TOE_FORMS";

/** The average woman, from whom the net is cut, and adults of other sizes and builds. */
const WEARERS: Readonly<Record<string, IAutoMovieHumanParameters>> = {
  averageWoman: HUMAN_TEST_PEOPLE.averageWoman.params,
  averageMan: HUMAN_TEST_PEOPLE.averageMan.params,
  heavyMan: HUMAN_TEST_PEOPLE.heavyMan.params,
  hana: HUMAN_CAST.hana!.parameters,
  jun: HUMAN_CAST.jun!.parameters,
};

/**
 * Cells of the test over those of the skin. The crossings and their shifts are the same, and the cells are up to six
 * times as few. Toes stand three cells of the skin apart, and a join fills less than two, so wider cells would web them.
 */
const COARSE = { body: 2.5, toes: 1.5 } as const;

/** Turned faces of a person whose places are told. */
const TOLD: number = 5;

const digits = (forms: object): string[] => Object.keys(forms).flatMap((name) => [name, `${name}Nail`]);

const TOES: readonly string[] = ["foot", ...digits(HUMAN_TOE_FORMS)];

/** Parts that meet each other, apart from the rest of the body. */
const JOINS: Readonly<Record<string, readonly string[]>> = {
  armpit: ["trunk", "arm"],
  groin: ["trunk", "leg"],
  hand: ["arm", ...digits(HUMAN_FINGER_FORMS)],
  foot: TOES,
};

/** Smallest angle of a triangle in degrees with its place, and the faces that lie against their normals, by the start of each. */
function judge(
  { positions, normals }: Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "normals">, indices: Uint32Array,
): { sharpest: number; at: AutoMovieVector3Tuple; turned: number[] } {
  let greatest: number = -1;
  let at: AutoMovieVector3Tuple = [0, 0, 0];
  const turned: number[] = [];
  for (let f: number = 0; f < indices.length; f += 3) {
    const ids: number[] = [indices[f]!, indices[f + 1]!, indices[f + 2]!];
    const [a, b, c] = ids.map((id) => read(positions, id)) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]] as const) {
      const [u, v] = [V.sub(q, p), V.sub(r, p)];
      const cosine: number = V.dot(u, v) / Math.sqrt(V.dot(u, u) * V.dot(v, v));
      if (cosine > greatest) [greatest, at] = [cosine, p];
    }
    const out: AutoMovieVector3Tuple = ids.map((id) => read(normals, id)).reduce((sum, n) => V.add(sum, n));
    if (V.dot(V.cross(V.sub(b, a), V.sub(c, a)), out) <= 0) turned.push(f);
  }
  return { sharpest: AutoMovieGeometryMath.acos(greatest) * 180 / Math.PI, at, turned };
}

const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];

/** How many of these faces lie on each part or between which parts, and how many touch a crossing. */
function tellFaces({ indices, owners, parts, crossings, count }: AutoMovieGeometryLoftAssembly.INet, faces: readonly number[]): string {
  const beside: ReadonlySet<number> = new Set(crossings.flatMap(({ vertices }) => vertices.map((id) => id % count)));
  const numbers: Map<string, number> = new Map();
  let touching: number = 0;
  for (const f of faces) {
    const ids: number[] = [indices[f]!, indices[f + 1]!, indices[f + 2]!];
    const names: string = [...new Set(ids.map((id) => parts[owners[id]!]!))].sort().join(" and ");
    numbers.set(names, (numbers.get(names) ?? 0) + 1);
    if (ids.some((id) => beside.has(id % count))) ++touching;
  }
  return `${[...numbers].map(([names, times]) => `${times} on ${names}`).join(", ")}, ${touching} touch a crossing`;
}

describe("the net of an average woman fits her and other adults", () => {
  const drawn: Map<IAutoMovieHumanParameters, Record<string, IHumanSkinSketch>> = new Map();
  const draw = (params: IAutoMovieHumanParameters): Record<string, IHumanSkinSketch> => {
    const known: Record<string, IHumanSkinSketch> | undefined = drawn.get(params);
    if (known) return known;
    const sketches: Record<string, IHumanSkinSketch> = Object.fromEntries(
      Object.entries(drawHumanTestBody(params).sketches)
        .map(([part, sketch]) => [part, { ...sketch, detail: (TOES.includes(part.replace(".right", "")) ? COARSE.toes : COARSE.body) * sketch.detail }]));
    drawn.set(params, sketches);
    return sketches;
  };
  const place = (point: AutoMovieVector3Tuple): string => point.map((v) => v.toFixed(1)).join(", ");
  for (const [join, parts] of Object.entries(JOINS))
    test(join, () => {
      const compose = (params: IAutoMovieHumanParameters): ReturnType<typeof composeHumanSkin> =>
        composeHumanSkin(keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(parts))!, draw(params));
      const { tree, mirror } = compose(HUMAN_TEST_PEOPLE.averageWoman.params);
      const { mesh, net } = AutoMovieGeometryLoftAssembly.prepareNet(tree, mirror);
      const reference = judge(mesh, mesh.indices);
      const tell = (name: string, from: Pick<typeof mesh, "positions">, turned: readonly number[]): string[] => (turned.length
        ? [`${name}: ${turned.length} faces are turned over, ${tellFaces(net, turned)}, first at ${
            turned.slice(0, TOLD).map((f) => place(read(from.positions, net.indices[f]!))).join("; ")}`]
        : []);
      const missed: string[] = Object.entries(WEARERS).flatMap(([name, params]) => {
        const own = compose(params);
        const carried = AutoMovieGeometryLoftAssembly.carry(net, own.tree, own.mirror);
        const { sharpest, at, turned } = judge(carried, net.indices);
        return [
          ...[...new Set(carried.lost.map((names) => names.join(" and ")))].map((names) =>
            `${name}: ${names} no longer meet at ${carried.lost.filter((other) => other.join(" and ") === names).length} of ${net.crossings.length} crossings`),
          ...tell(name, carried, turned),
          ...(sharpest < reference.sharpest / 2 ? [`${name}: ${sharpest} instead of ${reference.sharpest} degrees at ${place(at)}`] : []),
        ];
      });
      assert.deepEqual([...tell("the reference", mesh, reference.turned), ...missed], []);
    });
});
