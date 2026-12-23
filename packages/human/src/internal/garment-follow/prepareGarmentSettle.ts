import type { IGarmentTouch } from "./IGarmentTouch";

/** Rounds of the settling. */
const ROUNDS: number = 240;

/** Rounds between two looks at the surfaces below. */
const LOOK: number = 12;

/** Rounds at the end that also keep the middles of edges and faces clear. */
const FINISH: number = 3;

/** Share of an edge's error that one round takes back when it is too long, and when it is too short: woven cloth folds before it presses together. */
const [PULL, PRESS]: readonly [number, number] = [1, 0.3];

/** Share by which two faces return to the angle that they had. */
const FOLD: number = 0.1;

/** Guess at how fast the plain rounds converge, for the weights of the momentum. */
const PACE: number = 0.95;

/** Plain rounds before the momentum sets in. */
const WARM: number = 5;

/** Way in metres that a round surface may rise between the samples of the cloth over it. */
const RISE: number = 0.001;

/** Greatest distance in metres at which a surface is watched. */
const WATCH: number = 0.02;

/** Greatest distance in metres of the garment below that a point lies on. */
const LAYER: number = 0.06;

/** Distance in metres from its own skin at which a point may meet another limb. */
const ASIDE: number = 0.004;

/**
 * Let a cloth give after the skin has carried it into a pose: its edges return
 * to their length, and it leaves whatever it was carried through.
 *
 * The carried cloth stretches where the skin parts and gathers where it folds.
 * Every edge is brought back to its neutral length, one after another in every
 * round, and every point is pushed out to its distance from the face of the
 * skin that it belongs to. Momentum between the rounds spares most of them. In
 * the end the middles of the edges and faces are pushed out as well, because a
 * round limb rises between three points that all lie clear of it. A pose
 * depends on no pose before it.
 *
 * @reference M. Mueller et al., Position based dynamics, J. Vis. Commun. Image
 *   Represent. 18(2), 2007, 109-118: distance constraints solved in turn, and
 *   contact with planes that are looked up between the rounds.
 * @reference H. Wang, A Chebyshev semi-iterative approach for accelerating
 *   projective and position-based dynamics, ACM Trans. Graph. 34(6), 2015: the
 *   weights of the momentum. The other values are chosen here.
 *
 * @param props.chart Particles of the cloth on the neutral skin.
 * @param props.indices Particle triples of its faces.
 * @param props.ties Pairs of particles that a button or a stitch holds together.
 * @param props.under The surfaces below in their neutral pose: the skin, which
 *   is `solid`, and then every garment beneath.
 * @returns Settles the carried particles in place, with every surface already
 *   in its pose.
 */
