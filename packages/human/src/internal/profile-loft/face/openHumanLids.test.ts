import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanEye } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanEyeGlobeDerive } from "../../head/eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../../head/eye-globe/resolveHumanEyeGlobe";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanLids } from "./drawHumanLids";
import { openHumanLids } from "./openHumanLids";

const LENGTH: number = 30;
const FLAT: Pick<IHumanHead, "front" | "steep"> = { front: () => 92, steep: () => 1 };

function open(eye: Partial<IAutoMovieHumanEye> = {}, sex: "female" | "male" = "female"): IHumanLidOpening {
  const own: IAutoMovieHumanEye = { palpebralFissureLength: LENGTH, palpebralFissureHeight: 11, ...eye };
  return openHumanLids([31, 1600, 80], sex, {
    face: { intercanthalWidth: 32, eyePair: { left: own, right: own } },
  });
}

/** Forward place of the skin over the middle of the eye at each of its heights over the margin, on a flat face 12 mm before the eye. */
function skin(eye: Partial<IAutoMovieHumanEye>, plain: boolean): readonly (readonly [over: number, ahead: number])[] {
  const opening = open(eye);
  // Compare the same locations on the same support, removing just the fold.
  const { rows } = drawHumanLids(FLAT, plain
    ? { ...opening, crease: { ...opening.crease, depth: 0 } }
    : opening);
  const row: readonly AutoMovieVector3Tuple[] = rows[33]!;
  return row.slice(2, 14).map(([, up, forward]) => [up - row[2]![1], forward]);
}

/** How far the skin goes back at the height nearest to one over the margin, against a lid without a crease of the same height. */
function dent(eye: Partial<IAutoMovieHumanEye>): (over: number) => number {
  const [creased, plain] = [skin(eye, false), skin(eye, true)];
  return (over) => {
    // The uncreased surface has its own sampling. Compare the two
    // polylines at the same physical height above the measured edge.
    const at = (row: typeof plain): number => {
      const i = row.findIndex(([height]) => height >= over);
      if (i < 0) return row.at(-1)![1];
      if (i === 0) return row[0]![1];
      const [a, x] = row[i - 1]!;
      const [b, y] = row[i]!;
      return x + (y - x) * (over - a) / (b - a);
    };
    return at(plain) - at(creased);
  };
}

