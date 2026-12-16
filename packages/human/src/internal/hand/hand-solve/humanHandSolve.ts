import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandSkinTargets,
  IAutoMovieHumanHandSolve,
  IAutoMovieHumanHandWrist,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { humanHandFingersDigitsOf } from "../../digit/hand-fingers/humanHandFingersDigitsOf";
import type { IHumanHandTerminals } from "../hand-construction/IHumanHandTerminals";
import { humanHandJointsJointsOf } from "../hand-joints/humanHandJointsJointsOf";
import { humanHandMapHandPoint } from "../hand-map/humanHandMapHandPoint";
import { humanHandVectorHull } from "../hand-vector/humanHandVectorHull";

/**
 * Solve the hand's scales and the wrist's circle at their measurement sites
 * (ANSUR II and ISO 7250-1 definitions), in rounds: each scale moves by its
 * measure's ratio to its input, and the measures barely couple.
 *
 * @param targets What the knuckle section read on the chains must measure
 *   for the meshed skin to measure the breadth and the hand tape (see
 *   {@link skinTargets}); absent, the inputs themselves.
 * @param diagnostics The list a round records into when the knuckle plane
 *   misses the palm; the scales then keep their value for that round.
 */
export function humanHandSolve<A extends IAutoMovieHumanHandWrist>(
  hand: IAutoMovieHumanHandForm,
  given: IAutoMovieHumanHandMeasures,
  circumference: number,
  wristTape: number,
  makeArm: IAutoMovieHumanHandSolve.SolveMakeArm<A>,
  targets?: IAutoMovieHumanHandSkinTargets.ISkinTargetsResult,
  diagnostics?: IAutoMovieLoftContract.IDiagnostic[],
  terminals?: IHumanHandTerminals,
): IAutoMovieHumanHandSolve.ISolved<A> {
  const widest: number = Math.max(
    ...hand.palmRings.map(
      (r: readonly Vec3[]): number =>
        Math.max(...r.map((q: Vec3): number => q[1])) -
        Math.min(...r.map((q: Vec3): number => q[1])),
    ),
  );
  const girth0: number = Math.max(
    ...hand.palmRings.map((r: readonly Vec3[]): number =>
      humanHandVectorHull(
        r.map((q: Vec3): [number, number] => [q[1], q[2]]),
      ),
    ),
  );
  const webs: Vec3[] = hand.crests.slice(0, 2);
  const span: number =
    Math.max(...webs.map((c: Vec3): number => c[0])) - hand.creaseCentre[0];
  const measures: IAutoMovieHumanHandScales = {
    ...given,
    along: (given.palm - HUMAN_ARM_BONES_STYLION_WRIST) / span,
    across: given.breadth / widest,
    through: circumference / girth0,
    wrist: 1,
  };
  let law: A = makeArm(measures);
  let joints: IAutoMovieHumanHandJoints = humanHandJointsJointsOf(
    hand,
    measures,
    law,
  );
  for (let round: number = 0; round < SOLVE_ROUNDS; round++) {
    function map(q: readonly [number, number, number]): Vec3 {
      return humanHandMapHandPoint(q, measures, law.wrist);
    }
    const axis: Vec3 = AutoMovieCoreVector3.normalizeTuple(
      AutoMovieCoreSolidVector.sub(joints.mcps[2]!, law.crease),
    );
    const stylion: Vec3 = AutoMovieCoreSolidVector.sub(
      law.crease,
      AutoMovieCoreSolidVector.scale(axis, HUMAN_ARM_BONES_STYLION_WRIST),
    );
    const palm: number = Math.max(
      ...webs.map((c: Vec3): number =>
        AutoMovieCoreSolidVector.dot(
          AutoMovieCoreSolidVector.sub(map(c), stylion),
          axis,
        ),
      ),
    );
    const section: ISolveSection | null = knuckleSection(
      hand,
      map,
      law.crease,
      joints.mcps,
      humanHandFingersDigitsOf(hand, measures, law, joints, terminals).slice(1),
    );
    // The tube's sections face the shoulder, as its walk rises.
    const fore: Vec3 = AutoMovieCoreVector3.normalizeTuple(
      AutoMovieCoreSolidVector.sub(law.crease, law.elbow),
    );
    const wrist: number = law.girth(
      AutoMovieCoreSolidVector.sub(
        law.crease,
        AutoMovieCoreSolidVector.scale(fore, HUMAN_ARM_BONES_STYLION_WRIST),
      ),
      AutoMovieCoreSolidVector.scale(fore, -1),
    );
    measures.along *=
      (given.palm - HUMAN_ARM_BONES_STYLION_WRIST) /
      (palm - HUMAN_ARM_BONES_STYLION_WRIST);

    // A knuckle plane that misses the palm leaves the breadth and girth
    // scales where they stand, the inputs' first reading, and is recorded.
    if (section === null)
      diagnostics?.push({
        producer: "hand",
        level: SOLVE_LEVEL,
        contract: "the knuckles' plane crosses the palm's rings",
        detail: `fewer than three crossings in round ${round}; breadth and girth scales kept at ${measures.across.toFixed(4)} and ${measures.through.toFixed(4)}`,
      });
    else {
      measures.across *=
        (targets?.breadth ?? given.breadth) / section.breadth;
      measures.through *= (targets?.girth ?? circumference) / section.girth;
    }
    measures.wrist *= wristTape / wrist;
    law = makeArm(measures);
    joints = humanHandJointsJointsOf(hand, measures, law);
  }
  return { measures, law, joints };
}

