import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanFace,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import { readHumanGain } from "../skin-rig/readHumanGain";
import type { IHumanLidRig } from "./IHumanLidRig";
import { listHumanLidShares } from "./listHumanLidShares";
import { prepareHumanGlobeRadius } from "./prepareHumanGlobeRadius";

/**
 * Derive each eye's lid helpers, their channel rows and the lids' shares of
 * the skin.
 *
 * Each lid turns about its globe centre on the eye's clinical axes, so a lid
 * vertex keeps its distance from the centre as the lid closes over the globe.
 * The margins are read on the skin column by column across the fissure, a
 * column being the lid vertices in one millimetre of the eye's lateral axis:
 * the upper margin is the column's lowest upper-lid vertex near the globe
 * and the lower margin its highest lower-lid one, by their angle about the
 * flexion axis seen from the centre. Where a physical aperture is present,
 * its two posterior edges determine their order and the contact angle over
 * the pupil. The carried columns supply that angle on a point cloud and for
 * edges that do not cross the pupil.
 *
 * The given shares say how much of each lid a vertex is. A column's margin
 * takes the column's fissure over the contact, so every column's margins meet
 * as the lids' closing turns reach the contact, and the band behind it its
 * given share over the margin's. The ways of the lids in
 * `HUMAN_FACE_MOTIONS` count from this eye's own contact, so the blink closes the
 * margins exactly at one on every head. A person's own strength of a channel
 * scales its way.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the meeting of a line and
 * a plane
 * @param input The rest skin, the carried lid shares and each eye's bone, rest,
 *   centre and globe.
 * @param notes Takes an entry for each eye whose lids close by the columns or
 *   stay at rest because of their shape.
 * @returns Helpers for each eye with both lids bound near its globe, or
 *   `null` if no eye has both bindings.
 */
