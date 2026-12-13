import assert from "node:assert/strict";
import {
  AutoMovieEngineLoftViewRead,
  AutoMovieEngineLoftViewSource,
  AutoMovieEngineSolidVector as Vector,
  AutoMovieEngineViewSection,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanToothPlacement,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieQuarters,
  IAutoMovieResult,
  IAutoMovieViewPart,
  IAutoMovieViewSection,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { humanMouthCreate } from "../mouth/humanMouthCreate";
import { HUMAN_CROWN_SAMPLES } from "../mouth-construction/HUMAN_CROWN_SAMPLES";
import type { IHumanToothCrownSections } from "../mouth-construction/IHumanToothCrownSections";
import { humanToothCrown } from "../mouth-construction/humanToothCrown";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { humanMouthArchContact } from "./humanMouthArchContact";
import { humanToothCrownSections } from "../mouth-construction/humanToothCrownSections";

/** A generic adult head's mouth inputs, millimetres, the stomion at height 0 and the face's front near x = 90. */
function inputs(): IAutoMovieHumanMouthConstruction.IInputs {
  return {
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
}

/** The centre of the crown's section at its contacts' height, in plan `[x, z]`. */
function centre(tooth: IAutoMovieHumanToothPlacement): [number, number] {
  const at: AutoMovieVector3Tuple = Vector.combine([[1, tooth.neck], [humanMouthArchContact(tooth.crown), tooth.axis]]);
  return [at[0]!, at[2]!];
}

/**
 * The plane two neighbours share, in plan: through the meeting of the lines
 * along their mesiodistal directions through their contacts' sections, normal
 * to the mean of those directions, oriented from `a` toward `b`. The central
 * incisors' is the midline's.
 */
function plane(
  a: IAutoMovieHumanToothPlacement,
  b: IAutoMovieHumanToothPlacement,
): { normal: [number, number]; offset: number } {
  if (a.name.endsWith(".centralIncisor") && b.name.endsWith(".centralIncisor"))
    return { normal: [0, Math.sign(centre(b)[1] - centre(a)[1])], offset: 0 };
  const p: [number, number] = centre(a);
  const q: [number, number] = centre(b);
  const da: [number, number] = [a.along[0], a.along[2]];
  const db: [number, number] = [b.along[0], b.along[2]];
  const s: number = ((q[0] - p[0]) * db[1] - (q[1] - p[1]) * db[0]) / (da[0] * db[1] - da[1] * db[0]);
  const meet: [number, number] = [p[0] + s * da[0], p[1] + s * da[1]];
  const length: number = Math.hypot(da[0] + db[0], da[1] + db[1]);
  const normal: [number, number] = [(da[0] + db[0]) / length, (da[1] + db[1]) / length];
  return { normal, offset: meet[0] * normal[0] + meet[1] * normal[1] };
}

/**
 * The farthest reach of the crown's section at its contacts' height along a
 * plan direction: the best of 4096 ring phases, refined by golden sections
 * within a phase step either side.
 */
function reach(tooth: IAutoMovieHumanToothPlacement, direction: [number, number]): number {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const prepared: IAutoMovieLoftViewSource.IResult | null = AutoMovieEngineLoftViewSource.create(
    humanToothCrown(tooth, crown, 1),
  );
  assert.ok(prepared?.source, `${tooth.name} has no loft source`);
  const station: number = HUMAN_MOUTH_PRIOR_GINGIVA / 2 + humanMouthArchContact(tooth.crown);
  const sample: IAutoMovieResult<IAutoMovieLoftViewRead.IValues> = AutoMovieEngineLoftViewRead.values(
    prepared.source,
    station,
  );
  assert.ok(sample.success);
  const section: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.bare(
    { extents: sample.value.extents as IAutoMovieQuarters<number> },
    sample.value.shoulders as IAutoMovieQuarters<number>,
  );
  const at: AutoMovieVector3Tuple = Vector.combine([[1, tooth.neck], [humanMouthArchContact(tooth.crown), crown.axis]]);
  function along(angle: number): number {
    const [radius] = AutoMovieEngineViewSection.radius(section, angle);
    const p: AutoMovieVector3Tuple = Vector.combine([
      [1, at],
      [radius * Math.cos(angle), crown.u],
      [radius * Math.sin(angle), crown.v],
    ]);
    return p[0]! * direction[0] + p[2]! * direction[1];
  }
  const count: number = 4096;
  const step: number = (2 * Math.PI) / count;
  let best: number = 0;
  for (let k: number = 1; k < count; ++k) if (along(k * step) > along(best * step)) best = k;
  let [lo, hi] = [(best - 1) * step, (best + 1) * step];
  const ratio: number = (Math.sqrt(5) - 1) / 2;
  for (let i: number = 0; i < 80; ++i) {
    const m1: number = hi - ratio * (hi - lo);
    const m2: number = lo + ratio * (hi - lo);
    if (along(m1) < along(m2)) lo = m1;
    else hi = m2;
  }
  return along((lo + hi) / 2);
}

/**
 * Points of the crown's continuous loft: every interior sixteenth of its
 * declared station steps, each read at the crown's ring phases.
 */
function surface(tooth: IAutoMovieHumanToothPlacement): AutoMovieVector3Tuple[] {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const part: IAutoMovieViewPart = humanToothCrown(tooth, crown, 1);
  const prepared: IAutoMovieLoftViewSource.IResult | null = AutoMovieEngineLoftViewSource.create(part);
  assert.ok(prepared?.source, `${tooth.name} has no loft source`);
  const origin: AutoMovieVector3Tuple = Vector.combine([
    [1, tooth.neck],
    [-HUMAN_MOUTH_PRIOR_GINGIVA / 2, crown.axis],
  ]);
  const height: number = part.stations.at(-1)!;
  const n: number = 16 * (part.stations.length - 1);
  const points: AutoMovieVector3Tuple[] = [];
  for (let j: number = 1; j < n; ++j) {
    const station: number = (j * height) / n;
    const sample: IAutoMovieResult<IAutoMovieLoftViewRead.IValues> =
      AutoMovieEngineLoftViewRead.values(prepared.source, station);
    assert.ok(sample.success);
    const section: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.bare(
      { extents: sample.value.extents as IAutoMovieQuarters<number> },
      sample.value.shoulders as IAutoMovieQuarters<number>,
    );
    for (let k: number = 0; k < HUMAN_CROWN_SAMPLES; ++k) {
      const angle: number = (2 * Math.PI * k) / HUMAN_CROWN_SAMPLES;
      const [radius] = AutoMovieEngineViewSection.radius(section, angle);
      points.push(
        Vector.combine([
          [1, origin],
          [station, crown.axis],
          [radius * Math.cos(angle), crown.u],
          [radius * Math.sin(angle), crown.v],
        ]),
      );
    }
  }
  return points;
}

/** Each jaw's quadrants, crowns from the midline back, both sides. */
function quadrants(teeth: readonly IAutoMovieHumanToothPlacement[]): IAutoMovieHumanToothPlacement[][] {
  return ["upper", "lower"].flatMap((jaw: string): IAutoMovieHumanToothPlacement[][] =>
    ["right", "left"].map((side: string): IAutoMovieHumanToothPlacement[] =>
      teeth.filter((tooth: IAutoMovieHumanToothPlacement): boolean => tooth.name.startsWith(`${jaw}.${side}.`)),
    ),
  );
}

describe("humanMouthArchPlace", (): void => {
  const teeth: IAutoMovieHumanToothPlacement[] = humanMouthCreate(inputs()).mouth.teeth;

  // Neighbours share the plane through their contact normal to the arch, and
  // each crown's contacts' section stands half the closed film off the
  // nearer of its planes, so neighbours touch through the film.
  test("stands each crown's contacts' section half the closed film off the nearer plane it shares with a neighbour", (): void => {
    for (const quadrant of quadrants(teeth)) {
      assert.equal(quadrant.length, 7);
      const jaw: string = quadrant[0]!.jaw;
      const mirror: IAutoMovieHumanToothPlacement = teeth.find(
        (t: IAutoMovieHumanToothPlacement): boolean =>
          t.name.startsWith(`${jaw}.`) && t.name.endsWith(".centralIncisor") && t !== quadrant[0],
      )!;
      quadrant.forEach((tooth: IAutoMovieHumanToothPlacement, i: number): void => {
        const slacks: number[] = [];
        const mesial: { normal: [number, number]; offset: number } = plane(i === 0 ? mirror : quadrant[i - 1]!, tooth);
        slacks.push(-mesial.offset - reach(tooth, [-mesial.normal[0], -mesial.normal[1]]));
        if (i + 1 < quadrant.length) {
          const distal: { normal: [number, number]; offset: number } = plane(tooth, quadrant[i + 1]!);
          slacks.push(distal.offset - reach(tooth, distal.normal));
        }
        const nearest: number = Math.min(...slacks);
        assert.ok(
          Math.abs(nearest - HUMAN_MOUTH_CLOSED / 2) <= 1e-9,
          `${tooth.name} stands ${nearest} mm off its nearer plane`,
        );
      });
    }
  });

  // Two convex crowns that keep to their own sides of one plane cannot
  // cross: the plane they share through their contact, normal to the arch.
  test("keeps each pair of neighbours' whole lofts on their own sides of the plane between them", (): void => {
    const lofts: Map<IAutoMovieHumanToothPlacement, AutoMovieVector3Tuple[]> = new Map(
      teeth.map((tooth: IAutoMovieHumanToothPlacement): [IAutoMovieHumanToothPlacement, AutoMovieVector3Tuple[]] => [
        tooth,
        surface(tooth),
      ]),
    );
    const worst: string[] = [];
    function check(a: IAutoMovieHumanToothPlacement, b: IAutoMovieHumanToothPlacement): void {
      const { normal, offset } = plane(a, b);
      const into: number = Math.max(
        ...lofts.get(a)!.map((p: AutoMovieVector3Tuple): number => p[0] * normal[0] + p[2] * normal[1] - offset),
        ...lofts.get(b)!.map((p: AutoMovieVector3Tuple): number => offset - (p[0] * normal[0] + p[2] * normal[1])),
      );
      if (into > 0) worst.push(`${a.name}|${b.name} ${into.toFixed(6)} mm`);
    }
    for (const quadrant of quadrants(teeth))
      for (let i: number = 0; i + 1 < quadrant.length; ++i) check(quadrant[i]!, quadrant[i + 1]!);
    for (const jaw of ["upper", "lower"])
      check(
        teeth.find((t) => t.name === `${jaw}.left.centralIncisor`)!,
        teeth.find((t) => t.name === `${jaw}.right.centralIncisor`)!,
      );
    assert.deepEqual(worst, []);
  });
});