/**
 * Rounds of the hand's and wrist's solve: each scale moves by its measure's
 * ratio to its input, and the measures barely couple, so each round shrinks
 * every miss severalfold.
 */
const SOLVE_ROUNDS: number = 5;

/**
 * The solve's construction level: the hand's landmarks and scales (`construction-levels.md`, level 1).
 */
const SOLVE_LEVEL: number = 1;

/**
 * The palm's section through knuckles II and V as ANSUR II measures the
 * hand's breadth and circumference: the plane through the knuckles'
 * midpoint that holds the line from II to V and stands square to the hand's
 * axis from the wrist to knuckle III. The breadth is the section's extent
 * along that line, the circumference its hull's perimeter, the thumb's
 * chains left out.
 *
 * The skin in that plane is the palm's and, at the borders where the palm's
 * last ring stops short of the knuckles, the webs' columns that run from it
 * to the fingers' first sections; those columns descend along the hand, so
 * the fingers' first sections, carried into the plane along its normal,
 * stand for them. Read on the palm alone, the index finger's root stood
 * 5 mm radial of the section the breadth was solved on.
 * Parameter crease: Centre of the hand's section at the wrist crease.
 * Parameter fingers: The four fingers on their bones.
 */
function knuckleSection(
  shape: IAutoMovieHumanHandForm,
  map: (q: readonly [number, number, number]) => Vec3,
  crease: Vec3,
  mcps: readonly Vec3[],
  fingers: readonly IAutoMovieHumanHandFinger[],
): IKnuckleSectionResult | null {
  const middle: Vec3 = AutoMovieCoreSolidVector.scale(
    AutoMovieCoreSolidVector.add(mcps[1]!, mcps[4]!),
    0.5,
  );
  const axis: Vec3 = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(mcps[2]!, crease),
  );
  const line: Vec3 = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(mcps[4]!, mcps[1]!),
  );
  const normal: Vec3 = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(
      axis,
      AutoMovieCoreSolidVector.scale(
        line,
        AutoMovieCoreSolidVector.dot(axis, line),
      ),
    ),
  );
  const other: Vec3 = AutoMovieCoreSolidVector.cross(normal, line);
  const rings: Vec3[][] = shape.palmRings.map((ring: readonly Vec3[]): Vec3[] =>
    ring.map((q: Vec3): Vec3 => map(q)),
  );
  const count: number = Math.min(
    ...rings.map((ring: Vec3[]): number => ring.length),
  );
  const points: [number, number][] = [];
  for (let j: number = 0; j < count; j++)
    for (let k: number = 1; k < rings.length; k++) {
      const p: Vec3 = rings[k - 1]![j]!;
      const q: Vec3 = rings[k]![j]!;
      const fp: number = AutoMovieCoreSolidVector.dot(
        AutoMovieCoreSolidVector.sub(p, middle),
        normal,
      );
      const fq: number = AutoMovieCoreSolidVector.dot(
        AutoMovieCoreSolidVector.sub(q, middle),
        normal,
      );
      if (fp === fq || fp * fq > 0) continue;
      const x: Vec3 = AutoMovieCoreSolidVector.sub(
        AutoMovieCoreSolidVector.add(
          p,
          AutoMovieCoreSolidVector.scale(
            AutoMovieCoreSolidVector.sub(q, p),
            fp / (fp - fq),
          ),
        ),
        middle,
      );
      points.push([
        AutoMovieCoreSolidVector.dot(x, line),
        AutoMovieCoreSolidVector.dot(x, other),
      ]);
    }
  if (points.length < 3) return null;
  // The border fingers' roots, the index's and the little finger's: each
  // one's outermost point across the hand, where the web's columns carry
  // the border out to it.
  for (const [f, outward] of [
    [fingers[0]!, -1],
    [fingers[3]!, 1],
  ] as const) {
    const flat: [number, number][] = f
      .ring(f.first)
      .map((p: Vec3): [number, number] => {
        const x: Vec3 = AutoMovieCoreSolidVector.sub(p, middle);
        return [
          AutoMovieCoreSolidVector.dot(x, line),
          AutoMovieCoreSolidVector.dot(x, other),
        ];
      });
    points.push(
      flat.reduce(
        (a: [number, number], b: [number, number]): [number, number] =>
          b[0] * outward > a[0] * outward ? b : a,
      ),
    );
  }
  const along: number[] = points.map((p: [number, number]): number => p[0]);
  return {
    breadth: Math.max(...along) - Math.min(...along),
    girth: humanHandVectorHull(points),
  };
}

interface ISolveSection {
  breadth: number;
  girth: number;
}

interface IKnuckleSectionResult {
  breadth: number;
  girth: number;
}

type Vec3 = AutoMovieVector3Tuple;
