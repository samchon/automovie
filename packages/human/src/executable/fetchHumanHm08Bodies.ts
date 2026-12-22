import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";

import type { IHumanHm08Body } from "./IHumanHm08Body";

/** MPFB2's revision and the CC0 assets read from it, under `src/mpfb/data`. */
const REVISION: string = "d9648f3257a0b9712281d466245f30d656250154";
const BASE = [
  "3dobjs/base.obj", "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c",
] as const;
const WEIGHTS = [
  "rigs/standard/weights.default.json",
  "154b866774a8c2b055a8e86419f22a87b76c60440fdcb70bcb78345f00924e89",
] as const;

/** The target that flattens the buttocks of either sex. */
const SEAT: ITarget = ["buttocks/buttocks-volume-decr", 1,
  "e7752ede368fb2b16c2a61fb1a2c57d70493e8cd5689574e3dc2dc22bd74ca1f"];

/** The macro targets of the woman and the man, and the one that flattens her chest. */
const SEXES: readonly { readonly macro: readonly ITarget[]; readonly chest: ITarget | null }[] = [
  {
    macro: [
      ["macrodetails/universal-female-young-averagemuscle-averageweight", 1,
        "30046c85a461249824548d5319d74c16392842a1ee00ca9a4485ea3eeb06e2e8"],
      ["macrodetails/african-female-young", 1 / 3,
        "1147ae55ecb0f66bade3f45176b3af187e265878322db172ad1090e9f3108e84"],
      ["macrodetails/asian-female-young", 1 / 3,
        "ee17da733288434e5b6fa120497f1fa6e72bf7faad5d694b0431d7275139170d"],
      ["macrodetails/caucasian-female-young", 1 / 3,
        "e9d6212373ac5f1e2c596fa145e363385f4d169c3c6c88ede3bab93b681af041"],
    ],
    chest: [
      "breast/female-young-averagemuscle-averageweight-mincup-averagefirmness", 1,
      "d891d82f4514e72f7d5691d8c83b934a195006ecd7b37954158b7b5fd9fb0804",
    ],
  },
  {
    macro: [
      ["macrodetails/universal-male-young-averagemuscle-averageweight", 1,
        "e814651195c53971503d9823d6841216718a561951ef064f81d132297f4fa494"],
      ["macrodetails/african-male-young", 1 / 3,
        "05ed84d6df36e788cdfa8da0be15376850524b960cf2f17f3e592b9cf7d21c85"],
      ["macrodetails/asian-male-young", 1 / 3,
        "0928ed8b9f08f60afb9884cf9e9f33a939ed3a85d7f136de9ccc88a76981d6d7"],
      ["macrodetails/caucasian-male-young", 1 / 3,
        "ffe69537e53148edff2776204ba48cf3bf1f3cbc72966592c8a562ab80b07333"],
    ],
    chest: null,
  },
];

/** A target's path, its share and the pin of its bytes. */
type ITarget = readonly [path: string, share: number, sha256: string];

/**
 * Build MakeHuman's average young woman and man: the base mesh with the macro
 * targets of average muscle and weight, and the three ancestries in equal parts.
 * The assets stay in memory and each must match its pin. MPFB2's code was not
 * copied.
 *
 * @returns The woman's body and the man's.
 */