export function deriveHumanLidRig(input: {
  positions: ArrayLike<number>;
  margins?: ReadonlyMap<number, [number[], number[]]>;
  influence?: Map<number, number>;
  gains?: IAutoMovieHumanFace["gains"];
  upper: Float64Array;
  lower: Float64Array;
  eyes: readonly {
    bone: "leftEye" | "rightEye";
    rest: IAutoMovieTransform;
    centre: readonly [number, number, number];
    globe: ArrayLike<number>;
  }[];
}, notes: IAutoMovieConstructionDiagnostic[] = []): IHumanLidRig | null {
  const vertexCount: number = input.positions.length / 3;
  const upperShare: Float64Array = new Float64Array(vertexCount);
  const lowerShare: Float64Array = new Float64Array(vertexCount);
  const helpers: IHumanHelper[] = [];
  const expressionJoints: IHumanChannelMotion[] = [];
  const sides: IHumanLidRig.ISide[] = [];
  // Precompute globe radii and partition candidate vertices for all eyes in one pass
  // over the full body mesh instead of scanning every vertex once per eye.
  const preparedEyes = input.eyes.map((eye) => {
    const radius: IHumanLidRig.ISide["radius"] = prepareHumanGlobeRadius(
      eye.globe,
    );
    const equator: number = radius(0, 1, 0);
    const reach: number = equator + REACH;
    const [cx, cy, cz]: typeof eye.centre = eye.centre;
    return {
      eye,
      radius,
      equator,
      reach,
      cx,
      cy,
      cz,
      signCz: Math.sign(cz),
      vertices: [] as number[],
    };
  });
  const eyeCount: number = preparedEyes.length;
  const positions: ArrayLike<number> = input.positions;
  const influence: Map<number, number> | undefined = input.influence;
  if (eyeCount > 0) {
    for (let v: number = 0; v < vertexCount; ++v) {
      const pOff: number = 3 * v;
      const z: number = positions[pOff + 2]!;
      const signZ: number = z > 0 ? 1 : z < 0 ? -1 : 0;
      const hasInfluence: boolean = influence !== undefined && influence.has(v);
      for (let e: number = 0; e < eyeCount; ++e) {
        const entry = preparedEyes[e]!;
        if (signZ !== entry.signCz) continue;
        // An indexed port can reach past the globe search. Keep every
        // fixed column endpoint, including zero-coverage skin anchors.
        if (hasInfluence) {
          entry.vertices.push(v);
          continue;
        }
        const reach: number = entry.reach;
        const dz: number = z - entry.cz;
        if (Math.abs(dz) > reach) continue;
        const dx: number = positions[pOff]! - entry.cx;
        if (Math.abs(dx) > reach) continue;
        const dy: number = positions[pOff + 1]! - entry.cy;
        if (Math.abs(dy) > reach) continue;
        if (AutoMovieGeometryMath.hypot(dx, dy, dz) <= reach)
          entry.vertices.push(v);
      }
    }
  }
  for (const { eye, radius, equator, cx, cy, cz, vertices } of preparedEyes) {
    const left: boolean = HUMAN_JOINT_TABLE.get(eye.bone)?.side === "left";
    // Measure lateral offset outward from the median plane so left and right eyes
    // share identical column boundaries on a symmetric face.
    const out: number = cz < 0 ? -1 : 1;
    const gaps: Float64Array = new Float64Array(vertices.length);
    let peakUpper: number = 0;
    let peakLower: number = 0;
    vertices.forEach((v: number, n: number): void => {
      const dx: number = input.positions[3 * v]! - cx;
      const dy: number = input.positions[3 * v + 1]! - cy;
      const dz: number = input.positions[3 * v + 2]! - cz;
      gaps[n] = AutoMovieGeometryMath.hypot(dx, dy, dz) - radius(dx, dy, dz);
      peakUpper = Math.max(peakUpper, input.upper[v]!);
      peakLower = Math.max(peakLower, input.lower[v]!);
    });

    // A zero peak cannot define a margin by a fraction of that peak.
    if (peakUpper === 0 || peakLower === 0) continue;
    // The margins column by column: the lowest upper-lid and the highest
    // lower-lid vertex near the globe, by angle about the flexion axis.
    let zMin: number = Infinity;
    let zMax: number = -Infinity;
    const near: number[] = [];
    vertices.forEach((v: number, n: number): void => {
      if (input.positions[3 * v]! - cx <= 0 || gaps[n]! > NEAR) return;
      if (
        input.upper[v]! < MARGIN_SHARE * peakUpper &&
        input.lower[v]! < MARGIN_SHARE * peakLower
      )
        return;
      near.push(v);
      const dz: number = out * (input.positions[3 * v + 2]! - cz);
      zMin = Math.min(zMin, dz);
      zMax = Math.max(zMax, dz);
    });
    // A skin whose lids take no share of the head, such as one without a
    // bound face, has no lids to turn.
    if (near.length === 0) continue;
    const columns: number = Math.max(1, Math.ceil((zMax - zMin) / COLUMN));
    const upperPhi: Float64Array = new Float64Array(columns).fill(Infinity);
    const lowerPhi: Float64Array = new Float64Array(columns).fill(-Infinity);
    const upperAt: Float64Array = new Float64Array(columns);
    const lowerAt: Float64Array = new Float64Array(columns);
    for (const v of near) {
      const dx: number = input.positions[3 * v]! - cx;
      const dy: number = input.positions[3 * v + 1]! - cy;
      const dz: number = out * (input.positions[3 * v + 2]! - cz);
      const c: number = Math.min(columns - 1, Math.floor((dz - zMin) / COLUMN));
      const phi: number = (AutoMovieGeometryMath.atan2(dy, dx) * 180) / Math.PI;
      if (input.upper[v]! >= MARGIN_SHARE * peakUpper && phi < upperPhi[c]!) {
        upperPhi[c] = phi;
        upperAt[c] = input.upper[v]!;
      }
      if (input.lower[v]! >= MARGIN_SHARE * peakLower && phi > lowerPhi[c]!) {
        lowerPhi[c] = phi;
        lowerAt[c] = input.lower[v]!;
      }
    }
    // Each column's fissure and margin shares, smoothed by [1, 2, 1] / 4;
    // a column missing a margin is closed.
    const fissure: Float64Array = new Float64Array(columns);
    for (let c: number = 0; c < columns; ++c)
      fissure[c] =
        upperPhi[c]! < Infinity && lowerPhi[c]! > -Infinity
          ? Math.max(0, upperPhi[c]! - lowerPhi[c]!)
          : 0;
    const smooth = (field: Float64Array): Float64Array =>
      field.map(
        (value: number, c: number): number =>
          (field[Math.max(0, c - 1)]! + 2 * value + field[Math.min(columns - 1, c + 1)]!) / 4,
      );
    const fissures: Float64Array = smooth(fissure);
    const upperMargins: Float64Array = smooth(
      upperAt.map((s: number): number => (s > 0 ? s : peakUpper)),
    );
    const lowerMargins: Float64Array = smooth(
      lowerAt.map((s: number): number => (s > 0 ? s : peakLower)),
    );
    // A field at lateral offset `dz`, linear between column centres; a
    // fissure is closed outside the columns.
    const at = (
      field: Float64Array,
      dz: number,
      outside: number | null,
    ): number => {
      const t: number = (dz - zMin) / COLUMN - 0.5;
      if (t < -0.5 || t > columns - 0.5)
        return outside === null ? field[t < 0 ? 0 : columns - 1]! : outside;
      const c: number = Math.max(0, Math.min(columns - 1, Math.floor(t)));
      const d: number = Math.min(columns - 1, c + 1);
      const f: number = Math.max(0, Math.min(1, t - c));
      return field[c]! * (1 - f) + field[d]! * f;
    };
    // The meeting of a line and a plane, as in three.js, for the sagittal plane z = cz.
    // Each posterior path runs towards +Z. The first triangle at the canthus can belong to
    // either lid, particularly after reflection.
    function elevation(arc: readonly number[]): number | null {
      const p: ArrayLike<number> = input.positions;
      for (let i: number = 1; i < arc.length; ++i) {
        const a: number = 3 * arc[i - 1]!;
        const b: number = 3 * arc[i]!;
        const start: number = out * (p[a + 2]! - cz);
        const end: number = out * (p[b + 2]! - cz);
        const lo: number = start < end ? start : end;
        const hi: number = start < end ? end : start;
        if (lo > 0 || hi <= 0) continue;
        const t: number = -start / (end - start);
        const x: number = p[a]! + t * (p[b]! - p[a]!) - cx;
        const y: number = p[a + 1]! + t * (p[b + 1]! - p[a + 1]!) - cy;
        return AutoMovieGeometryMath.atan2(y, x) * 180 / Math.PI;
      }
      return null;
    }
    const paths: [number[], number[]] | undefined = input.margins?.get(
      Math.sign(cz),
    );
    let margins: IHumanLidRig.ISide["margins"] = undefined;
    let contact: number;
    const a: number | null = paths ? elevation(paths[0]) : null;
    const b: number | null = paths ? elevation(paths[1]) : null;
    if (paths === undefined || a === null || b === null) {
      contact = at(fissures, 0, 0);
      if (paths) notes.push({
        node: eye.bone,
        contract: "the edges of the lids cross the pupil",
        detail: `An edge of a lid of the ${left ? "left" : "right"} eye does not pass over or under its pupil. The lids close by the skin nearest to the globe instead of by their edges.`,
      });
    } else {
      margins = a > b ? paths : [paths[1], paths[0]];
      contact = a > b ? a - b : b - a;
    }
    if (contact <= 0) {
      notes.push({
        node: eye.bone,
        contract: "the lids are apart at rest",
        detail: `The lids of the ${left ? "left" : "right"} eye meet over the pupil at rest, which leaves a blink no way to go. They are drawn as they lie and do not move.`,
      });
      continue;
    }

    for (const v of vertices) {
      const dz: number = out * (input.positions[3 * v + 2]! - cz);
      const k: number = at(fissures, dz, 0) / contact;
      let u: number = k *
        Math.min(1, input.upper[v]! / at(upperMargins, dz, null));
      let l: number = k *
        Math.min(1, input.lower[v]! / at(lowerMargins, dz, null));
      if (u + l > 1) {
        const scale: number = 1 / (u + l);
        u *= scale;
        l *= scale;
      }
      upperShare[v] = u;
      lowerShare[v] = l;
    }

    // Down closes the upper lid and opens the lower one.
    const side: "left" | "right" = left ? "left" : "right";
    const upper: string = `${side}UpperLid`;
    const lower: string = `${side}LowerLid`;
    const lid = (
      bone: string,
      share: number,
      flexion: { min: number; max: number },
    ): IHumanHelper => ({
      bone,
      parent: "head",
      rest: eye.rest,
      axes: LID_AXES,
      constraint: { flexion, abduction: null, twist: null },
      follow: {
        source: eye.bone,
        terms: [
          { from: "flexion", to: "flexion", positive: share, negative: share },
        ],
      },
    });
    // The upper lid closes down past the contact only as far as the lower lid
    // opens; the closure stops both where the margins meet. No channel and no gaze
    // reaches these ranges alone. They stop the sum of several, which has no other end.
    helpers.push(
      {
        ...lid(upper, FOLLOW.upper, { min: -contact, max: 2 * contact }),
        closure: { opposite: lower, axis: "flexion", contact },
      },
      lid(lower, FOLLOW.lower, {
        min: -2 * contact,
        max: contact,
      }),
    );
    const suffix: string = left ? "Left" : "Right";
    for (const [name, shares, before] of listHumanLidShares()) {
      const channel: string = `${name}${suffix}`;
      const way: number = readHumanGain(input.gains, channel) * contact;
      for (
        const [joint, share] of
        [[upper, shares.upper], [lower, -shares.lower]] as const
      )
        if (share * way !== 0)
          expressionJoints.push({
            channel, joint, flexion: share * way, abduction: 0, twist: 0,
            ...(before !== undefined && { yields: `${before}${suffix}` }),
          });
    }
    sides.push({
      eye: eye.bone,
      upper,
      lower,
      centre: eye.centre,
      radius,
      contact,
      equator,
      marginGap: NEAR,
      margins,
      vertices,
      gaps,
    });
  }
  return sides.length === 0
    ? null
    : {
        helpers,
        expressionJoints,
        sides,
        upper: upperShare,
        lower: lowerShare,
        influence: input.influence ?? new Map(),
      };
}

