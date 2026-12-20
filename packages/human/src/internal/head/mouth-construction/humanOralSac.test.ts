import { AutoMovieCoreGeometry } from "@automovie/core";
import {
  AutoMovieGeometryConstruction,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieHumanToothPlacement,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { humanMouthCreate } from "../mouth/humanMouthCreate";
import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import { humanMouthArchEnvelope } from "./humanMouthArchEnvelope";
import { humanOralSac } from "./humanOralSac";
import { humanToothCrownSections } from "./humanToothCrownSections";

/** A generic adult head's mouth inputs, millimetres, the stomion at height 0 and the face's front near x = 90. */
const INPUTS: IAutoMovieHumanMouthConstruction.IInputs = {
  stomion: 0,
  width: 25,
  upper: 8,
  lower: 10,
  gap: 0,
  subnasale: 20,
  menton: [65, -45],
  cervical: [40, -45],
  sex: 0,
  gonion: 0,
  jaw: [-90, 20],
  contact: (u: number): number => -1.5 * u * u,
  front: (y: number, z: number): number => 90 - (z * z) / 60 - (y * y) / 200,
};

const PARAMS: IHumanMouthConstructionParams = {
  sex: 0,
  mentonStationMm: 0,
  contactSamples: 8,
  valleyReachMm: 6,
  sac: {
    stepMm: 0.5,
    shoulder: 0.8,
    domeClearanceMm: 2,
    domeShares: [1, 0.7, 0.5, 0.35, 0.25, 0.16, 0.1, 0.06, 0.03, 0.012],
    archStepMm: 2,
    order: 16,
    samples: 64,
  },
  port: { rails: 16, columns: 32, collarMm: [0.5] },
  partStepMm: 0.5,
  partChordMm: 0.2,
};

describe("humanOralSac", (): void => {
  const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate(INPUTS).mouth;

  test("a recessed sublabial wall moves the paired arches together without moving the lip contact", (): void => {
    const reference = humanMouthCreate(INPUTS, { sac: PARAMS.sac }).mouth;
    assert.deepEqual(reference, mouth);
    const recessed = humanMouthCreate({
      ...INPUTS,
      front: (y: number, z: number): number =>
        INPUTS.front(y, z) - Math.max(0, Math.min(1, (-y - 10) / 3)) * 13,
    }, { sac: PARAMS.sac }).mouth;
    const shift: number = reference.edge[0] - recessed.edge[0];
    assert.ok(shift > 0);
    assert.equal(recessed.front, reference.front);
    assert.deepEqual(recessed.contact, reference.contact);
    assert.deepEqual(recessed.jaw, reference.jaw);
    for (const [i, tooth] of recessed.teeth.entries()) {
      const original = reference.teeth[i]!;
      assert.ok(Math.abs(original.neck[0] - tooth.neck[0] - shift) < 1e-12);
      assert.deepEqual(original.neck.slice(1), tooth.neck.slice(1));
      assert.deepEqual(original.axis, tooth.axis);
    }
    assert.throws(() => humanMouthCreate(INPUTS, {
      sac: { ...PARAMS.sac, stepMm: Number.MIN_VALUE },
    }), /section count/);
  });

  test("the lower vestibule turns at the covered incisor gum", (): void => {
    const { vestibule, teeth }: IAutoMovieHumanOralAnatomy = mouth;
    for (const tooth of teeth) {
      if (tooth.jaw !== "lower" || !tooth.name.endsWith(".centralIncisor")) continue;
      const margin: number = tooth.neck[1] - HUMAN_MOUTH_PRIOR_GINGIVA;
      const turn: number = vestibule.y - vestibule.down;
      assert.ok(turn <= margin && turn >= margin - HUMAN_MOUTH_PRIOR_MUCOSA / 2 - 1e-9,
        `${tooth.name} turn ${margin - turn} mm below attached gingiva`);
    }
  });

  test("grows the arch's plan by the clearance and closes it in front", (): void => {
    const envelope: (x: number) => number = humanMouthArchEnvelope(mouth.teeth, 2);
    let front: number = -Infinity;
    for (const tooth of mouth.teeth) {
      const crown: ReturnType<typeof humanToothCrownSections> = humanToothCrownSections(tooth);
      for (const [above, half, labial] of crown.held) {
        for (const [a, b] of [[half, 0], [-half, 0], [0, labial]] as const) {
          const p: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
            AutoMovieGeometrySolidVector.add(tooth.neck, AutoMovieGeometrySolidVector.scale(crown.axis, above)),
            AutoMovieGeometrySolidVector.add(
              AutoMovieGeometrySolidVector.scale(crown.u, a),
              AutoMovieGeometrySolidVector.scale(crown.v, b),
            ),
          );
          front = Math.max(front, p[0]);
          assert.ok(envelope(p[0]) >= Math.abs(p[2]) + 2 - 1e-9, `${tooth.name} stands inside the grown arch`);
        }
      }
    }
    assert.equal(envelope(front + 2.5), 0);
  });

  const sac: ReturnType<typeof humanOralSac> = humanOralSac(mouth, PARAMS);
  const real: IAutoMovieConstructionRealization.IRealization = AutoMovieGeometryConstruction.realize(
    { name: sac.part.name, root: { type: "source", name: sac.part.name, source: sac.part.name } },
    { chord: 0.0002, sources: new Map([[sac.part.name, sac.part]]) },
  );
  // Use one index over the unchanged lining in metres for every crown and
  // roof probe. The smallest positive travel excludes hits at the origin.
  const lining: IAutoMovieDetailedMeshRayCaster = AutoMovieCoreGeometry.createMeshRayCaster({
    positions: real.mesh.positions,
    indices: real.mesh.indices,
    normals: null, uvs: null, skin: null,
  });
  function metres(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [p[0] / 1000, p[1] / 1000, p[2] / 1000];
  }

  test("realizes one closed lining that holds every crown", (): void => {
    assert.ok(sac.back < sac.front);
    assert.deepEqual(real.diagnostics, []);
    // A point is inside a closed surface when a ray from it crosses the surface an odd number of times.
    function inside(p: AutoMovieVector3Tuple): boolean {
      return lining.allHits(metres(p), [0.31, 0.83, 0.47], Infinity, Number.MIN_VALUE).length % 2 === 1;
    }
    for (const tooth of mouth.teeth) {
      const crown: ReturnType<typeof humanToothCrownSections> = humanToothCrownSections(tooth);
      const r: number = (1 + crown.shoulder) / 2;
      for (const [above, half, labial, lingual] of crown.held)
        for (const [a, b] of [[half, 0], [-half, 0], [0, labial], [0, -lingual], [r * half, r * labial], [-r * half, r * labial]] as const) {
          const p: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
            AutoMovieGeometrySolidVector.add(tooth.neck, AutoMovieGeometrySolidVector.scale(crown.axis, above)),
            AutoMovieGeometrySolidVector.add(
              AutoMovieGeometrySolidVector.scale(crown.u, a),
              AutoMovieGeometrySolidVector.scale(crown.v, b),
            ),
          );
          assert.ok(inside(p), `${tooth.name} lies within the lining at ${p.map((x: number): string => x.toFixed(1)).join(",")}`);
        }
    }
  });

  test("rests the roof on the upper gum", (): void => {
    // The palate and the cheek meet the alveolar process at its gum, so above each upper molar's and premolar's neck the
    // lining stands within the gum's height and a mucosa, on the buccal side and the palatal; the palate falls on to the
    // central incisors' palatal gum too.
    for (const tooth of mouth.teeth.filter((t: IAutoMovieHumanToothPlacement): boolean => t.jaw === "upper"
      && (t.crown.kind === "molar" || t.crown.kind === "premolar" || t.name.endsWith(".centralIncisor")))) {
      const plan: number = Math.hypot(tooth.out[0], tooth.out[2]);
      for (const sign of tooth.crown.kind === "incisor" ? [-1] : [1, -1]) {
        const reach: number = (sign * tooth.crown.depth) / 2;
        const p: AutoMovieVector3Tuple = [
          tooth.neck[0] + (tooth.out[0] / plan) * reach,
          tooth.neck[1],
          tooth.neck[2] + (tooth.out[2] / plan) * reach,
        ];
        const nearest: number | null = lining.nearest(metres(p), [0, 1, 0], Infinity, Number.MIN_VALUE);
        assert.ok(nearest !== null, `${tooth.name} has no roof above its neck`);
        const above: number = nearest * 1000;
        assert.ok(
          above <= HUMAN_MOUTH_PRIOR_GINGIVA + HUMAN_MOUTH_PRIOR_MUCOSA,
          `${tooth.name}'s ${sign > 0 ? "buccal" : "palatal"} neck lies ${above.toFixed(2)} mm under the lining`,
        );
      }
    }
  });

  test("forms an upper convex hull over the cavity-to-dome cheek width knots without shrinking inside the arch", (): void => {
    const knots: typeof sac.part.front.positive.knots = sac.part.front.positive.knots;
    // The pharyngeal rounded end precedes the cavity's first section (`sac.back`).
    // From the last rounded-end knot through the front pole, consecutive slopes
    // must be strictly decreasing (Andrew's monotone chain upper convex hull).
    const startIdx: number = knots.findIndex((k: (typeof knots)[number]): boolean => k.station >= sac.back - 1e-6);
    assert.ok(startIdx >= 1, `expected cavity start index >= 1, got ${startIdx}`);
    const hull: typeof knots = knots.slice(startIdx - 1);
    assert.ok(hull.length >= 3);
    for (let i: number = 1; i + 1 < hull.length; ++i) {
      const a: (typeof knots)[number] = hull[i - 1]!;
      const b: (typeof knots)[number] = hull[i]!;
      const c: (typeof knots)[number] = hull[i + 1]!;
      const cross: number =
        (b.station - a.station) * (c.value - b.value) -
        (b.value - a.value) * (c.station - b.station);
      assert.ok(
        cross < 1e-9,
        `concave width knot at station ${b.station.toFixed(2)} mm (cross=${cross.toExponential(3)})`,
      );
    }
  });
});
