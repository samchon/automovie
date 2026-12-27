import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieHumanEye, IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanEyeGlobeDerive } from "../../head/eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../../head/eye-globe/resolveHumanEyeGlobe";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanLids } from "./drawHumanLids";
import { openHumanLids } from "./openHumanLids";

const LENGTH: number = 30;

function open(eye: Partial<IAutoMovieHumanEye> = {}, sex: "female" | "male" = "female"): IHumanLidOpening {
  const own: IAutoMovieHumanEye = { palpebralFissureLength: LENGTH, palpebralFissureHeight: 11, ...eye };
  return openHumanLids([31, 1600, 80], sex, { face: { intercanthalWidth: 32, eyePair: { left: own, right: own } } as IAutoMovieHumanHeadIdentity["face"] });
}

/** Forward place of the skin over the middle of the eye at each of its heights over the margin, on a flat face 12 mm before the eye. */
function skin(eye: Partial<IAutoMovieHumanEye>): readonly (readonly [over: number, ahead: number])[] {
  const head: Partial<IHumanHead> = { front: () => 92, steep: () => 1 };
  const { rows } = drawHumanLids(head as IHumanHead, open(eye));
  const row: readonly AutoMovieVector3Tuple[] = rows[33]!;
  return row.slice(3, 12).map(([, up, forward]) => [up - row[2]![1], forward]);
}

/** How far the skin goes back at the height nearest to one over the margin, against a lid without a crease of the same height. */
function dent(eye: Partial<IAutoMovieHumanEye>): (over: number) => number {
  const [creased, plain] = [skin(eye), skin({ ...eye, creaseDepth: 0 })];
  return (over) => {
    const at: number = plain.reduce((best, [height], i) => (Math.abs(height - over) < Math.abs(plain[best]![0] - over) ? i : best), 0);
    return plain[at]![1] - creased[at]![1];
  };
}

describe("openHumanLids", () => {
  test("the projected margins enclose the same opening as the tilted three-dimensional edges", () => {
    const opening = open({ canthalTilt: 12 });
    const rim = (["upper", "lower"] as const).flatMap((lid) =>
      Array.from({ length: 25 }, (_, i) => opening.margin((1 - AutoMovieGeometryMath.cos(Math.PI * i / 24)) / 2, lid)));
    for (const share of [0, 0.2, 0.5, 0.9, 1]) {
      const [left, high] = opening.margin(share, "upper");
      const [, low] = opening.margin(share, "lower");
      assert.equal(opening.beside(left, (high + low) / 2), 0);
      for (const y of [high + 2, low - 2]) {
        const offsets = rim.map(([x, up]) => ({ x: left - x, y: y - up, gap: AutoMovieGeometryMath.hypot(left - x, y - up) }));
        const near = offsets.reduce((a, b) => b.gap < a.gap ? b : a);
        assert.equal(opening.beside(left, y), near.gap / opening.breadth(near.x, near.y));
      }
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

  test("draws each distinct pair of corners once and reads the outer pocket edge once", () => {
    const head = { front: () => 92, steep: () => 1 } as IHumanHead;
    const own = open({ canthalTilt: -5, creaseHeight: 7 });
    const requests: string[] = [];
    let outside = 0;
    const drawn = drawHumanLids(head, {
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
    assert.deepEqual(drawn, drawHumanLids(head, own));
    assert.notDeepEqual(drawn.rows, drawHumanLids(head, open({ canthalTilt: 10 })).rows);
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
      } as IAutoMovieHumanHeadIdentity["face"],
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
