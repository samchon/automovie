import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanHairCurl,
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { curlHumanHair } from "./curlHumanHair";
import { prepareHumanDrapedHair } from "./prepareHumanDrapedHair";

/** Curve diameters that define the classes, centimetres: Richena et al. 2025, figure S2. */
const LIMITS: readonly (readonly [AutoMovieHumanHairCurl, number, number])[] = [
  ["II", 5.7, 10.8], ["III", 3.1, 5.7], ["IV", 1.2, 3.1],
];

/** A spherical head about the origin, whose ray contacts have closed forms. */
function sphere(radius: number): { readonly cranium: IHumanHairCranium; readonly surface: IHumanScalpSurface } {
  return {
    surface: {
      generation: {},
      sample(azimuth: number, fraction: number): IHumanScalpSample {
        const elevation: number = fraction * Math.PI / 2;
        const [c, s]: [number, number] = [Math.cos(elevation), Math.sin(elevation)];
        const normal: AutoMovieVector3Tuple = [c * Math.cos(azimuth), s, c * Math.sin(azimuth)];
        return {
          position: [radius * normal[0], radius * normal[1], radius * normal[2]], normal,
          tangent: [-s * Math.cos(azimuth), c, -s * Math.sin(azimuth)],
        };
      },
    },
    cranium: {
      centre: [0, 0, 0], breadth: radius, depth: radius, height: radius, neck: -0.3,
      radius: (): number => radius,
      obstruct(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null {
        const step: AutoMovieVector3Tuple = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        const a: number = dot(step, step);
        const b: number = dot(from, step);
        const root: number = b * b - a * (dot(from, from) - radius * radius);
        if (b >= 0 || root <= 0) return null;
        const t: number = (-b - Math.sqrt(root)) / a;
        // A start on the sphere is its own skin, not an entry.
        return t > 1e-9 && t < 1 ? [from[0] + t * step[0], from[1] + t * step[1], from[2] + t * step[2]] : null;
      },
    },
  };
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function drape(hair: Partial<IAutoMovieHumanScalpHair>, radius: number = 0.1): IHumanScalpHair {
  const { cranium, surface }: ReturnType<typeof sphere> = sphere(radius);
  return prepareHumanDrapedHair(
    surface, cranium, { style: "crop", length: 60, curl: "I", ...hair },
    { count: 200, sectors: 32, width: 0.018, boundary: (): number => Math.PI / 2 },
  );
}

/** Guides as arrays of points. */
function guides(hair: IHumanScalpHair): AutoMovieVector3Tuple[][] {
  const { points, starts }: IHumanHairStrands = hair.strands!;
  return Array.from({ length: hair.guides }, (_: unknown, i: number): AutoMovieVector3Tuple[] =>
    Array.from({ length: starts[i + 1]! - starts[i]! }, (__: unknown, k: number): AutoMovieVector3Tuple => {
      const at: number = 3 * (starts[i]! + k);
      return [points[at]!, points[at + 1]!, points[at + 2]!];
    }));
}

function extent(guide: readonly AutoMovieVector3Tuple[]): number {
  let sum: number = 0;
  for (let k: number = 1; k < guide.length; ++k)
    sum += Math.hypot(...guide[k]!.map((value: number, axis: number): number => value - guide[k - 1]![axis]!));
  return sum;
}

test("each sourced helix matches a circle inside its own class's measured limits", (): void => {
  const free: IHumanHairCranium = {
    ...sphere(0.1).cranium, radius: (): null => null, obstruct: (): null => null,
  };
  assert.equal(HUMAN_HAIR_HELICES.I, null);
  for (const [curl, low, high] of LIMITS) {
    const helix: IHumanHairHelix = HUMAN_HAIR_HELICES[curl]!;
    const axis: number[] = [];
    for (let k: number = 0; k <= 48; ++k) axis.push(0, -helix.pitch * k / 8, 0);
    const wound: number[] = curlHumanHair(free, axis, helix, 0.7, null);
    // The curl reaches full amplitude after the first quarter.
    for (let k: number = 16; k + 2 <= 48; ++k) {
      const [a, b, c]: AutoMovieVector3Tuple[] = [k, k + 1, k + 2].map(
        (i: number): AutoMovieVector3Tuple => [wound[3 * i]!, wound[3 * i + 1]!, wound[3 * i + 2]!],
      );
      const ab: number = extent([a!, b!]);
      const bc: number = extent([b!, c!]);
      const ca: number = extent([c!, a!]);
      const half: number = (ab + bc + ca) / 2;
      const area: number = Math.sqrt(half * (half - ab) * (half - bc) * (half - ca));
      const diameter: number = 100 * ab * bc * ca / (2 * area);
      assert.ok(diameter > low && diameter < high, `${curl} measures ${diameter} cm.`);
    }
  }
});

test("draped guides keep their roots and straightened length and stay outside two head sizes", (): void => {
  for (const radius of [0.085, 0.1])
    for (const curl of ["I", "II", "III", "IV"] as const) {
      const hair: IHumanScalpHair = drape({ curl, length: 100 }, radius);
      const other: IHumanScalpHair = drape({ curl, length: 60 }, radius);
      assert.equal(hair.guides, 200);
      guides(hair).forEach((guide: AutoMovieVector3Tuple[], i: number): void => {
        // Roots ignore length and curl and lie on the skin.
        assert.deepEqual(guide[0], guides(other)[i]![0]);
        assert.ok(nclose(Math.hypot(...guide[0]!), radius, 1e-12));
        assert.ok(nclose(extent(guide), 0.1, 1e-12));
        for (const point of guide) assert.ok(Math.hypot(...point) >= radius - 1e-9);
      });
    }
});

test("a long short cut tapers to a third while its longest hair keeps the authored length", (): void => {
  const lengths: number[] = guides(drape({ style: "short" })).map(extent);
  assert.ok(nclose(Math.max(...lengths), 0.06, 1e-12));
  assert.ok(Math.min(...lengths) >= 0.02 - 1e-12);
  assert.ok(Math.min(...lengths) < 0.4 * 0.06);
});

test("a bob hangs every guide to one level below the vertex", (): void => {
  for (const radius of [0.085, 0.1]) {
    const strands: AutoMovieVector3Tuple[][] = guides(drape({ style: "bob", length: 160 }, radius));
    for (const guide of strands) {
      assert.ok(nclose(guide.at(-1)![1], radius - 0.16, 1e-12));
      assert.ok(guide.slice(0, -1).every((point: AutoMovieVector3Tuple): boolean => point[1] > radius - 0.16));
    }
    // Hair that rounds the head is longer than the straight drop.
    assert.ok(Math.max(...strands.map(extent)) > 0.16);
    // The parting sends each side of the crown to its own side.
    for (const guide of strands)
      if (Math.abs(guide[0]![2]) > 0.3 * radius) assert.ok(guide.at(-1)![2] * guide[0]![2] > 0);
  }
});

test("cuts that reach the shoulders or miss their hairline are refused", (): void => {
  assert.throws((): IHumanScalpHair => drape({ style: "bob", length: 401 }), /401 mm reaches the shoulders/u);
  assert.throws((): IHumanScalpHair => drape({ length: 900 }), /900 mm reaches the shoulders/u);
  assert.throws((): IHumanScalpHair => drape({ style: "bob", length: 60 }), /above part of its hairline/u);
  assert.throws((): IHumanScalpHair => drape({ curl: "VI" }), /no helix/u);
});

test("a cut replays exactly and its two representations follow the same guides", (): void => {
  const hair: IHumanScalpHair = drape({ curl: "III", length: 80 });
  assert.deepEqual(hair.strands, drape({ curl: "III", length: 80 }).strands);
  const card: IAutoMovieMesh = hair.create("cards");
  const direct: IAutoMovieMesh = hair.create("direct");
  const { points }: IHumanHairStrands = hair.strands!;
  assert.equal(card.positions.length, 2 * points.length);
  assert.equal(direct.positions.length, 24 * points.length);
  for (let i: number = 0; i < points.length / 3; ++i) {
    let width: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const left: number = card.positions[6 * i + k]!;
      const right: number = card.positions[6 * i + 3 + k]!;
      assert.ok(nclose((left + right) / 2, points[3 * i + k]!, 1e-12));
      width += (right - left) * (right - left);
    }
    assert.ok(nclose(Math.sqrt(width), 0.018, 1e-12));
  }
  // Every ribbon faces away from the head, so its front is the lit side. A
  // guide pointing straight outward within a thousandth keeps its last side.
  for (let i: number = 0; i < card.positions.length; i += 3)
    assert.ok(card.normals![i]! * card.positions[i]! + card.normals![i + 1]! * card.positions[i + 1]! +
      card.normals![i + 2]! * card.positions[i + 2]! > -0.001);
});