export function prepareGarmentSettle(props: {
  readonly chart: Float64Array;
  readonly indices: ArrayLike<number>;
  readonly ties: readonly (readonly [number, number])[];
  readonly under: readonly { readonly touch: IGarmentTouch; readonly gap: number; readonly solid: boolean }[];
}): (positions: Float64Array) => void {
  const { chart, indices } = props;
  const count: number = chart.length / 3;
  const { edges, folds } = pairParticles(indices, count);
  const seams: number = edges.length / 2;
  const sides: Uint32Array = Uint32Array.from([...edges, ...props.ties.flat()]);
  const bends: Uint32Array = Uint32Array.from(folds);
  const [lengths, spans] = [measurePairs(chart, sides), measurePairs(chart, bends)];

  // A sample is a particle, the middle of an edge or the middle of a face.
  const total: number = count + seams + indices.length / 3;
  const samples: Uint32Array = new Uint32Array(3 * total);
  for (let i: number = 0; i < count; ++i) samples[3 * i] = i;
  for (let i: number = 0; i < seams; ++i) samples.set([edges[2 * i]!, edges[2 * i + 1]!], 3 * (count + i));
  samples.set(indices, 3 * (count + seams));
  const partsOf = (i: number): number => i < count ? 1 : i < count + seams ? 2 : 3;
  const spot: Float64Array = new Float64Array(3);
  const place: Float64Array = new Float64Array(6);

  const under = props.under.map(({ touch, gap, solid }) => {
    const own: Int32Array = new Int32Array(total).fill(-1);
    const gaps: Float64Array = new Float64Array(total);
    for (let i: number = 0; i < total; ++i) {
      locate(chart, i);
      const face: number = touch.own(spot[0]!, spot[1]!, spot[2]!);
      const room: number = touch.near(face, spot[0]!, spot[1]!, spot[2]!, place);
      if (room === Infinity || (!solid && !(room > 0 && room < LAYER))) continue;
      own[i] = face;
      // A cloth that is worn closer stays as close, by the plane that it is pushed off.
      gaps[i] = Math.min(gap + RISE, (spot[0]! - place[0]!) * place[3]! +
        (spot[1]! - place[1]!) * place[4]! + (spot[2]! - place[2]!) * place[5]!);
    }
    return { touch, solid, own, gaps, planes: new Float64Array(4 * total), on: new Uint8Array(total) };
  });
  // `seen` and `clear`: where a sample was looked at last, and how far it may
  // move from there before any skin can come within its gap.
  const aside = {
    planes: new Float64Array(4 * total), on: new Uint8Array(total),
    seen: new Float64Array(3 * total), clear: new Float64Array(total),
  };
  const reach: number = props.under[0]?.gap ?? 0;
  return settle;

  function settle(positions: Float64Array): void {
    const [last, before]: [Float64Array, Float64Array] = [positions.slice(), positions.slice()];
    let weight: number = 1;
    aside.clear.fill(-1);
    for (let round: number = 0; round < ROUNDS; ++round) {
      if (round % LOOK === 0) look(positions, count);
      draw(positions, sides, lengths, PULL, PRESS);
      draw(positions, bends, spans, FOLD, FOLD);
      push(positions, count);
      weight = round < WARM ? 1 : round === WARM ? 2 / (2 - PACE ** 2) : 4 / (4 - PACE ** 2 * weight);
      for (let i: number = 0; i < positions.length; ++i) {
        if (round >= WARM) positions[i] = before[i]! + weight * (positions[i]! - before[i]!);
        before[i] = last[i]!;
        last[i] = positions[i]!;
      }
    }
    for (let round: number = 0; round < FINISH; ++round) {
      look(positions, total);
      for (let i: number = 0; i < 4; ++i) {
        if (round + 1 < FINISH) draw(positions, sides, lengths, PULL, PRESS);
        push(positions, total);
      }
    }
  }

  /** Read the plane of every surface that a sample may touch. */
  function look(positions: Float64Array, end: number): void {
    aside.on.fill(0);
    for (const { touch, solid, own, planes, on } of under)
      for (let i: number = 0; i < end; ++i) {
        on[i] = 0;
        if (own[i]! < 0) continue;
        locate(positions, i);
        const [x, y, z] = [spot[0]!, spot[1]!, spot[2]!];
        const distance: number = touch.near(own[i]!, x, y, z, place);
        if (distance < WATCH) {
          on[i] = 1;
          keep(planes, i);
        }
        if (!solid || distance < ASIDE) continue;
        const [u, v, w] = [place[0]!, place[1]!, place[2]!];
        // Another limb may come nearer than the skin that the point belongs to.
        const { seen, clear } = aside;
        if (Math.hypot(x - seen[3 * i]!, y - seen[3 * i + 1]!, z - seen[3 * i + 2]!) < clear[i]!) continue;
        const nearest: number = Math.min(touch.any(x, y, z, WATCH, place), WATCH);
        seen.set(spot, 3 * i);
        clear[i] = nearest - 2 * reach;
        if (clear[i]! >= 0) continue;
        if (Math.hypot(place[0]! - u, place[1]! - v, place[2]! - w) <= ASIDE) continue;
        aside.on[i] = 1;
        keep(aside.planes, i);
      }
  }

  function keep(planes: Float64Array, i: number): void {
    for (let axis: number = 0; axis < 3; ++axis) planes[4 * i + axis] = place[3 + axis]!;
    planes[4 * i + 3] = place[0]! * place[3]! + place[1]! * place[4]! + place[2]! * place[5]!;
  }

  /** Push the samples off other limbs, then off their own skin and the garments below, which have the last word. */
  function push(positions: Float64Array, end: number): void {
    for (let i: number = 0; i < end; ++i) if (aside.on[i]) lift(positions, aside.planes, i, reach);
    for (const { planes, on, gaps } of under)
      for (let i: number = 0; i < end; ++i) if (on[i]) lift(positions, planes, i, gaps[i]!);
  }

  function lift(positions: Float64Array, planes: Float64Array, i: number, gap: number): void {
    locate(positions, i);
    const at: number = 4 * i;
    const short: number = gap + planes[at + 3]! -
      (planes[at]! * spot[0]! + planes[at + 1]! * spot[1]! + planes[at + 2]! * spot[2]!);
    if (short <= 0) return;
    for (let part: number = partsOf(i) - 1; part >= 0; --part)
      for (let axis: number = 0; axis < 3; ++axis)
        positions[3 * samples[3 * i + part]! + axis]! += short * planes[at + axis]!;
  }

  function locate(positions: ArrayLike<number>, i: number): void {
    const parts: number = partsOf(i);
    for (let axis: number = 0; axis < 3; ++axis) {
      let sum: number = 0;
      for (let part: number = 0; part < parts; ++part) sum += positions[3 * samples[3 * i + part]! + axis]!;
      spot[axis] = sum / parts;
    }
  }
}