/**
 * The lids turn on the eye's clinical axes: flexion about -Z closes the upper
 * lid, abduction about +X and twist about +Y.
 */
const LID_AXES: IHumanJointAxes = {
  flexion: { x: 0, y: 0, z: -1 },
  abduction: { x: 1, y: 0, z: 0 },
  twist: { x: 0, y: 1, z: 0 },
};

/**
 * Shares of the eye's vertical turn that the lids take.
 *
 * Over 40 degrees of vertical gaze the upper margin moves 9.1 mm and the lower
 * one 2.2 mm, alike in both directions.
 * Derived: `2 r cos(rest) sin(20 g)` on a globe of 12 mm gives the lower lid a
 * share `g` of 0.32.
 * ESTIMATE: the upper lid takes the whole turn. The formula gives 1.18, but the
 * markers sat on the lashes ahead of the globe, and a lid that outran the eye
 * would cover the pupil in down-gaze.
 *
 * @reference J. V. P. Leite et al., Braz. J. Med. Biol. Res. 39, 2006,
 *   1651-1657, doi:10.1590/S0100-879X2006001200017
 */
const FOLLOW: IHumanFaceMotion.ILids = { upper: 1, lower: 0.32 };

/**
 * Own: the lids' reach from the globe, metres. The lid band and its lining lie
 * within 6 mm of the globe they cover, and the reach keeps a margin over it.
 */
const REACH: number = 0.009;

/** Own: the width of a margin column, metres. */
const COLUMN: number = 0.0008;

/**
 * Own: how far off the globe a margin vertex may rest, metres. The margins'
 * posterior edges rest within a millimetre of it.
 */
const NEAR: number = 0.0012;

/**
 * Own: the least carried share, of its lid's peak, a margin vertex takes; the
 * shares fall below it only where the lids merge at the canthi.
 */
const MARGIN_SHARE: number = 0.1;