describe("openHumanLids", () => {
  test("names an eye whose pupil touches or lies beyond a canthus", () => {
    const eye = { palpebralFissureLength: 30, palpebralFissureHeight: 10 };
    for (const [centre, side, node] of [
      [16, "left", "lids"], [15, "right", "lids.right"], [47, "right", "lids.right"],
      [31, "left", undefined],
    ] as const) {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const lid = openHumanLids([centre, 1600, 80], "female", {
        face: { intercanthalWidth: 32, eyePair: { left: eye, right: eye } },
      }, side, notes);
      assert.deepEqual(notes.map(({ node, contract }) => [node, contract]),
        node ? [[node, "the pupil lies strictly between the canthi"]] : []);
      assert.ok(Math.abs(lid.margin(0, "upper")[0] + centre - 16) < 1e-9);
    }
  });

  test("measures the open fissure on the pupil vertical independently of the canthi", () => {
    for (const [centre, intercanthalWidth, length, height, canthalTilt] of [
      [29, 35, 29, 9, -5], [33, 31, 31, 12, 8], [32, 33, 28, 10, 0],
    ] as const) {
      const eye = { palpebralFissureLength: length, palpebralFissureHeight: height, canthalTilt };
      const opening = openHumanLids([centre, 1600, 80], "female", {
        face: { intercanthalWidth, eyePair: { left: eye, right: eye } },
      });
      const { margin } = opening;
      const inner = margin(0, "upper")[0];
      const outer = margin(1, "upper")[0];
      const pupil = -inner / (outer - inner);
      assert.ok(pupil > 0 && pupil < 1);
      const upper = margin(pupil, "upper");
      const lower = margin(pupil, "lower");
      assert.ok(Math.abs(upper[0]) < 1e-9 && Math.abs(lower[0]) < 1e-9);
      assert.ok(Math.abs(upper[1] - lower[1] - height) < 1e-9);
      for (const end of [0, 1]) assert.deepEqual(margin(end, "upper"), margin(end, "lower"));
      const stations: { upper: number[]; lower: number[] } = { upper: [], lower: [] };
      const { rows } = drawHumanLids(FLAT, {
        ...opening,
        margin: (share, lid) => {
          const point = margin(share, lid);
          if (share > 0 && share < 1) stations[lid].push(point[0]);
          return point;
        },
      });
      assert.deepEqual(stations.upper, stations.lower.reverse());
      assert.equal(stations.upper.filter((x) => Math.abs(x) < 1e-9).length, 1);
      assert.ok(stations.upper.every((x, i) => !i || x > stations.upper[i - 1]!));
      // The third point is the front of the rounded margin. Read the
      // actual loft in millimetres, allowing for the 1600 mm translation.
      const edge = rows.map((row) => row[2]!).filter(([x]) => Math.abs(x - centre) < 1e-9);
      assert.equal(edge.length, 2);
      assert.ok(Math.abs(edge[1]![1] - edge[0]![1] - height) < 1e-9);
    }
  });

  test("the projected margins enclose the same opening as the tilted three-dimensional edges", () => {
    const opening = open({ canthalTilt: 12 });
    // A horizontal ray continuing past a corner meets that corner first.
    // A vertical ray over the pupil of a level eye meets the apex first.
    const level = open({ canthalTilt: 0 });
    const pupil = -level.margin(0, "upper")[0] / (2 * level.half[0]);
    for (const sign of [-1, 1]) {
      const [x, y] = opening.margin(sign < 0 ? 0 : 1, "upper");
      const [a, b] = level.margin(pupil, sign < 0 ? "lower" : "upper");
      for (const distance of [0.25, 2, 5]) {
        assert.ok(Math.abs(opening.beside(x + sign * distance, y) * opening.breadth(sign, 0) - distance) < 1e-9);
        assert.ok(Math.abs(level.beside(a, b + sign * distance) * level.breadth(0, sign) - distance) < 1e-9);
      }
    }
    const least = Math.min(opening.breadth(-1, 0), opening.breadth(1, 0), opening.breadth(0, -1), opening.breadth(0, 1));
    // A normal through the midpoint of an oblique chord has its foot
    // strictly between the two vertices. A nearest-station lookup cannot
    // recover the known 2 mm distance. Choose the steep side of each lid.
    for (const lid of ["upper", "lower"] as const) {
      const sign = lid === "upper" ? 1 : -1;
      const [x, y] = opening.margin(0.5 - sign * Math.SQRT1_2 / 2, lid);
      const [end, high] = opening.margin(0.5 - sign * AutoMovieGeometryMath.cos(5 * Math.PI / 24) / 2, lid);
      const dx = y - high;
      const dy = end - x;
      const norm = AutoMovieGeometryMath.hypot(dx, dy);
      const left = (x + end) / 2 - 2 * dx / norm;
      const up = (y + high) / 2 - 2 * dy / norm;
      const distance = opening.beside(left, up) * opening.breadth(-dx, -dy);
      assert.ok(Math.abs(distance - 2) < 1e-9, `${lid} normal: ${distance} mm`);
    }
    for (const share of [0, 0.2, 0.5, 0.9, 1]) {
      const [left, high] = opening.margin(share, "upper");
      const [, low] = opening.margin(share, "lower");
      assert.equal(opening.beside(left, (high + low) / 2), 0);
      for (const y of [high + 2, low - 2]) {
        const offset = opening.beside(left, y);
        assert.ok(offset > 0 && offset * least <= 2 + 1e-9);
        // Both walls leave the tilted chord in opposite directions.
        // Moving farther along the same vertical must leave the aperture.
        assert.ok(opening.beside(left, y + (y > high ? 2 : -2)) > offset);
      }
    }
  });

  test("the skin sinks all the way to the analytic margin between stations", () => {
    const opening = open({ canthalTilt: -7 });
    for (const lid of ["upper", "lower"] as const)
      for (let i = 1; i < 100; ++i) {
        const [x, y] = opening.margin(i / 100, lid);
        assert.ok(opening.beside(x, y) < 1e-12);
        const outside = y + (lid === "upper" ? 1 : -1) * 0.001;
        assert.ok(opening.beside(x, outside) < 0.001 / opening.breadth(-1, 0));
      }
  });

  test("tilts the line between the corners by the person's own angle about its middle", () => {
    const own: IHumanLidOpening = open();
    for (const [tilt, opening] of [0, -5, 15].map((angle): [number, IHumanLidOpening] => [angle, open({ canthalTilt: angle })])) {
      const [inner, outer] = [opening.margin(0, "upper"), opening.margin(1, "upper")];
      assert.ok(Math.abs(outer[1] - inner[1] - (outer[0] - inner[0]) * AutoMovieGeometryMath.tan(tilt * Math.PI / 180)) < 1e-9, `${tilt}`);
      assert.ok(Math.abs(inner[1] + outer[1] - 2 * own.middle[1]) < 1e-9, `${tilt}`);
    }
  });

  test.each(["female", "male"] as const)("opens the eye of a %s adult who states nothing within the spread of the survey", (sex) => {
    const [women, men] = [
      { tilt: [2.4, 2.57], crease: [3.39 / 29.69, 1.22 / 29.69] }, { tilt: [0.78, 2.75], crease: [3.35 / 31.15, 1.23 / 31.15] },
    ] as const;
    const { tilt, crease } = sex === "female" ? women : men;
    const { margin, crease: { height } }: IHumanLidOpening = open({}, sex);
    const [inner, outer] = [margin(0, "upper"), margin(1, "upper")];
    const drawn: number = AutoMovieGeometryMath.atan2(outer[1] - inner[1], outer[0] - inner[0]) * 180 / Math.PI;
    // Gao et al. 2025, table 2: the mean of the sex and its spread.
    assert.ok(Math.abs(drawn - tilt[0]) < tilt[1], `tilt ${drawn}`);
    assert.ok(Math.abs(height / LENGTH - crease[0]) < crease[1], `crease ${height}`);
  });

  test("sets the corners as far apart in space as the person's fissure is long", () => {
    for (const eye of [{}, { canthalTilt: 15 }, { palpebralFissureLength: 24 }, { palpebralFissureLength: 34 }]) {
      const { margin } = open(eye);
      const [inner, outer] = [margin(0, "upper"), margin(1, "upper")];
      const length: number = AutoMovieGeometryMath.hypot(outer[0] - inner[0], outer[1] - inner[1], outer[2] - inner[2]);
      // A thousandth of a millimetre lies far below the finest cell of the lids, 0.28 mm.
      assert.ok(Math.abs(length - (eye.palpebralFissureLength ?? LENGTH)) < 1e-3, `${JSON.stringify(eye)}: ${length}`);
    }
  });

  test("creases the skin as deep and as high as the person states", () => {
    for (const creaseHeight of [3.2, 7, 11]) {
      const at = dent({ creaseHeight, creaseDepth: 1.5 });
      const deep: number = at(creaseHeight);
      assert.ok(deep > 0.7 && deep < 1.6, `${creaseHeight}: ${deep}`);
      assert.ok(Math.abs(at(creaseHeight + 6)) < 0.2, `${creaseHeight}`);
    }
  });

  test("a dormant crease cannot move the brow junction or the uncreased skin", () => {
    const plain = open({ creaseDepth: 0 });
    const drawn = drawHumanLids(FLAT, plain);
    for (const creaseHeight of [0, 3.2, 11, 15]) {
      const lid = open({ creaseHeight, creaseDepth: 0 });
      assert.equal(lid.breadth(0, 1), plain.breadth(0, 1));
      assert.deepEqual(drawHumanLids(FLAT, lid), drawn);
      assert.deepEqual(drawHumanLids(FLAT, { ...plain, crease: { height: creaseHeight, depth: 0 } }), drawn);
    }
  });

  test("draws each distinct pair of corners once and reads the outer pocket edge once", () => {
    const own = open({ canthalTilt: -5, creaseHeight: 7 });
    const requests: string[] = [];
    let outside = 0;
    const drawn = drawHumanLids(FLAT, {
      ...own,
      margin: (share, lid) => {
        if (share === 0 || share === 1) requests.push(lid + share);
        return own.margin(share, lid);
      },
      inner: (share, lid) => {
        if (share === 1 && lid === "upper") ++outside;
        return own.inner(share, lid);
      },
    });
    assert.deepEqual(requests.sort(), ["lower0", "lower1", "upper0", "upper1"]);
    assert.equal(outside, 1);
    assert.deepEqual(drawn, drawHumanLids(FLAT, own));
    assert.notDeepEqual(drawn.rows, drawHumanLids(FLAT, open({ canthalTilt: 10 })).rows);
  });

  test("grows and shrinks whole with the length of the opening", () => {
    const [own, large]: [IHumanLidOpening, IHumanLidOpening] = [open(), open({ palpebralFissureLength: 1.2 * LENGTH })];
    for (const [left, up] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      assert.ok(Math.abs(large.breadth(left, up) - 1.2 * own.breadth(left, up)) < 1e-9, `${left} ${up}`);
    for (const way of ["height", "depth"] as const) assert.ok(Math.abs(large.crease[way] - 1.2 * own.crease[way]) < 1e-9, way);
  });

  test("widens the lid for a crease that would lie under the skin of the head", () => {
    // The head's skin covers the lid from 10 mm over the margin on, 0.62 of 16.1, and 3.2 mm of the lid show over a crease. So 6.7 has its place.
    assert.equal(open({ creaseHeight: 6.7 }).breadth(0, 1), open().breadth(0, 1));
    const high: IHumanLidOpening = open({ creaseHeight: 15 });
    assert.ok(high.lap * high.breadth(0, 1) > 15);
    assert.equal(high.breadth(0, -1), open().breadth(0, -1));
  });

  test("clears the axial sclera and corneal dome of drawHumanEyePocket from the admitted eyeGlobe", () => {
    const own: IAutoMovieHumanEye = { palpebralFissureLength: LENGTH, palpebralFissureHeight: 11 };
    const globeInput = { diameter: 24.2, axialLength: 26, cornealRadius: 9.2 };
    const resolved = resolveHumanEyeGlobe(globeInput);
    const derived = humanEyeGlobeDerive(resolved);
    const wideCornea: IHumanLidOpening = openHumanLids([31, 1600, 80], "female", {
      face: {
        intercanthalWidth: 32,
        eyePair: { left: own, right: own },
        eyeGlobe: { left: globeInput, right: globeInput },
      },
    });
    const pocket = drawHumanEyePocket(wideCornea);
    const radius: number = resolved.radial + 0.2;
    const axialRadius: number = derived.axial + 0.2;
    const corneaRadius: number = resolved.cornealRadius + 0.2;
    assert.ok(pocket.start![2] <= 80 - axialRadius + 1e-9);
    assert.ok(pocket.end![2] >= 80 + Math.max(axialRadius, derived.cornealCentre + corneaRadius) - 1e-9);
    let checkedOffAxisCornea: number = 0;
    let checkedOffAxisSclera: number = 0;
    for (const row of pocket.rows) for (const [x, y, z] of row) {
      const dx: number = x - 31;
      const dy: number = y - 1600;
      const dz: number = z - 80;
      if (dz <= 0) continue;
      const upper: number = wideCornea.shell(radius, dx, dy);
      assert.ok(dz <= upper + 1e-9);
      const off: number = AutoMovieGeometryMath.hypot(dx, dy);
      if (off > 0.5 && off < radius) {
        const ratio: number = off / radius;
        const scleraZ: number = axialRadius * Math.sqrt(Math.max(0, 1 - ratio * ratio));
        const corneaZ: number = off < corneaRadius ? derived.cornealCentre + Math.sqrt(corneaRadius * corneaRadius - off * off) : -Infinity;
        const lower: number = Math.min(Math.max(scleraZ, corneaZ), upper);
        // Medial hemisphere (dx <= 0) stays on the globe radius directly; lateral stretches toward outer corner.
        if (dx <= 0) {
          assert.ok(dz >= lower - 1e-6, `off=${off}: dz=${dz} < lower=${lower}`);
          if (corneaZ > scleraZ) checkedOffAxisCornea++;
          else checkedOffAxisSclera++;
        }
      }
    }
    assert.ok(checkedOffAxisCornea > 0 && checkedOffAxisSclera > 0);
  });
});