/** Bring every pair back towards its length. */
function draw(
  positions: Float64Array, pairs: Uint32Array, lengths: Float64Array, pull: number, press: number,
): void {
  for (let i: number = 0; i < lengths.length; ++i) {
    const [a, b] = [3 * pairs[2 * i]!, 3 * pairs[2 * i + 1]!];
    const [x, y, z] = [positions[b]! - positions[a]!, positions[b + 1]! - positions[a + 1]!, positions[b + 2]! - positions[a + 2]!];
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (length === 0) continue;
    const move: number = (length > lengths[i]! ? pull : press) * (length - lengths[i]!) / (2 * length);
    positions[a]! += move * x;
    positions[a + 1]! += move * y;
    positions[a + 2]! += move * z;
    positions[b]! -= move * x;
    positions[b + 1]! -= move * y;
    positions[b + 2]! -= move * z;
  }
}

function measurePairs(chart: Float64Array, pairs: Uint32Array): Float64Array {
  return Float64Array.from({ length: pairs.length / 2 }, (_, i) => {
    const [a, b] = [3 * pairs[2 * i]!, 3 * pairs[2 * i + 1]!];
    return Math.sqrt((chart[a]! - chart[b]!) ** 2 + (chart[a + 1]! - chart[b + 1]!) ** 2 + (chart[a + 2]! - chart[b + 2]!) ** 2);
  });
}

/** Pair the particles along every edge, and those across it on its two faces. */
function pairParticles(indices: ArrayLike<number>, count: number): { edges: number[]; folds: number[] } {
  const [edges, folds]: [number[], number[]] = [[], []];
  const across: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const base: number = i - i % 3;
    const [a, b, c] = [indices[i]!, indices[base + (i + 1) % 3]!, indices[base + (i + 2) % 3]!];
    const side: number = Math.min(a, b) * count + Math.max(a, b);
    const other: number | undefined = across.get(side);
    if (other === undefined) {
      across.set(side, c);
      edges.push(a, b);
    } else if (other !== c) folds.push(c, other);
  }
  return { edges, folds };
}