export async function fetchHumanHm08Bodies(): Promise<[IHumanHm08Body, IHumanHm08Body]> {
  const base: string = (await fetchAsset(...BASE)).toString("utf8");
  const vertices: number[] = [];
  const indices: number[] = [];
  const tongue: number[] = [];
  const cubes: Map<string, Set<number>> = new Map();
  let group: string = "";
  for (const line of base.split(/\r?\n/u)) {
    const [kind, ...cells] = line.trim().split(/\s+/u);
    if (kind === "v") vertices.push(...cells.map(Number));
    else if (kind === "g") group = cells[0]!;
    else if (kind === "f") {
      const face: number[] = cells.map((cell) => Number(cell.split("/")[0]) - 1);
      if (group === "body" || group === "helper-tongue")
        for (let i: number = 2; i < face.length; ++i)
          (group === "body" ? indices : tongue).push(face[0]!, face[i - 1]!, face[i]!);
      else if (group.startsWith("joint-")) {
        const name: string = group.slice("joint-".length);
        const cube: Set<number> = cubes.get(name) ?? new Set();
        cubes.set(name, cube);
        for (const vertex of face) cube.add(vertex);
      }
    }
  }
  const { weights } = JSON.parse((await fetchAsset(...WEIGHTS)).toString("utf8")) as {
    readonly weights: Readonly<Record<string, readonly (readonly [number, number])[]>>;
  };
  const count: number = vertices.length / 3;
  const dominant: (string | undefined)[] = new Array<string | undefined>(count).fill(undefined);
  const most: Float64Array = new Float64Array(count);
  for (const [bone, rows] of Object.entries(weights))
    for (const [vertex, weight] of rows)
      if (weight > most[vertex]!) {
        most[vertex] = weight;
        dominant[vertex] = bone;
      }

  const bodies: IHumanHm08Body[] = [];
  for (const { macro, chest } of SEXES) {
    const positions: Float64Array = await shape(vertices, macro);
    const joints: Map<string, AutoMovieVector3Tuple> = new Map();
    for (const [name, cube] of cubes) {
      const centre: AutoMovieVector3Tuple = [0, 0, 0];
      for (const vertex of cube)
        for (let axis: number = 0; axis < 3; ++axis)
          centre[axis]! += positions[3 * vertex + axis]! / cube.size;
      joints.set(name, centre);
    }
    bodies.push({
      positions,
      indices,
      tongue,
      joints,
      dominant,
      weights,
      flatChest: chest && await shape(vertices, [...macro, chest]),
      flatSeat: await shape(vertices, [...macro, SEAT]),
    });
  }
  return [bodies[0]!, bodies[1]!];
}

/**
 * Move the base mesh by its targets and turn it into Human axes. HM08 counts
 * decimetres with `+X` to the person's left and `+Z` to the front.
 */
async function shape(
  vertices: readonly number[],
  targets: readonly ITarget[],
): Promise<Float64Array> {
  const shaped: number[] = [...vertices];
  for (const [path, share, sha256] of targets) {
    const rows: string =
      gunzipSync(await fetchAsset(`targets/${path}.target.gz`, sha256)).toString("utf8");
    for (const line of rows.split(/\r?\n/u)) {
      if (!line.trim() || line.startsWith("#")) continue;
      const [vertex, ...shift] = line.trim().split(/\s+/u).map(Number);
      shift.forEach((value, axis) => { shaped[3 * vertex! + axis]! += share * value; });
    }
  }
  const positions: Float64Array = new Float64Array(shaped.length);
  for (let i: number = 0; i < shaped.length; i += 3) {
    positions[i] = shaped[i + 2]! / 10;
    positions[i + 1] = shaped[i + 1]! / 10;
    positions[i + 2] = -shaped[i]! / 10;
  }
  return positions;
}

/** Fetch an asset into memory once and check it against its pin. */
async function fetchAsset(path: string, sha256: string): Promise<Buffer> {
  const prior: Buffer | undefined = FETCHED.get(path);
  if (prior) return prior;
  const response: Response = await fetch(
    `https://raw.githubusercontent.com/makehumancommunity/mpfb2/${REVISION}/src/mpfb/data/${path}`,
  );
  if (!response.ok) throw new Error(`MPFB2's ${path} returned ${response.status}.`);
  const bytes: Buffer = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== sha256)
    throw new Error(`Unexpected bytes of MPFB2's ${path}.`);
  FETCHED.set(path, bytes);
  return bytes;
}

const FETCHED: Map<string, Buffer> = new Map();
